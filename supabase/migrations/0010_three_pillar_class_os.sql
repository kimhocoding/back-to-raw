-- 0010_three_pillar_class_os.sql
-- 3-Pillar (Event / Crew / Class) + Class OS:
-- 1) hosts.coach_credentials
-- 2) sessions.ticket_tiers & sessions.class_details
-- 3) registrations.coach_note / coach_video_url / coach_note_updated_at + save_coach_note RPC
-- 4) reviews.is_verified_attendance + submit_session_review RPC
-- 5) Server-verified ticket tier pricing & capacity in apply_to_session / prepare_payment_order
-- 6) Realistic Class OS seed metadata & verified reviews

-- 1) Extend hosts, sessions, registrations, reviews
alter table public.hosts
  add column if not exists coach_credentials text[] not null default '{}';

alter table public.sessions
  add column if not exists ticket_tiers jsonb not null default '[]'::jsonb,
  add column if not exists class_details jsonb not null default '{}'::jsonb;

alter table public.registrations
  add column if not exists coach_note text not null default '',
  add column if not exists coach_video_url text not null default '',
  add column if not exists coach_note_updated_at timestamptz;

alter table public.reviews
  add column if not exists is_verified_attendance boolean not null default false;

-- 2) RPC: save_coach_note (staff only)
create or replace function public.save_coach_note(
  p_registration_id uuid,
  p_coach_note text,
  p_coach_video_url text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_reg public.registrations%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  select * into v_reg from public.registrations where id = p_registration_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', '수강생 신청 내역을 찾을 수 없습니다.');
  end if;

  if not public.is_session_staff(v_reg.session_id, v_uid) then
    return jsonb_build_object('ok', false, 'message', '해당 세션의 호스트 또는 공동 운영진만 코칭 노트를 작성할 수 있습니다.');
  end if;

  update public.registrations
  set
    coach_note = coalesce(trim(p_coach_note), ''),
    coach_video_url = coalesce(trim(p_coach_video_url), ''),
    coach_note_updated_at = now(),
    updated_at = now()
  where id = p_registration_id;

  return jsonb_build_object(
    'ok', true,
    'registration_id', p_registration_id,
    'message', '1:1 코칭 노트가 저장되어 수강생의 내 일정 화면에 반영되었습니다.'
  );
end;
$$;

revoke all on function public.save_coach_note(uuid, text, text) from public, anon;
grant execute on function public.save_coach_note(uuid, text, text) to authenticated;

-- 3) RPC: submit_session_review (server-verified attendance badge)
create or replace function public.submit_session_review(
  p_session_id uuid,
  p_host_id uuid,
  p_rating integer,
  p_content text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_verified boolean := false;
  v_review public.reviews%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  if p_rating < 1 or p_rating > 5 then
    return jsonb_build_object('ok', false, 'message', '별점은 1~5점 사이로 선택해 주세요.');
  end if;

  if trim(coalesce(p_content, '')) = '' then
    return jsonb_build_object('ok', false, 'message', '후기 내용을 입력해 주세요.');
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found then
    return jsonb_build_object('ok', false, 'message', '사용자 프로필을 찾을 수 없습니다.');
  end if;

  if exists (
    select 1 from public.reviews
    where session_id = p_session_id and user_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'message', '이미 이 세션에 후기를 남기셨습니다.');
  end if;

  select (
    exists (
      select 1
      from public.registrations r
      join public.sessions s on s.id = r.session_id
      where r.user_id = v_uid
        and r.status = 'attended'
        and (r.session_id = p_session_id or s.host_id = p_host_id)
    )
    or exists (
      select 1
      from public.occurrence_checkins oc
      join public.sessions s on s.id = oc.session_id
      where oc.user_id = v_uid
        and oc.status = 'present'
        and (oc.session_id = p_session_id or s.host_id = p_host_id)
    )
  ) into v_verified;

  insert into public.reviews (
    session_id, host_id, user_id, author_name, rating, content, is_verified_attendance
  )
  values (
    p_session_id, p_host_id, v_uid,
    coalesce(nullif(trim(v_profile.display_name), ''), 'Back to Raw 멤버'),
    p_rating, trim(p_content), v_verified
  )
  returning * into v_review;

  return jsonb_build_object(
    'ok', true,
    'review_id', v_review.id,
    'is_verified_attendance', v_verified,
    'message', case
      when v_verified then '참여 인증 후기가 등록되었습니다!'
      else '소중한 후기가 등록되었습니다!'
    end
  );
end;
$$;

revoke all on function public.submit_session_review(uuid, uuid, integer, text) from public, anon;
grant execute on function public.submit_session_review(uuid, uuid, integer, text) to authenticated;

-- 4) Upgrade apply_to_session with server-side ticket tier price & capacity verification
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
        return jsonb_build_object(
          'ok', false,
          'message', '상위 정기 코스/크루 확정 멤버 또는 크루 정회원만 참여할 수 있는 전용 세션입니다.'
        );
      end if;
    else
      if not v_is_crew_member and not public.is_session_staff(p_session_id, v_uid) then
        return jsonb_build_object(
          'ok', false,
          'message', '이 세션은 크루 정회원 전용입니다. 크루 홈에서 정회원 가입을 먼저 신청해 주세요.'
        );
      end if;
    end if;
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found then
    return jsonb_build_object('ok', false, 'message', '사용자 프로필을 찾을 수 없습니다.');
  end if;

  v_selected_opt := coalesce(nullif(trim(p_selected_option), ''), '일반 참여');
  v_base_price := coalesce(v_session.price_krw, 0);

  -- Server-verified ticket tier price & per-tier capacity check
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

  if v_session.pricing_type = 'paid' and v_base_price > 0 then
    v_fee_rate := case when v_ref = 'host_link' then 7 else 10 end;
    v_fee_krw := round((v_base_price::numeric * v_fee_rate) / 100)::integer;
  else
    v_fee_rate := 0;
    v_fee_krw := 0;
  end if;

  if v_occupied >= v_session.capacity or (v_tier_cap > 0 and v_tier_occupied >= v_tier_cap) then
    if not v_session.allow_waitlist then
      return jsonb_build_object('ok', false, 'message', '선택한 티켓 정원이 마감되었습니다.');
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
  v_contact := coalesce(
    nullif(trim(p_emergency_contact), ''),
    nullif(v_parent_reg.emergency_contact, ''),
    nullif(v_profile.emergency_contact, ''),
    '미입력'
  );

  if trim(coalesce(p_emergency_contact, '')) <> '' and v_profile.emergency_contact = '' then
    update public.profiles set emergency_contact = trim(p_emergency_contact) where id = v_uid;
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

