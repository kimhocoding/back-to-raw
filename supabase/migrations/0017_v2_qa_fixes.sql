-- ============================================================================
-- Back to Raw v2.0 — Migration 0017: QA Fixes
-- 1) Return promoted_registration_id on waitlist auto-promotion for Alimtalk dispatch
-- 2) Unify 0% fee in apply_to_session for bank_transfer / none and tighten copy
-- 100% Additive & Backward-Compatible (CREATE OR REPLACE with exact signatures)
-- ============================================================================

-- 1. cancel_my_registration: include promoted_registration_id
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
  v_effective_start timestamptz;
  v_guard integer := 0;
  v_promoted_id uuid := null;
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

  if v_session.schedule_type = 'regular' then
    v_effective_start := coalesce(v_session.next_occurrence_at, v_session.starts_at);
    while v_effective_start <= now() and v_guard < 52 loop
      v_effective_start := v_effective_start + interval '7 days';
      v_guard := v_guard + 1;
    end loop;
  else
    v_effective_start := v_session.starts_at;
  end if;

  if v_reg.status = 'confirmed'
     and coalesce(v_session.cancel_deadline_hours, 0) > 0
     and now() > (v_effective_start - make_interval(hours => v_session.cancel_deadline_hours)) then
    return jsonb_build_object(
      'ok', false,
      'message', format('취소 마감(시작 %s시간 전)이 지나 직접 취소할 수 없습니다.', v_session.cancel_deadline_hours)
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
      v_promoted_id := v_next.id;
      v_promoted_name := v_next.applicant_name;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'promoted_registration_id', v_promoted_id,
    'promoted_name', v_promoted_name,
    'promoted_status', v_promoted_status
  );
end;
$$;

grant execute on function public.cancel_my_registration(uuid) to authenticated;

-- 2. host_update_registration_status: include promoted_registration_id
create or replace function public.host_update_registration_status(
  p_registration_id uuid,
  p_next_status text
)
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
  v_promoted_id uuid := null;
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
      return jsonb_build_object('ok', false, 'message', '호스트 또는 운영진만 출석 체크를 할 수 있습니다.');
    end if;
  else
    if not v_can_manage then
      return jsonb_build_object('ok', false, 'message', '호스트 또는 매니저만 상태를 변경할 수 있습니다.');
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
      v_promoted_id := v_next.id;
      v_promoted_name := v_next.applicant_name;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'promoted_registration_id', v_promoted_id,
    'promoted_name', v_promoted_name,
    'promoted_status', v_promoted_status
  );
end;
$$;

grant execute on function public.host_update_registration_status(uuid, text) to authenticated;

