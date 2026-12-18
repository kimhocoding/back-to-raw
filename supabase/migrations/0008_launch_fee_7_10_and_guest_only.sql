-- 0008_launch_fee_7_10_and_guest_only.sql
-- Launch business model lock-in:
-- 1) Platform fee: host_link 7% / platform discover 10% (deposit 0%), guest-paid only (host 100% payout)
-- 2) Remove private invite code gate while preserving column & RPC parameter signatures for backward compatibility

-- 1) Dynamically drop any existing fee_rate_pct CHECK constraint on public.registrations and recreate with (0, 5, 7, 9, 10)
do $$
declare
  v_con record;
begin
  for v_con in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.registrations'::regclass
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%fee_rate_pct%'
  loop
    execute format('alter table public.registrations drop constraint if exists %I', v_con.conname);
  end loop;

  alter table public.registrations
    add constraint registrations_fee_rate_pct_check
    check (fee_rate_pct in (0, 5, 7, 9, 10));
end;
$$;

-- 2) Normalize existing sessions to guest-paid only and clear any legacy invite codes
update public.sessions
set fee_payer = 'guest'
where fee_payer is distinct from 'guest';

update public.sessions
set has_invite_code = false
where has_invite_code is distinct from false;

update public.session_private_info
set invite_code = '',
    updated_at = now()
where trim(coalesce(invite_code, '')) <> '';

-- 3) Update apply_to_session: 7% / 10% fee rate, invite code check removed (signature preserved)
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

  -- Guest platform fee calculation for paid sessions: host_link 7%, discover/direct 10%
  if v_session.pricing_type = 'paid' and v_session.price_krw > 0 then
    v_fee_rate := case when v_ref = 'host_link' then 7 else 10 end;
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

