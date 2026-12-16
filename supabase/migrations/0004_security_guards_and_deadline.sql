-- 0004_security_guards_and_deadline.sql
-- Synced with live Supabase project xkdvnxhqxhbmfutrhtdp (migration: security_guards_and_deadline)

-- 1) Remove legacy 5-arg apply_to_session overload
drop function if exists public.apply_to_session(uuid, text, text, text, text);

-- 2) Move plaintext invite_code out of public.sessions into public.session_private_info
alter table public.session_private_info
  add column if not exists invite_code text not null default '';

alter table public.sessions
  add column if not exists has_invite_code boolean not null default false;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'sessions'
      and column_name = 'invite_code'
  ) then
    execute $mig$
      insert into public.session_private_info (session_id, invite_code)
      select id, trim(invite_code)
      from public.sessions
      where trim(coalesce(invite_code, '')) <> ''
      on conflict (session_id) do update
        set invite_code = excluded.invite_code,
            updated_at = now();
    $mig$;

    execute $mig$
      update public.sessions
      set has_invite_code = (trim(coalesce(invite_code, '')) <> '');
    $mig$;
  end if;
end;
$$;

alter table public.sessions
  drop column if exists invite_code;

-- 3) Update 7-arg apply_to_session to validate invite_code from session_private_info
create or replace function public.apply_to_session(
  p_session_id uuid,
  p_selected_option text default '',
  p_custom_answer text default '',
  p_emergency_contact text default '',
  p_ref_type text default 'discover',
  p_payment_method text default 'none',
  p_invite_code text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_session public.sessions%rowtype;
  v_private_invite_code text := '';
  v_profile public.profiles%rowtype;
  v_parent_reg public.registrations%rowtype;
  v_cancelled public.registrations%rowtype;
  v_occupied integer;
  v_status text;
  v_code text;
  v_reg public.registrations%rowtype;
  v_ref text;
  v_pay_method text;
  v_fee_rate integer := 0;
  v_fee_krw integer := 0;
  v_contact text;
  v_wait_pos integer := null;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  select * into v_session from public.sessions where id = p_session_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', '세션을 찾을 수 없습니다.');
  end if;

  if exists (
    select 1 from public.registrations
    where session_id = p_session_id and user_id = v_uid and status <> 'cancelled'
  ) then
    return jsonb_build_object('ok', false, 'message', '이미 신청한 세션입니다.');
  end if;

  -- Validate optional secret invite code stored in session_private_info (skip for host/staff)
  select coalesce(spi.invite_code, '')
  into v_private_invite_code
  from public.session_private_info spi
  where spi.session_id = p_session_id;

  if (v_session.has_invite_code or trim(coalesce(v_private_invite_code, '')) <> '')
     and not public.is_session_staff(p_session_id, v_uid) then
    if trim(coalesce(v_private_invite_code, '')) = ''
       or lower(trim(coalesce(p_invite_code, ''))) <> lower(trim(v_private_invite_code)) then
      return jsonb_build_object('ok', false, 'message', '초대 코드가 일치하지 않습니다. 호스트에게 받은 코드를 확인해 주세요.');
    end if;
  end if;

  -- Check membership for members_only flash sub-events
  if v_session.visibility = 'members_only' and v_session.parent_session_id is not null then
    select * into v_parent_reg
    from public.registrations
    where session_id = v_session.parent_session_id
      and user_id = v_uid
      and status in ('confirmed', 'attended')
    limit 1;

    if not found and not public.is_session_staff(v_session.parent_session_id, v_uid) then
      return jsonb_build_object('ok', false, 'message', '상위 정기 코스/크루 확정 멤버만 참여할 수 있는 전용 번개입니다.');
    end if;
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found then
    return jsonb_build_object('ok', false, 'message', '사용자 프로필을 찾을 수 없습니다.');
  end if;

  select count(*) into v_occupied
  from public.registrations
  where session_id = p_session_id
    and status in ('confirmed', 'attended', 'pending_payment');

  v_ref := case when p_ref_type in ('host_link', 'discover', 'direct') then p_ref_type else 'discover' end;
  v_pay_method := case
    when p_payment_method in ('tosspay', 'kakaopay', 'card', 'bank_transfer', 'none') then p_payment_method
    else 'none'
  end;

  -- Guest platform fee calculation for paid sessions: host_link 5%, discover/direct 9%
  if v_session.pricing_type = 'paid' and v_session.price_krw > 0 then
    v_fee_rate := case when v_ref = 'host_link' then 5 else 9 end;
    v_fee_krw := round((v_session.price_krw::numeric * v_fee_rate) / 100)::integer;
  else
    v_fee_rate := 0;
    v_fee_krw := 0;
  end if;

  if v_occupied >= v_session.capacity then
    if not v_session.allow_waitlist then
      return jsonb_build_object('ok', false, 'message', '정원이 마감되었습니다.');
    end if;
    v_status := 'waitlisted';
  elsif v_session.approval_required then
    v_status := 'pending_payment';
  elsif v_session.pricing_type in ('deposit', 'paid') then
    if v_pay_method in ('tosspay', 'kakaopay', 'card') then
      v_status := 'confirmed';
    else
      v_status := 'pending_payment';
    end if;
  else
    v_status := 'confirmed';
  end if;

  v_code := 'RAW-' || upper(substr(encode(extensions.gen_random_bytes(3), 'hex'), 1, 4));
  v_contact := coalesce(
    nullif(trim(p_emergency_contact), ''),
    nullif(v_parent_reg.emergency_contact, ''),
    nullif(v_profile.emergency_contact, ''),
    '미입력'
  );

  if trim(coalesce(p_emergency_contact, '')) <> '' and v_profile.emergency_contact = '' then
    update public.profiles set emergency_contact = trim(p_emergency_contact) where id = v_uid;
  end if;

  -- Reuse previously cancelled registration row cleanly
  select * into v_cancelled
  from public.registrations
  where session_id = p_session_id and user_id = v_uid and status = 'cancelled'
  order by updated_at desc
  limit 1
  for update;

  if found then
    update public.registrations
    set
      applicant_name = v_profile.display_name,
      applicant_initials = v_profile.avatar_initials,
      applicant_attendance_rate = v_profile.attendance_rate,
      applicant_noshow_count = v_profile.total_noshow,
      status = v_status,
      selected_option = coalesce(p_selected_option, ''),
      custom_answer = coalesce(p_custom_answer, ''),
      emergency_contact = v_contact,
      waiver_agreed_at = now(),
      ref_type = v_ref,
      checkin_code = v_code,
      fee_rate_pct = v_fee_rate,
      platform_fee_krw = v_fee_krw,
      payment_method = v_pay_method,
      created_at = now(),
      updated_at = now()
    where id = v_cancelled.id
    returning * into v_reg;
  else
    insert into public.registrations (
      session_id, user_id, applicant_name, applicant_initials,
      applicant_attendance_rate, applicant_noshow_count,
      status, selected_option, custom_answer, emergency_contact,
      ref_type, checkin_code, fee_rate_pct, platform_fee_krw, payment_method
    )
    values (
      p_session_id, v_uid, v_profile.display_name, v_profile.avatar_initials,
      v_profile.attendance_rate, v_profile.total_noshow,
      v_status, coalesce(p_selected_option, ''), coalesce(p_custom_answer, ''), v_contact,
      v_ref, v_code, v_fee_rate, v_fee_krw, v_pay_method
    )
    returning * into v_reg;
  end if;

  if v_status = 'waitlisted' then
    select count(*)::integer into v_wait_pos
    from public.registrations
    where session_id = p_session_id
      and status = 'waitlisted'
      and created_at <= v_reg.created_at;
  end if;

  return jsonb_build_object(
    'ok', true,
    'status', v_status,
    'registration_id', v_reg.id,
    'checkin_code', v_reg.checkin_code,
    'waitlist_position', v_wait_pos,
    'fee_rate_pct', v_fee_rate,
    'platform_fee_krw', v_fee_krw,
    'message', case
      when v_status = 'confirmed' and v_pay_method in ('tosspay', 'kakaopay', 'card')
        then '간편결제 및 참여 확정이 완료되었습니다! 체크인 티켓과 오픈채팅이 열렸습니다.'
      when v_status = 'confirmed'
        then '신청 및 참여 확정 완료! 확정자 전용 오픈채팅이 열렸습니다.'
      when v_status = 'pending_payment' and v_session.approval_required and v_session.pricing_type in ('free', 'sponsor')
        then '참여 신청이 접수되었습니다! 호스트 승인 후 바로 확정됩니다.'
      when v_status = 'pending_payment'
        then '신청 접수 완료! 결제·입금 확인 후 호스트가 확정해 드립니다.'
      else format('정원이 마감되어 대기 %s번으로 등록되었습니다. 취소 시 자동 승격됩니다.', coalesce(v_wait_pos, 1))
    end
  );
end;
$$;

revoke all on function public.apply_to_session(uuid, text, text, text, text, text, text) from public, anon;
grant execute on function public.apply_to_session(uuid, text, text, text, text, text, text) to authenticated;

-- 4) Enforce cancel_deadline_hours in cancel_my_registration for confirmed registrations
create or replace function public.cancel_my_registration(p_registration_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_reg public.registrations%rowtype;
  v_session public.sessions%rowtype;
  v_next public.registrations%rowtype;
  v_promoted_name text := null;
  v_promoted_status text := null;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  select * into v_reg from public.registrations where id = p_registration_id for update;
  if not found or v_reg.user_id <> v_uid then
    return jsonb_build_object('ok', false, 'message', '취소할 신청 내역을 찾을 수 없습니다.');
  end if;

  select * into v_session from public.sessions where id = v_reg.session_id;

  -- Enforce cancellation deadline for confirmed registrations only
  -- (waitlisted and pending_payment can cancel anytime)
  if v_reg.status = 'confirmed'
     and coalesce(v_session.cancel_deadline_hours, 0) > 0
     and now() > (v_session.starts_at - make_interval(hours => v_session.cancel_deadline_hours)) then
    return jsonb_build_object(
      'ok', false,
      'message', format('취소 마감 기한(시작 %s시간 전)이 지나 직접 취소할 수 없습니다. 호스트에게 문의해 주세요.', v_session.cancel_deadline_hours)
    );
  end if;

  update public.registrations set status = 'cancelled', updated_at = now() where id = p_registration_id;

  if v_reg.status in ('confirmed', 'pending_payment') then
    select * into v_next
    from public.registrations
    where session_id = v_reg.session_id and status = 'waitlisted'
    order by created_at asc
    limit 1
    for update;

    if found then
      if v_session.pricing_type in ('paid', 'deposit') or v_session.approval_required then
        v_promoted_status := 'pending_payment';
      else
        v_promoted_status := 'confirmed';
      end if;
      update public.registrations set status = v_promoted_status, updated_at = now() where id = v_next.id;
      v_promoted_name := v_next.applicant_name;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'promoted_name', v_promoted_name,
    'promoted_status', v_promoted_status
  );