-- 5) Upgrade prepare_payment_order with server-side ticket tier price & capacity verification
create or replace function public.prepare_payment_order(
  p_session_id uuid,
  p_selected_option text default '일반 참여',
  p_custom_answer text default '',
  p_emergency_contact text default '',
  p_ref_type text default 'discover',
  p_payment_method text default 'tosspay',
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
  v_is_crew_member boolean := false;
  v_selected_opt text;
  v_matched_tier jsonb := null;
  v_base_price integer := 0;
  v_tier_cap integer := 0;
  v_tier_occupied integer := 0;
  v_occupied integer;
  v_ref text;
  v_pay_method text;
  v_fee_payer text := 'guest';
  v_fee_rate integer := 0;
  v_fee_krw integer := 0;
  v_expected_krw integer := 0;
  v_host_payout_krw integer := 0;
  v_order_id text;
  v_order public.payment_orders%rowtype;
  v_contact text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  select * into v_session from public.sessions where id = p_session_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', '세션을 찾을 수 없습니다.');
  end if;

  if v_session.pricing_type not in ('paid', 'deposit') then
    return jsonb_build_object('ok', false, 'message', '결제가 필요하지 않은 무료 세션입니다.');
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
        return jsonb_build_object(
          'ok', false,
          'message', '상위 정기 코스/크루 확정 멤버 또는 크루 정회원만 참여할 수 있는 전용 세션입니다.'
        );
      end if;
    else
      if not v_is_crew_member and not public.is_session_staff(p_session_id, v_uid) then
        return jsonb_build_object(
          'ok', false,
          'message', '이 세션은 크루 정회원 전용입니다. 크루 홈에서 정회원 가입을 먼저 신청해 주세요.'
        );
      end if;
    end if;
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found then
    return jsonb_build_object('ok', false, 'message', '사용자 프로필을 찾을 수 없습니다.');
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
        if v_tier_occupied >= v_tier_cap then
          return jsonb_build_object(
            'ok', false,
            'waitlisted_only', true,
            'message', '선택하신 티켓 티어 정원이 마감되었습니다.'
          );
        end if;
      end if;
    end if;
  end if;

  if v_base_price <= 0 then
    return jsonb_build_object('ok', false, 'message', '결제가 필요하지 않은 무료 티켓입니다.');
  end if;

  select count(*) into v_occupied
  from public.registrations
  where session_id = p_session_id
    and status in ('confirmed', 'attended', 'pending_payment');

  if v_occupied >= v_session.capacity then
    return jsonb_build_object(
      'ok', false,
      'waitlisted_only', true,
      'message', '정원이 마감되었습니다. 대기자 등록으로 진행해 주세요.'
    );
  end if;

  v_ref := case when p_ref_type in ('host_link', 'discover', 'direct') then p_ref_type else 'discover' end;
  v_pay_method := case
    when p_payment_method in ('tosspay', 'kakaopay', 'card') then p_payment_method
    else 'tosspay'
  end;
  v_fee_payer := 'guest';

  if v_session.pricing_type = 'paid' then
    v_fee_rate := case when v_ref = 'host_link' then 7 else 10 end;
    v_fee_krw := round((v_base_price::numeric * v_fee_rate) / 100)::integer;
    v_expected_krw := v_base_price + v_fee_krw;
    v_host_payout_krw := v_base_price;
  else
    v_fee_rate := 0;
    v_fee_krw := 0;
    v_expected_krw := v_base_price;
    v_host_payout_krw := 0;
  end if;

  v_contact := coalesce(
    nullif(trim(p_emergency_contact), ''),
    nullif(v_parent_reg.emergency_contact, ''),
    nullif(v_profile.emergency_contact, ''),
    '미입력'
  );

  v_order_id := 'BTR-' || to_char(now() at time zone 'UTC', 'YYYYMMDDHH24MISS') || '-' ||
                upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6));

  insert into public.payment_orders (
    order_id, session_id, user_id,
    selected_option, custom_answer, emergency_contact,
    ref_type, invite_code, payment_method,
    pricing_type, fee_payer,
    base_amount_krw, platform_fee_krw, expected_amount_krw, host_payout_krw,
    status
  )
  values (
    v_order_id, p_session_id, v_uid,
    v_selected_opt,
    coalesce(p_custom_answer, ''),
    v_contact,
    v_ref,
    '',
    v_pay_method,
    v_session.pricing_type,
    v_fee_payer,
    v_base_price,
    v_fee_krw,
    v_expected_krw,
    v_host_payout_krw,
    'ready'
  )
  returning * into v_order;

  return jsonb_build_object(
    'ok', true,
    'order_id', v_order.order_id,
    'order_name', left(v_session.title || ' · ' || v_selected_opt, 90),
    'amount', v_order.expected_amount_krw,
    'base_amount_krw', v_order.base_amount_krw,
    'platform_fee_krw', v_order.platform_fee_krw,
    'host_payout_krw', v_order.host_payout_krw,
    'pricing_type', v_order.pricing_type,
    'fee_payer', v_order.fee_payer,
    'session_slug', v_session.slug,
    'customer_name', coalesce(nullif(trim(v_profile.display_name), ''), 'Back to Raw 멤버')
  );