-- 3. apply_to_session: 0% fee for bank_transfer / none & concise confirmation copy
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
  v_profile public.profiles%rowtype;
  v_parent_reg public.registrations%rowtype;
  v_cancelled public.registrations%rowtype;
  v_is_crew_member boolean := false;
  v_selected_opt text;
  v_matched_tier jsonb := null;
  v_base_price integer := 0;
  v_tier_cap integer := 0;
  v_tier_occupied integer := 0;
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

  if v_session.visibility = 'members_only' then
    select exists (
      select 1 from public.crew_members cm
      where cm.host_id = v_session.host_id
        and cm.user_id = v_uid
        and cm.status = 'active'
    ) into v_is_crew_member;

    if v_session.parent_session_id is not null then
      select * into v_parent_reg
      from public.registrations
      where session_id = v_session.parent_session_id
        and user_id = v_uid
        and status in ('confirmed', 'attended')
      limit 1;

      if not found
         and not v_is_crew_member
         and not public.is_session_staff(v_session.parent_session_id, v_uid)
         and not public.is_session_staff(p_session_id, v_uid) then
        return jsonb_build_object('ok', false, 'message', '정회원 전용 세션입니다.');
      end if;
    else
      if not v_is_crew_member and not public.is_session_staff(p_session_id, v_uid) then
        return jsonb_build_object('ok', false, 'message', '정회원 전용 세션입니다. 호스트 페이지에서 정회원 신청을 먼저 진행해 주세요.');
      end if;
    end if;
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found then
    return jsonb_build_object('ok', false, 'message', '프로필을 찾을 수 없습니다.');
  end if;

  v_selected_opt := coalesce(nullif(trim(p_selected_option), ''), '일반 참여');
  v_base_price := coalesce(v_session.price_krw, 0);

  if jsonb_typeof(v_session.ticket_tiers) = 'array' and jsonb_array_length(v_session.ticket_tiers) > 0 then
    select elem into v_matched_tier
    from jsonb_array_elements(v_session.ticket_tiers) elem
    where elem->>'name' = v_selected_opt or elem->>'id' = v_selected_opt
    limit 1;

    if v_matched_tier is not null then
      v_selected_opt := coalesce(nullif(trim(v_matched_tier->>'name'), ''), v_selected_opt);
      v_base_price := greatest(0, coalesce((v_matched_tier->>'priceKrw')::integer, v_base_price));
      v_tier_cap := coalesce((v_matched_tier->>'capacity')::integer, 0);
      if v_tier_cap > 0 then
        select count(*) into v_tier_occupied
        from public.registrations
        where session_id = p_session_id
          and selected_option = v_selected_opt
          and status in ('confirmed', 'attended', 'pending_payment');
      end if;
    end if;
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

  -- v2.0: 0% fee for bank_transfer / none (direct settlement)
  if v_pay_method in ('bank_transfer', 'none') then
    v_fee_rate := 0;
    v_fee_krw := 0;
  elsif v_session.pricing_type = 'paid' and v_base_price > 0 then
    v_fee_rate := case when v_ref = 'host_link' then 7 else 10 end;
    v_fee_krw := round((v_base_price::numeric * v_fee_rate) / 100)::integer;
  else
    v_fee_rate := 0;
    v_fee_krw := 0;
  end if;

  if v_occupied >= v_session.capacity or (v_tier_cap > 0 and v_tier_occupied >= v_tier_cap) then
    if not v_session.allow_waitlist then
      return jsonb_build_object('ok', false, 'message', '정원이 마감되었습니다.');
    end if;
    v_status := 'waitlisted';
  elsif v_session.approval_required then
    v_status := 'pending_payment';
  elsif v_session.pricing_type in ('deposit', 'paid') and v_base_price > 0 then
    if v_pay_method in ('tosspay', 'kakaopay', 'card') then
      v_status := 'confirmed';
    else
      v_status := 'pending_payment';
    end if;
  else
    v_status := 'confirmed';
  end if;

  v_code := 'RAW-' || upper(substr(encode(extensions.gen_random_bytes(3), 'hex'), 1, 4));
  v_contact := public.normalize_kr_phone(
    coalesce(
      nullif(trim(p_emergency_contact), ''),
      nullif(v_parent_reg.emergency_contact, ''),
      nullif(v_profile.emergency_contact, ''),
      ''
    )
  );
  if v_contact = '' then
    v_contact := '미입력';
  end if;

  if trim(coalesce(p_emergency_contact, '')) <> '' and coalesce(trim(v_profile.emergency_contact), '') = '' then
    update public.profiles
      set emergency_contact = public.normalize_kr_phone(p_emergency_contact)
      where id = v_uid;
  end if;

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
      selected_option = v_selected_opt,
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
      v_status, v_selected_opt, coalesce(p_custom_answer, ''), v_contact,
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
      when v_status = 'confirmed'
        then '참여가 확정되었습니다.'
      when v_status = 'pending_payment' and v_session.approval_required and v_session.pricing_type in ('free', 'sponsor')
        then '신청이 접수되었습니다. 호스트 승인 후 확정됩니다.'
      when v_status = 'pending_payment'
        then '신청이 접수되었습니다. 입금 확인 후 확정됩니다.'
      else format('대기 %s번으로 등록되었습니다.', coalesce(v_wait_pos, 1))
    end
  );
end;
$$;

grant execute on function public.apply_to_session(uuid, text, text, text, text, text, text) to authenticated;