end;
$$;

revoke all on function public.cancel_my_registration(uuid) from public, anon;
grant execute on function public.cancel_my_registration(uuid) to authenticated;

-- 5) Sync latest host_update_registration_status definition cleanly
create or replace function public.host_update_registration_status(p_registration_id uuid, p_next_status text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_reg public.registrations%rowtype;
  v_session public.sessions%rowtype;
  v_can_manage boolean;
  v_can_staff boolean;
  v_next public.registrations%rowtype;
  v_promoted_name text := null;
  v_promoted_status text := null;
  v_attended integer;
  v_noshow integer;
  v_rate integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  if p_next_status not in ('pending_payment', 'confirmed', 'waitlisted', 'attended', 'noshow', 'cancelled') then
    return jsonb_build_object('ok', false, 'message', '유효하지 않은 상태입니다.');
  end if;

  select * into v_reg from public.registrations where id = p_registration_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', '신청 내역을 찾을 수 없습니다.');
  end if;

  select * into v_session from public.sessions where id = v_reg.session_id;

  v_can_manage := public.is_session_manager(v_reg.session_id, v_uid);
  v_can_staff := public.is_session_staff(v_reg.session_id, v_uid);

  if p_next_status in ('attended', 'noshow') then
    if not v_can_staff then
      return jsonb_build_object('ok', false, 'message', '호스트 또는 공동 운영진만 출석 체크를 할 수 있습니다.');
    end if;
  else
    if not v_can_manage then
      return jsonb_build_object('ok', false, 'message', '대표 호스트 또는 매니저 운영진만 상태를 변경할 수 있습니다.');
    end if;
  end if;

  update public.registrations set status = p_next_status, updated_at = now() where id = p_registration_id;

  select
    (select count(*) from public.registrations where user_id = v_reg.user_id and status = 'attended')
    + (select count(*) from public.occurrence_checkins where user_id = v_reg.user_id and status = 'present'),
    (select count(*) from public.registrations where user_id = v_reg.user_id and status = 'noshow')
    + (select count(*) from public.occurrence_checkins where user_id = v_reg.user_id and status = 'noshow')
  into v_attended, v_noshow;

  v_rate := case when (v_attended + v_noshow) = 0 then 100
                 else round((v_attended::numeric / (v_attended + v_noshow)) * 100)::integer end;

  update public.profiles
  set total_attended = v_attended,
      total_noshow = v_noshow,
      attendance_rate = v_rate
  where id = v_reg.user_id;

  update public.registrations
  set applicant_attendance_rate = v_rate,
      applicant_noshow_count = v_noshow
  where user_id = v_reg.user_id;

  if p_next_status = 'cancelled' and v_reg.status in ('confirmed', 'pending_payment') then
    select * into v_next
    from public.registrations
    where session_id = v_reg.session_id and status = 'waitlisted'
    order by created_at asc
    limit 1
    for update;

    if found then
      if v_session.pricing_type in ('paid', 'deposit') or v_session.approval_required then
        v_promoted_status := 'pending_payment';
      else
        v_promoted_status := 'confirmed';
      end if;
      update public.registrations set status = v_promoted_status, updated_at = now() where id = v_next.id;
      v_promoted_name := v_next.applicant_name;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'promoted_name', v_promoted_name,
    'promoted_status', v_promoted_status
  );
end;
$$;

revoke all on function public.host_update_registration_status(uuid, text) from public, anon;
grant execute on function public.host_update_registration_status(uuid, text) to authenticated;
