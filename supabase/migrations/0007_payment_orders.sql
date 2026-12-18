-- 0007_payment_orders.sql
-- TossPayments v2 real payment orders, tamper-proof server verification, and automatic refund/deposit-return RPCs

-- 1) Create public.payment_orders table with strict RLS
create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  order_id text unique not null,
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  registration_id uuid references public.registrations(id) on delete set null,
  selected_option text not null default '일반 참여',
  custom_answer text not null default '',
  emergency_contact text not null default '',
  ref_type text not null default 'discover',
  invite_code text not null default '',
  payment_method text not null default 'tosspay',
  pricing_type text not null check (pricing_type in ('paid', 'deposit')),
  fee_payer text not null default 'guest' check (fee_payer in ('guest', 'host')),
  base_amount_krw integer not null,
  platform_fee_krw integer not null default 0,
  expected_amount_krw integer not null,
  host_payout_krw integer not null default 0,
  payment_key text,
  receipt_url text,
  status text not null default 'ready' check (status in ('ready', 'paid', 'failed', 'cancelled', 'refunded')),
  fail_reason text,
  paid_at timestamptz,
  refunded_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_orders_user_id on public.payment_orders (user_id);
create index if not exists idx_payment_orders_session_id on public.payment_orders (session_id);
create index if not exists idx_payment_orders_registration_id on public.payment_orders (registration_id);

alter table public.payment_orders enable row level security;

drop policy if exists payment_orders_select_own_or_staff on public.payment_orders;
create policy payment_orders_select_own_or_staff
on public.payment_orders
for select
to authenticated
using (
  user_id = (select auth.uid())
  or public.is_session_staff(session_id, (select auth.uid()))
);

-- 2) Extend public.registrations with PG payment metadata and refund tracking
alter table public.registrations
  add column if not exists payment_order_id uuid references public.payment_orders(id) on delete set null,
  add column if not exists payment_key text,
  add column if not exists receipt_url text,
  add column if not exists refund_status text not null default 'none';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'registrations_refund_status_check'
      and conrelid = 'public.registrations'::regclass
  ) then
    alter table public.registrations
      add constraint registrations_refund_status_check
      check (refund_status in ('none', 'refunded', 'failed'));
  end if;
end;
$$;

create index if not exists idx_registrations_payment_order_id
  on public.registrations (payment_order_id);

-- 3) RPC: Server-verified payment order preparation (never trusts client price)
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
  v_private_invite_code text := '';
  v_profile public.profiles%rowtype;
  v_parent_reg public.registrations%rowtype;
  v_occupied integer;
  v_ref text;
  v_pay_method text;
  v_fee_payer text;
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

  -- Validate optional secret invite code stored in session_private_info (skip for staff)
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
  v_fee_payer := case when v_session.fee_payer = 'host' then 'host' else 'guest' end;

  if v_session.pricing_type = 'paid' then
    v_fee_rate := case when v_ref = 'host_link' then 5 else 9 end;
    v_fee_krw := round((v_session.price_krw::numeric * v_fee_rate) / 100)::integer;
    if v_fee_payer = 'host' then
      v_expected_krw := v_session.price_krw;
      v_host_payout_krw := greatest(0, v_session.price_krw - v_fee_krw);
    else
      v_expected_krw := v_session.price_krw + v_fee_krw;
      v_host_payout_krw := v_session.price_krw;
    end if;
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
    coalesce(trim(p_invite_code), ''),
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

-- 4) RPC: Atomic completion after TossPayments confirm succeeds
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
      then case when v_order.ref_type = 'host_link' then 5 else 9 end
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

-- 5) RPC: Mark order failed / cancelled on PG error
create or replace function public.mark_payment_order_failed(
  p_order_id text,
  p_reason text default '결제 승인 실패'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_order public.payment_orders%rowtype;
begin
  select * into v_order from public.payment_orders where order_id = p_order_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', '주문을 찾을 수 없습니다.');
  end if;
  if v_uid is not null and v_order.user_id <> v_uid then
    return jsonb_build_object('ok', false, 'message', '권한이 없습니다.');
  end if;
  if v_order.status = 'ready' then
    update public.payment_orders
    set status = 'failed', fail_reason = left(coalesce(p_reason, '결제 실패'), 240)
    where id = v_order.id;
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.mark_payment_order_failed(text, text) from public, anon;
grant execute on function public.mark_payment_order_failed(text, text) to authenticated;

-- 6) RPC: Mark registration & payment order refunded after Toss cancel API succeeds
create or replace function public.mark_registration_refunded(
  p_registration_id uuid,
  p_refund_status text default 'refunded',
  p_reason text default ''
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
  if p_refund_status not in ('refunded', 'failed') then
    return jsonb_build_object('ok', false, 'message', '유효하지 않은 환불 상태입니다.');
  end if;

  select * into v_reg from public.registrations where id = p_registration_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', '신청 내역을 찾을 수 없습니다.');
  end if;

  if v_uid is not null
     and v_reg.user_id <> v_uid
     and not public.is_session_staff(v_reg.session_id, v_uid) then
    return jsonb_build_object('ok', false, 'message', '환불 상태를 갱신할 권한이 없습니다.');
  end if;

  update public.registrations
  set refund_status = p_refund_status, updated_at = now()
  where id = p_registration_id;

  if v_reg.payment_order_id is not null then
    update public.payment_orders
    set
      status = case when p_refund_status = 'refunded' then 'refunded' else status end,
      refunded_at = case when p_refund_status = 'refunded' then now() else refunded_at end,
      fail_reason = case when trim(coalesce(p_reason, '')) <> '' then left(p_reason, 240) else fail_reason end
    where id = v_reg.payment_order_id;
  end if;

  return jsonb_build_object('ok', true, 'refund_status', p_refund_status);
end;
$$;

revoke all on function public.mark_registration_refunded(uuid, text, text) from public, anon;
grant execute on function public.mark_registration_refunded(uuid, text, text) to authenticated;
