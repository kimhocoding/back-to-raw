-- Back to Raw Migration (0022)
-- Enable host invite-link bypass & automatic active crew membership for visibility='members_only' sessions

-- 1. Backfill 10-char random hex invite_code for existing members_only sessions (keep has_invite_code=false)
insert into public.session_private_info (session_id, openchat_url, exact_meeting_note, invite_code)
select
  s.id,
  '',
  '',
  encode(extensions.gen_random_bytes(5), 'hex')
from public.sessions s
where s.visibility = 'members_only'
on conflict (session_id) do update
  set invite_code = case
    when trim(coalesce(public.session_private_info.invite_code, '')) = ''
      then excluded.invite_code
    else public.session_private_info.invite_code
  end,
  updated_at = now();

-- 2. Auto-generate invite_code trigger when creating or switching a session to members_only
create or replace function public.ensure_members_only_invite_code()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.visibility = 'members_only' then
    insert into public.session_private_info (session_id, openchat_url, exact_meeting_note, invite_code)
    values (
      new.id,
      '',
      '',
      encode(extensions.gen_random_bytes(5), 'hex')
    )
    on conflict (session_id) do update
      set invite_code = case
        when trim(coalesce(public.session_private_info.invite_code, '')) = ''
          then excluded.invite_code
        else public.session_private_info.invite_code
      end,
      updated_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_ensure_members_only_invite_code on public.sessions;
create trigger trg_ensure_members_only_invite_code
  after insert or update of visibility on public.sessions
  for each row
  execute function public.ensure_members_only_invite_code();

-- 3. Read-only invite token verification RPC (safe for anon & authenticated)
create or replace function public.verify_member_invite_token(
  p_session_id uuid,
  p_invite_code text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := '';
  v_visibility text := '';
begin
  if p_session_id is null or trim(coalesce(p_invite_code, '')) = '' then
    return false;
  end if;

  select s.visibility, coalesce(spi.invite_code, '')
  into v_visibility, v_code
  from public.sessions s
  left join public.session_private_info spi on spi.session_id = s.id
  where s.id = p_session_id;

  if not found or v_visibility <> 'members_only' or trim(v_code) = '' then
    return false;
  end if;

  return lower(trim(p_invite_code)) = lower(trim(v_code));
end;
$$;

revoke all on function public.verify_member_invite_token(uuid, text) from public;
grant execute on function public.verify_member_invite_token(uuid, text) to anon, authenticated;

-- 4. Update apply_to_session (preserve exact 7-arg signature)
create or replace function public.apply_to_session(
  p_session_id uuid,
  p_selected_option text default ''::text,
  p_custom_answer text default ''::text,
  p_emergency_contact text default ''::text,
  p_ref_type text default 'discover'::text,
  p_payment_method text default 'none'::text,
  p_invite_code text default ''::text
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
  v_host_owner_id uuid := null;
  v_session_invite_code text := '';
  v_valid_member_invite boolean := false;
  v_existing_member_id uuid := null;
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
    select coalesce(spi.invite_code, '')
    into v_session_invite_code
    from public.session_private_info spi
    where spi.session_id = p_session_id;

    v_valid_member_invite :=
      trim(v_session_invite_code) <> ''
      and lower(trim(coalesce(p_invite_code, ''))) = lower(trim(v_session_invite_code));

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
         and not v_valid_member_invite
         and not public.is_session_staff(v_session.parent_session_id, v_uid)
         and not public.is_session_staff(p_session_id, v_uid) then
        return jsonb_build_object(
          'ok', false,
          'message', '정회원 전용 세션입니다. 초대장 화면에서 정회원 신청을 먼저 진행해 주세요.'
        );
      end if;
    else
      if not v_is_crew_member
         and not v_valid_member_invite
         and not public.is_session_staff(p_session_id, v_uid) then
        return jsonb_build_object(
          'ok', false,
          'message', '정회원 전용 세션입니다. 초대장 화면에서 정회원 신청을 먼저 진행해 주세요.'
        );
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

  -- Auto-enroll guest as active crew member when joining via valid members_only invite link
  if v_session.visibility = 'members_only' and v_valid_member_invite and not v_is_crew_member then
    select owner_id into v_host_owner_id
    from public.hosts
    where id = v_session.host_id;

    if v_host_owner_id is distinct from v_uid then
      select id into v_existing_member_id
      from public.crew_members
      where host_id = v_session.host_id
        and user_id = v_uid
      limit 1;

      if v_existing_member_id is not null then
        update public.crew_members
        set
          status = 'active',
          joined_at = coalesce(joined_at, now()),
          member_name = v_profile.display_name,
          member_initials = v_profile.avatar_initials,
          emergency_contact = case
            when v_contact <> '미입력' then v_contact
            else emergency_contact
          end,
          updated_at = now()
        where id = v_existing_member_id;
      else
        insert into public.crew_members (
          host_id, user_id, member_name, member_initials,
          status, role, cohort_label, join_answer, emergency_contact, admin_memo, joined_at
        )
        values (
          v_session.host_id, v_uid, v_profile.display_name, v_profile.avatar_initials,
          'active', 'member', '', '초대 링크 자동 등록',
          case when v_contact <> '미입력' then v_contact else '' end,
          '', now()
        );
      end if;

      update public.hosts
      set member_count = (
        select count(*) from public.crew_members
        where host_id = v_session.host_id and status = 'active'
      )
      where id = v_session.host_id;
    end if;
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