end;
$$;

revoke all on function public.prepare_payment_order(uuid, text, text, text, text, text, text) from public, anon;
grant execute on function public.prepare_payment_order(uuid, text, text, text, text, text, text) to authenticated;

-- 6) Seed realistic coach_credentials, class_details, ticket_tiers & verified attendance reviews
update public.hosts
set coach_credentials = array['페도티스트 3급', '슈피팅 · 보행 분석 2,000명+', '10K 39분대 · 풀코스 완주']
where handle = 'raw_run_lab';

update public.hosts
set coach_credentials = array['UTMB 100K 완주', '산악 안전 리더 자격', '서울 트레일 클리닉 50회+']
where handle = 'seoul_ridge';

update public.hosts
set coach_credentials = array['HYROX 프로 디비전 완주', 'NSCA-CSCS 공인 코치', '하이브리드 컨디셔닝 전문']
where handle = 'kinetic_seongsu';

update public.hosts
set coach_credentials = array['물리치료 기반 모빌리티 코치', '요가 얼라이언스 RYT-500', '러너 리커버리 누적 40회+']
where handle = 'raw_flow_hannam';

update public.sessions
set
  ticket_tiers = '[
    {"id":"trail-single","name":"1회 일출 클리닉권","priceKrw":35000,"capacity":8,"description":"업힐 파워하이킹 · 다운힐 브레이킹 실전 1회 + 착지 영상 피드백","sessionsCount":1},
    {"id":"trail-pack","name":"4주 트레일 마스터 패키지","priceKrw":120000,"capacity":4,"description":"주말 산악 실전 4회 + 개인 주법 리포트 및 트레일 장비 세팅 점검","sessionsCount":4}
  ]'::jsonb,
  class_details = '{
    "targetAudience": "로드 10K 55분 이하로 달릴 수 있으며, 북한산 능선 업힐과 바위 구간 다운힐을 안전하게 배우고 싶은 트레일 입문~중급 러너",
    "timeline": [
      {"time":"06:30","title":"집결 · 장비 체크 & 발목 모빌리티 워밍업","detail":"트레일화 끈 세팅과 스틱/베스트 피팅 점검 후 동적 스트레칭"},
      {"time":"06:50","title":"업힐 파워하이킹 & 호흡 리듬 드릴","detail":"경사도별 보폭 조절과 심박 존2 유지 전략을 구간별로 실습"},
      {"time":"08:10","title":"백운대 능선 통과 & 다운힐 시선·착지 교정","detail":"발목 부상을 줄이는 짧은 피치와 무게중심 이동 집중 코칭"},
      {"time":"09:10","title":"하산 쿨다운 & 1:1 영상 피드백 안내","detail":"촬영된 주행 폼 정리 및 내 일정 코칭 노트 공유"}
    ],
    "includedItems": ["코치 1:1 주법 영상 피드백 리포트", "전해질 보급 스틱 1포", "안전 구급 키트 및 후미 서포트"],
    "bringItems": ["트레일 러닝화 필수", "물 500ml 이상 (소프트플라스크 권장)", "가벼운 윈드쉘 자켓", "행동식/에너지젤 2개"]
  }'::jsonb
