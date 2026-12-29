-- Back to Raw Migration (0023)
-- Atomically approve a pending crew member and enroll them into the target session from /manage/[id]

create or replace function public.approve_crew_member_for_session(
  p_member_id uuid,
  p_session_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_member public.crew_members%rowtype;
  v_session public.sessions%rowtype;
  v_profile public.profiles%rowtype;
  v_profile_found boolean := false;
  v_existing_reg public.registrations%rowtype;
  v_cancelled public.registrations%rowtype;
  v_member_count integer := 0;
  v_occupied integer := 0;
  v_reg_id uuid := null;
  v_reg_status text := null;
  v_code text;
  v_contact text;
  v_pay_method text;
  v_applicant_name text;
  v_applicant_initials text;
  v_attendance_rate integer;
  v_noshow_count integer;
  v_message text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  select * into v_member
  from public.crew_members
  where id = p_member_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'message', '정회원 신청 내역을 찾을 수 없습니다.');
  end if;

  select * into v_session
  from public.sessions
  where id = p_session_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'message', '세션을 찾을 수 없습니다.');
  end if;

  if v_member.host_id <> v_session.host_id then
    return jsonb_build_object('ok', false, 'message', '해당 세션의 호스트 소속 신청자가 아닙니다.');
  end if;

  if not exists (
    select 1
    from public.hosts h
    where h.id = v_session.host_id
      and h.owner_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'message', '대표 호스트만 정회원을 승인할 수 있습니다.');
  end if;

  -- 1. Activate crew membership & sync hosts.member_count
  update public.crew_members
  set
    status = 'active',
    joined_at = coalesce(joined_at, now()),
    updated_at = now()
  where id = p_member_id;

  select count(*)::integer into v_member_count
  from public.crew_members
  where host_id = v_session.host_id
    and status = 'active';

  update public.hosts
  set member_count = v_member_count
  where id = v_session.host_id;

  -- 2. Auto-enroll into target session if no active registration exists
  select * into v_existing_reg
  from public.registrations
  where session_id = p_session_id
    and user_id = v_member.user_id
    and status <> 'cancelled'
  limit 1;

  if found then
    v_reg_id := v_existing_reg.id;
    v_reg_status := v_existing_reg.status;
    v_message := '정회원 승인이 완료되었습니다. (이미 해당 세션에 신청된 멤버입니다.)';
  else
    select count(*)::integer into v_occupied
    from public.registrations
    where session_id = p_session_id
      and status in ('confirmed', 'attended', 'pending_payment');

    if v_occupied < v_session.capacity then
      if v_session.pricing_type in ('paid', 'deposit') and coalesce(v_session.price_krw, 0) > 0 then
        v_reg_status := 'pending_payment';
      else
        v_reg_status := 'confirmed';
      end if;
    elsif v_session.allow_waitlist then
      v_reg_status := 'waitlisted';
    else
      v_reg_status := null;
    end if;

    if v_reg_status is not null then
      select * into v_profile
      from public.profiles
      where id = v_member.user_id;
      v_profile_found := found;

      v_applicant_name := coalesce(
        nullif(trim(case when v_profile_found then v_profile.display_name else null end), ''),
        nullif(trim(v_member.member_name), ''),
        '러너'
      );
      v_applicant_initials := coalesce(
        nullif(trim(case when v_profile_found then v_profile.avatar_initials else null end), ''),
        nullif(trim(v_member.member_initials), ''),
        'RW'
      );
      v_attendance_rate := case when v_profile_found then coalesce(v_profile.attendance_rate, 100) else 100 end;
      v_noshow_count := case when v_profile_found then coalesce(v_profile.total_noshow, 0) else 0 end;

      v_contact := public.normalize_kr_phone(
        coalesce(
          nullif(trim(v_member.emergency_contact), ''),
          nullif(trim(case when v_profile_found then v_profile.emergency_contact else null end), ''),
          ''
        )
      );
      if v_contact = '' then
        v_contact := '미입력';
      end if;

      v_code := 'RAW-' || upper(substr(encode(extensions.gen_random_bytes(3), 'hex'), 1, 4));
      v_pay_method := case when v_reg_status = 'pending_payment' then 'bank_transfer' else 'none' end;

      select * into v_cancelled
      from public.registrations
      where session_id = p_session_id
        and user_id = v_member.user_id
        and status = 'cancelled'
      order by updated_at desc
      limit 1
      for update;

      if found then
        update public.registrations
        set
          applicant_name = v_applicant_name,
          applicant_initials = v_applicant_initials,
          applicant_attendance_rate = v_attendance_rate,
          applicant_noshow_count = v_noshow_count,
          status = v_reg_status,
          selected_option = '일반 참여',
          custom_answer = '',
          emergency_contact = v_contact,
          waiver_agreed_at = now(),
          ref_type = 'direct',
          checkin_code = v_code,
          fee_rate_pct = 0,
          platform_fee_krw = 0,
          payment_method = v_pay_method,
          created_at = now(),
          updated_at = now()
        where id = v_cancelled.id
        returning id into v_reg_id;
      else
        insert into public.registrations (
          session_id, user_id, applicant_name, applicant_initials,
          applicant_attendance_rate, applicant_noshow_count,
          status, selected_option, custom_answer, emergency_contact,
          ref_type, checkin_code, fee_rate_pct, platform_fee_krw, payment_method
        )
        values (
          p_session_id, v_member.user_id, v_applicant_name, v_applicant_initials,
          v_attendance_rate, v_noshow_count,
          v_reg_status, '일반 참여', '', v_contact,
          'direct', v_code, 0, 0, v_pay_method
        )
        returning id into v_reg_id;
      end if;
    end if;

    v_message := case
      when v_reg_status = 'confirmed'
        then '정회원 승인 및 세션 참여가 확정되었습니다.'
      when v_reg_status = 'pending_payment'
        then '정회원 승인이 완료되었으며 유료 세션 입금 확인 대기로 등록되었습니다.'
      when v_reg_status = 'waitlisted'
        then '정회원 승인이 완료되었으며 정원 마감으로 대기열에 등록되었습니다.'
      else
        '정회원 승인이 완료되었습니다. (세션 정원이 마감되어 자동 등록은 생략되었습니다.)'
    end;
  end if;

  return jsonb_build_object(
    'ok', true,
    'member_id', p_member_id,
    'status', 'active',
    'member_count', v_member_count,
    'registration_id', v_reg_id,
    'registration_status', v_reg_status,
    'message', v_message
  );
end;
$$;

revoke all on function public.approve_crew_member_for_session(uuid, uuid) from public;
grant execute on function public.approve_crew_member_for_session(uuid, uuid) to authenticated;