-- 4) Update prepare_payment_order: guest-paid only, 7% / 10% fee rate, invite code check removed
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

  if v_session.pricing_type not in ('paid', 'deposit') or coalesce(v_session.price_krw, 0) <= 0 then
    return jsonb_build_object('ok', false, 'message', '결제가 필요하지 않은 무료 세션입니다.');
  end if;

  if exists (
    select 1 from public.registrations
    where session_id = p_session_id and user_id = v_uid and status <> 'cancelled'
  ) then
    return jsonb_build_object('ok', false, 'message', '이미 신청한 세션입니다.');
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
    v_fee_krw := round((v_session.price_krw::numeric * v_fee_rate) / 100)::integer;
    v_expected_krw := v_session.price_krw + v_fee_krw;
    v_host_payout_krw := v_session.price_krw;
  else
    -- Deposit: 0% platform fee, 100% refundable upon attendance
    v_fee_rate := 0;
    v_fee_krw := 0;
    v_expected_krw := v_session.price_krw;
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
    coalesce(nullif(trim(p_selected_option), ''), '일반 참여'),
    coalesce(p_custom_answer, ''),
    v_contact,
    v_ref,
    '',
    v_pay_method,
    v_session.pricing_type,
    v_fee_payer,
    v_session.price_krw,
    v_fee_krw,
    v_expected_krw,
    v_host_payout_krw,
    'ready'
  )
  returning * into v_order;

  return jsonb_build_object(
    'ok', true,
    'order_id', v_order.order_id,
    'order_name', left(v_session.title, 90),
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

-- 5) Update complete_paid_registration: 7% / 10% fee rate
create or replace function public.complete_paid_registration(
  p_order_id text,
  p_payment_key text,
  p_receipt_url text default null,
  p_method text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_order public.payment_orders%rowtype;
  v_session public.sessions%rowtype;
  v_profile public.profiles%rowtype;
  v_cancelled public.registrations%rowtype;
  v_reg public.registrations%rowtype;
  v_occupied integer;
  v_status text;
  v_code text;
  v_fee_rate integer;
  v_pay_method text;
begin
  select * into v_order
  from public.payment_orders
  where order_id = p_order_id
  for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'needs_auto_refund', false,
      'message', '결제 주문 정보를 찾을 수 없습니다.'
    );
  end if;

  if v_uid is not null and v_order.user_id <> v_uid then
    return jsonb_build_object(
      'ok', false,
      'needs_auto_refund', false,
      'message', '본인의 결제 주문만 승인할 수 있습니다.'
    );
  end if;

  select * into v_session from public.sessions where id = v_order.session_id for update;
  if not found then
    update public.payment_orders
    set status = 'failed', fail_reason = '세션을 찾을 수 없음'
    where id = v_order.id;
    return jsonb_build_object(
      'ok', false,
      'needs_auto_refund', true,
      'message', '세션을 찾을 수 없어 결제를 자동 취소합니다.'
    );
  end if;

  -- Idempotent return if already completed
  if v_order.status = 'paid' and v_order.registration_id is not null then
    select * into v_reg from public.registrations where id = v_order.registration_id;
    return jsonb_build_object(
      'ok', true,
      'already_paid', true,
      'status', coalesce(v_reg.status, 'confirmed'),
      'registration_id', v_order.registration_id,
      'checkin_code', coalesce(v_reg.checkin_code, ''),
      'session_slug', v_session.slug,
      'receipt_url', coalesce(v_order.receipt_url, p_receipt_url),
      'needs_auto_refund', false,
      'message', '이미 결제가 완료된 신청입니다.'
    );
  end if;

  if v_order.status <> 'ready' then
    return jsonb_build_object(
      'ok', false,
      'needs_auto_refund', false,
      'message', '이미 취소되었거나 처리된 결제 주문입니다.'
    );
  end if;

  -- Check duplicate active registration
  if exists (
    select 1 from public.registrations
    where session_id = v_order.session_id
      and user_id = v_order.user_id
      and status <> 'cancelled'
  ) then
    update public.payment_orders
    set status = 'failed',
        payment_key = p_payment_key,
        fail_reason = '중복 신청으로 자동 환불 처리'
    where id = v_order.id;
    return jsonb_build_object(
      'ok', false,
      'needs_auto_refund', true,
      'session_slug', v_session.slug,
      'message', '이미 신청된 세션이어서 중복 결제가 자동 취소됩니다.'
    );
  end if;

  -- Check remaining seats at confirm time
  select count(*) into v_occupied
  from public.registrations
  where session_id = v_order.session_id
    and status in ('confirmed', 'attended', 'pending_payment');

  if v_occupied >= v_session.capacity then
    update public.payment_orders
    set status = 'failed',
        payment_key = p_payment_key,
        fail_reason = '결제 진행 중 정원 마감 (자동 환불)'
    where id = v_order.id;
    return jsonb_build_object(
      'ok', false,
      'needs_auto_refund', true,
      'session_slug', v_session.slug,
      'message', '결제 진행 중 정원이 마감되어 결제가 자동 환불 처리됩니다.'
    );
  end if;

  select * into v_profile from public.profiles where id = v_order.user_id;
  if not found then
    update public.payment_orders
    set status = 'failed', payment_key = p_payment_key, fail_reason = '프로필 누락'
    where id = v_order.id;
    return jsonb_build_object(
      'ok', false,
      'needs_auto_refund', true,
      'session_slug', v_session.slug,
      'message', '사용자 프로필을 찾을 수 없어 결제가 자동 취소됩니다.'
    );
  end if;

  v_status := case when v_session.approval_required then 'pending_payment' else 'confirmed' end;
  v_code := 'RAW-' || upper(substr(encode(extensions.gen_random_bytes(3), 'hex'), 1, 4));
  v_fee_rate := case
    when v_order.pricing_type = 'paid' and v_order.base_amount_krw > 0
      then case when v_order.ref_type = 'host_link' then 7 else 10 end
    else 0
  end;
  v_pay_method := case
    when p_method in ('tosspay', 'kakaopay', 'card', 'bank_transfer', 'none') then p_method
    when v_order.payment_method in ('tosspay', 'kakaopay', 'card', 'bank_transfer', 'none') then v_order.payment_method
    else 'card'
  end;

  if trim(coalesce(v_order.emergency_contact, '')) <> ''
     and v_order.emergency_contact <> '미입력'
     and v_profile.emergency_contact = '' then
    update public.profiles
    set emergency_contact = v_order.emergency_contact
    where id = v_order.user_id;
  end if;

  -- Reuse previously cancelled registration row if present
  select * into v_cancelled
  from public.registrations
  where session_id = v_order.session_id
    and user_id = v_order.user_id
    and status = 'cancelled'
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
      selected_option = v_order.selected_option,
      custom_answer = v_order.custom_answer,
      emergency_contact = v_order.emergency_contact,
      waiver_agreed_at = now(),
      ref_type = v_order.ref_type,
      checkin_code = v_code,
      fee_rate_pct = v_fee_rate,
      platform_fee_krw = v_order.platform_fee_krw,
      payment_method = v_pay_method,
      payment_order_id = v_order.id,
      payment_key = p_payment_key,
      receipt_url = p_receipt_url,
      refund_status = 'none',
      created_at = now(),
      updated_at = now()
    where id = v_cancelled.id
    returning * into v_reg;
  else
    insert into public.registrations (
      session_id, user_id, applicant_name, applicant_initials,
      applicant_attendance_rate, applicant_noshow_count,
      status, selected_option, custom_answer, emergency_contact,
      ref_type, checkin_code, fee_rate_pct, platform_fee_krw, payment_method,
      payment_order_id, payment_key, receipt_url, refund_status
    )
    values (
      v_order.session_id, v_order.user_id, v_profile.display_name, v_profile.avatar_initials,
      v_profile.attendance_rate, v_profile.total_noshow,
      v_status, v_order.selected_option, v_order.custom_answer, v_order.emergency_contact,
      v_order.ref_type, v_code, v_fee_rate, v_order.platform_fee_krw, v_pay_method,
      v_order.id, p_payment_key, p_receipt_url, 'none'
    )
    returning * into v_reg;
  end if;

  update public.payment_orders
  set
    status = 'paid',
    registration_id = v_reg.id,
    payment_key = p_payment_key,
    receipt_url = p_receipt_url,
    paid_at = now()
  where id = v_order.id;

  return jsonb_build_object(
    'ok', true,
    'status', v_status,
    'registration_id', v_reg.id,
    'checkin_code', v_reg.checkin_code,
    'session_slug', v_session.slug,
    'receipt_url', p_receipt_url,
    'needs_auto_refund', false,
    'message', case
      when v_status = 'confirmed'
        then '결제 및 참여 확정이 완료되었습니다. 체크인 패스와 오픈채팅이 열렸습니다.'
      else '결제가 완료되었습니다. 호스트 승인 후 최종 확정됩니다.'
    end
  );
end;
$$;

revoke all on function public.complete_paid_registration(text, text, text, text) from public, anon;
grant execute on function public.complete_paid_registration(text, text, text, text) to authenticated;