where slug = 'bukhansan-sunrise-trail-12k';

update public.sessions
set
  ticket_tiers = '[
    {"id":"hyrox-dropin","name":"1회 시뮬레이션 체험권","priceKrw":39000,"capacity":8,"description":"HYROX 8스테이션 하프 시뮬레이션 1회 + 랩타임 측정","sessionsCount":1},
    {"id":"hyrox-4w","name":"4주 정규 대비반 패키지","priceKrw":139000,"capacity":8,"description":"4주 커리큘럼 전 회차 + 페이스 전략표 + 1:1 자세 교정 리포트","sessionsCount":4}
  ]'::jsonb,
  class_details = '{
    "targetAudience": "HYROX SEOUL 솔로·더블스 완주 및 기록 단축을 목표로 슬레드·로잉·월볼 전환 효율을 끌어올리고 싶은 하이브리드 애슬리트",
    "timeline": [
      {"time":"10:00","title":"오프닝 브리핑 & 관절 가동성 워밍업","detail":"고관절·흉추 활성화와 스테이션별 규정 폼 핵심 요약"},
      {"time":"10:15","title":"스테이션 테크닉 집중 드릴","detail":"슬레드 푸시/풀 무게중심, 버피 브로드점프 호흡법 교정"},
      {"time":"10:45","title":"실전 러닝 + 4스테이션 트랜지션 시뮬레이션","detail":"심박 상승 상태에서 1km 러닝 직후 스테이션 진입 페이스 체감"},
      {"time":"11:20","title":"랩타임 리뷰 & 1:1 코칭 피드백","detail":"취약 스테이션 분석 및 주간 보강 루틴 전달"}
    ],
    "includedItems": ["HYROX 공식 규격 장비(슬레드·스키에르그·로잉·월볼) 이용", "랩타임 기록 및 1:1 코칭 리포트", "샤워실 · 락커 이용"],
    "bringItems": ["실내 전용 러닝화 또는 트레이닝화", "개인 물통 · 스포츠 타월", "여벌 운동복"]
  }'::jsonb