-- 4. Allow self-cancelling user (within 2 min) to trigger Alimtalk for auto-promoted waitlister
create or replace function public.get_notification_dispatch_targets(
  p_session_id uuid,
  p_registration_id uuid default null,
  p_include_all_statuses boolean default false,
  p_registration_ids uuid[] default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_session public.sessions%rowtype;
  v_host public.hosts%rowtype;
  v_host_email text := '';
  v_host_phone text := '';
  v_reg public.registrations%rowtype;
  v_guest_email text := '';
  v_guest_phone text := '';
  v_targets jsonb := '[]'::jsonb;
  v_recent_canceller boolean := false;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  if p_registration_id is not null then
    select * into v_reg from public.registrations where id = p_registration_id;
    if not found then
      return jsonb_build_object('ok', false, 'message', '신청 내역을 찾을 수 없습니다.');
    end if;

    select exists (
      select 1
      from public.registrations r2
      where r2.session_id = v_reg.session_id
        and r2.user_id = v_uid
        and r2.status = 'cancelled'
        and r2.updated_at >= now() - interval '2 minutes'
    ) into v_recent_canceller;

    if v_reg.user_id <> v_uid
       and not public.is_session_staff(v_reg.session_id, v_uid)
       and not (v_recent_canceller and v_reg.status in ('confirmed', 'pending_payment')) then
      return jsonb_build_object('ok', false, 'message', '알림 발송 권한이 없습니다.');
    end if;
    select * into v_session from public.sessions where id = v_reg.session_id;
  else
    if p_session_id is null or not public.is_session_staff(p_session_id, v_uid) then
      return jsonb_build_object('ok', false, 'message', '세션 호스트 또는 운영진만 알림을 발송할 수 있습니다.');
    end if;
    select * into v_session from public.sessions where id = p_session_id;
  end if;

  if not found then
    return jsonb_build_object('ok', false, 'message', '세션을 찾을 수 없습니다.');
  end if;

  select * into v_host from public.hosts where id = v_session.host_id;
  if found and v_host.owner_id is not null then
    select
      coalesce(nullif(trim(p.email), ''), u.email, ''),
      coalesce(trim(p.emergency_contact), '')
    into v_host_email, v_host_phone
    from auth.users u
    left join public.profiles p on p.id = u.id
    where u.id = v_host.owner_id;
  end if;

  if p_registration_id is not null then
    select
      coalesce(nullif(trim(p.email), ''), u.email, ''),
      coalesce(nullif(trim(v_reg.emergency_contact), ''), trim(p.emergency_contact), '')
    into v_guest_email, v_guest_phone
    from auth.users u
    left join public.profiles p on p.id = u.id
    where u.id = v_reg.user_id;

    return jsonb_build_object(
      'ok', true,
      'session', jsonb_build_object(
        'id', v_session.id,
        'slug', v_session.slug,
        'title', v_session.title,
        'starts_at', v_session.starts_at,
        'schedule_type', v_session.schedule_type,
        'next_occurrence_at', v_session.next_occurrence_at,
        'location_name', v_session.location_name,
        'region', v_session.region,
        'host_name', coalesce(v_host.name, 'Back to Raw 호스트'),
        'host_owner_id', v_host.owner_id,
        'host_email', coalesce(v_host_email, ''),
        'host_phone', coalesce(v_host_phone, '')
      ),
      'registration', jsonb_build_object(
        'id', v_reg.id,
        'user_id', v_reg.user_id,
        'applicant_name', v_reg.applicant_name,
        'email', coalesce(v_guest_email, ''),
        'emergency_contact', coalesce(v_guest_phone, ''),
        'checkin_code', v_reg.checkin_code,
        'selected_option', v_reg.selected_option,
        'status', v_reg.status
      )
    );
  end if;

  if p_include_all_statuses or p_registration_ids is not null then
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'registration_id', r.id,
          'user_id', r.user_id,
          'applicant_name', r.applicant_name,
          'status', r.status,
          'email', coalesce(nullif(trim(p.email), ''), u.email, ''),
          'emergency_contact', coalesce(nullif(trim(r.emergency_contact), ''), trim(p.emergency_contact), ''),
          'checkin_code', r.checkin_code,
          'selected_option', r.selected_option
        )
        order by r.created_at asc
      ),
      '[]'::jsonb
    )
    into v_targets
    from public.registrations r
    left join auth.users u on u.id = r.user_id
    left join public.profiles p on p.id = r.user_id
    where r.session_id = v_session.id
      and r.status in ('confirmed', 'attended', 'pending_payment', 'waitlisted')
      and (p_registration_ids is null or r.id = any(p_registration_ids));
  else
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'registration_id', r.id,
          'user_id', r.user_id,
          'applicant_name', r.applicant_name,
          'status', r.status,
          'email', coalesce(nullif(trim(p.email), ''), u.email, ''),
          'emergency_contact', coalesce(nullif(trim(r.emergency_contact), ''), trim(p.emergency_contact), ''),
          'checkin_code', r.checkin_code,
          'selected_option', r.selected_option
        )
        order by r.created_at asc
      ),
      '[]'::jsonb
    )
    into v_targets
    from public.registrations r
    left join auth.users u on u.id = r.user_id
    left join public.profiles p on p.id = r.user_id
    where r.session_id = v_session.id
      and r.status = 'confirmed'
      and not exists (
        select 1
        from public.notification_logs nl
        where nl.registration_id = r.id
          and nl.event_type = 'dday_reminder'
          and nl.status = 'sent'
      );
  end if;

  return jsonb_build_object(
    'ok', true,
    'session', jsonb_build_object(
      'id', v_session.id,
      'slug', v_session.slug,
      'title', v_session.title,
      'starts_at', v_session.starts_at,
      'schedule_type', v_session.schedule_type,
      'next_occurrence_at', v_session.next_occurrence_at,
      'location_name', v_session.location_name,
      'region', v_session.region,
      'host_name', coalesce(v_host.name, 'Back to Raw 호스트'),
      'host_owner_id', v_host.owner_id,
      'host_email', coalesce(v_host_email, ''),
      'host_phone', coalesce(v_host_phone, '')
    ),
    'targets', v_targets
  );
end;
$$;