where slug = 'hyrox-seoul-full-simulation-seongsu';

update public.sessions
set
  ticket_tiers = '[
    {"id":"flow-single","name":"1회 선데이 리커버리권","priceKrw":28000,"capacity":10,"description":"고관절·발목 모빌리티 + 15분 호흡 리셋 75분 클래스","sessionsCount":1},
    {"id":"flow-4pack","name":"월간 4회 리커버리 패스","priceKrw":99000,"capacity":4,"description":"매주 일요일 4회 자유 수강 + 개인 뻣뻣한 부위 맞춤 홈루틴 노트","sessionsCount":4}
  ]'::jsonb,
  class_details = '{
    "targetAudience": "주말 장거리 러닝·등산 후 종아리, 아킬레스건, 고관절 뻣뻣함을 기능적으로 풀고 다음 주 컨디션을 끌어올리고 싶은 러너·하이커",
    "timeline": [
      {"time":"10:30","title":"발목 · 발바닥 근막 이완","detail":"라크로스볼과 폼롤러로 착지 충격을 받은 족저근막과 비복근 해제"},
      {"time":"10:50","title":"고관절 · 흉추 액티브 모빌리티","detail":"보폭과 팔 치기 효율을 결정짓는 장요근·둔근 가동범위 확장"},
      {"time":"11:25","title":"15분 호흡 다운레귤레이션","detail":"교감신경 긴장을 낮추고 수면·회복 속도를 높이는 횡격막 호흡"},
      {"time":"11:40","title":"따뜻한 허브티 & 개인별 홈루틴 Q&A","detail":"내 일정 코칭 노트에 맞춤 스트레칭 루틴 기록"}
    ],
    "includedItems": ["프리미엄 매트 · 폼롤러 · 라크로스볼 전원 제공", "세션 후 따뜻한 허브티", "1:1 맞춤 홈 모빌리티 노트"],
    "bringItems": ["움직임이 편한 운동복", "개인 양말 또는 맨발 참여 가능"]
  }'::jsonb
where slug = 'sunday-runners-mobility-breathwork-hannam';

-- Mark existing class/host seed reviews as verified attendance & add verified mobility review
update public.reviews
set is_verified_attendance = true
where id in (
  'b1a74fbd-cd80-463d-856f-0264a6be3f97',
  'bcdad460-cfdd-4c4a-a53b-1a460ac70be9',
  '4bc0df2f-c75b-4d87-90cd-3fa03bc17895'
);

insert into public.reviews (
  session_id, host_id, user_id, author_name, rating, content, is_verified_attendance
)
select
  s.id,
  s.host_id,
  null,
  '이서윤',
  5,
  '토요일 15K 뛰고 일요일 오전에 들었는데 고관절 뻐근함이 확 풀렸어요. 수업 후 내 일정에 남겨주신 홈 모빌리티 노트까지 너무 실용적입니다.',
  true
from public.sessions s
where s.slug = 'sunday-runners-mobility-breathwork-hannam'
  and not exists (
    select 1 from public.reviews r
    where r.session_id = s.id and r.author_name = '이서윤'
  );
