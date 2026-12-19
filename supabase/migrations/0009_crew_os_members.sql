-- 0009_crew_os_members.sql
-- Crew OS v1: crew profile metadata, protected host_private_info (crew chat), crew_members & RPCs,
-- and members_only session gating for active crew members.

-- 1) Extend public.hosts with crew metadata
alter table public.hosts
  add column if not exists home_region text not null default '',
  add column if not exists regular_schedule text not null default '',
  add column if not exists pace_range text not null default '',
  add column if not exists is_recruiting_members boolean not null default true,
  add column if not exists member_join_question text not null default '',
  add column if not exists member_count integer not null default 0;

-- 2) Create public.crew_members with strict RLS
create table if not exists public.crew_members (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.hosts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  member_name text not null default '',
  member_initials text not null default 'RW',
  status text not null default 'pending' check (status in ('pending', 'active', 'inactive', 'rejected')),
  role text not null default 'member' check (role in ('leader', 'staff', 'pacer', 'member')),
  cohort_label text not null default '',
  join_answer text not null default '',
  emergency_contact text not null default '',
  admin_memo text not null default '',
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (host_id, user_id)
);

create index if not exists idx_crew_members_host_status
  on public.crew_members (host_id, status);
create index if not exists idx_crew_members_user_id
  on public.crew_members (user_id);

alter table public.crew_members enable row level security;

drop policy if exists crew_members_select_own_or_owner on public.crew_members;
create policy crew_members_select_own_or_owner
on public.crew_members
for select
to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1
    from public.hosts h
    where h.id = crew_members.host_id
      and h.owner_id = (select auth.uid())
  )
);

-- 3) Create public.host_private_info to protect members-only crew openchat URL
create table if not exists public.host_private_info (
  host_id uuid primary key references public.hosts(id) on delete cascade,
  crew_chat_url text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.host_private_info enable row level security;

drop policy if exists host_private_info_select_owner_or_active_member on public.host_private_info;
create policy host_private_info_select_owner_or_active_member
on public.host_private_info
for select
to authenticated
using (
  exists (
    select 1
    from public.hosts h
    where h.id = host_private_info.host_id
      and h.owner_id = (select auth.uid())
  )
  or exists (
    select 1
    from public.crew_members cm
    where cm.host_id = host_private_info.host_id
      and cm.user_id = (select auth.uid())
      and cm.status = 'active'
  )
);

drop policy if exists host_private_info_insert_owner on public.host_private_info;
create policy host_private_info_insert_owner
on public.host_private_info
for insert
to authenticated
with check (
  exists (
    select 1
    from public.hosts h
    where h.id = host_private_info.host_id
      and h.owner_id = (select auth.uid())
  )
);

drop policy if exists host_private_info_update_owner on public.host_private_info;
create policy host_private_info_update_owner
on public.host_private_info
for update
to authenticated
using (
  exists (
    select 1
    from public.hosts h
    where h.id = host_private_info.host_id
      and h.owner_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.hosts h
    where h.id = host_private_info.host_id
      and h.owner_id = (select auth.uid())
  )
);

drop policy if exists host_private_info_delete_owner on public.host_private_info;
create policy host_private_info_delete_owner
on public.host_private_info
for delete
to authenticated
using (
  exists (
    select 1
    from public.hosts h
    where h.id = host_private_info.host_id
      and h.owner_id = (select auth.uid())
  )
);

-- 4) RPC: Apply to crew (pending creation or re-application after rejected/inactive)
create or replace function public.apply_to_crew(
  p_host_id uuid,
  p_join_answer text default '',
  p_emergency_contact text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_host public.hosts%rowtype;
  v_profile public.profiles%rowtype;
  v_existing public.crew_members%rowtype;
  v_member public.crew_members%rowtype;
  v_contact text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  select * into v_host from public.hosts where id = p_host_id;
  if not found then
    return jsonb_build_object('ok', false, 'message', '크루 정보를 찾을 수 없습니다.');
  end if;

  if v_host.owner_id = v_uid then
    return jsonb_build_object('ok', false, 'message', '본인이 운영하는 크루입니다.');
  end if;

  if not v_host.is_recruiting_members then
    return jsonb_build_object('ok', false, 'message', '현재 신입 크루원을 모집하고 있지 않습니다.');
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found then
    return jsonb_build_object('ok', false, 'message', '사용자 프로필을 찾을 수 없습니다.');
  end if;

  v_contact := coalesce(
    nullif(trim(p_emergency_contact), ''),
    nullif(v_profile.emergency_contact, ''),
    ''
  );

  if trim(coalesce(p_emergency_contact, '')) <> '' and v_profile.emergency_contact = '' then
    update public.profiles
    set emergency_contact = trim(p_emergency_contact)
    where id = v_uid;
  end if;

  select * into v_existing
  from public.crew_members
  where host_id = p_host_id and user_id = v_uid
  for update;

  if found then
    if v_existing.status = 'active' then
      return jsonb_build_object('ok', false, 'message', '이미 해당 크루의 정회원으로 활동 중입니다.');
    end if;
    if v_existing.status = 'pending' then
      return jsonb_build_object('ok', false, 'message', '이미 크루 가입 승인 대기 중입니다.');
    end if;

    update public.crew_members
    set
      member_name = v_profile.display_name,
      member_initials = v_profile.avatar_initials,
      status = 'pending',
      join_answer = coalesce(trim(p_join_answer), ''),
      emergency_contact = v_contact,
      updated_at = now()
    where id = v_existing.id
    returning * into v_member;
  else
    insert into public.crew_members (
      host_id, user_id, member_name, member_initials,
      status, role, join_answer, emergency_contact
    )
    values (
      p_host_id, v_uid, v_profile.display_name, v_profile.avatar_initials,
      'pending', 'member', coalesce(trim(p_join_answer), ''), v_contact
    )
    returning * into v_member;
  end if;

  return jsonb_build_object(
    'ok', true,
    'member_id', v_member.id,
    'status', v_member.status,
    'message', '크루 가입 신청이 접수되었습니다. 크루장 승인 시 정회원 패스와 오픈채팅이 열립니다.'
  );
end;
$$;

revoke all on function public.apply_to_crew(uuid, text, text) from public, anon;
grant execute on function public.apply_to_crew(uuid, text, text) to authenticated;

-- 5) RPC: Review / update crew member (owner only, atomic member_count sync)
create or replace function public.review_crew_member(
  p_member_id uuid,
  p_status text,
  p_role text default null,
  p_cohort_label text default null,
  p_admin_memo text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_member public.crew_members%rowtype;
  v_host public.hosts%rowtype;
  v_updated public.crew_members%rowtype;
  v_active_count integer := 0;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  if p_status not in ('pending', 'active', 'inactive', 'rejected') then
    return jsonb_build_object('ok', false, 'message', '유효하지 않은 멤버 상태입니다.');
  end if;

  if p_role is not null and p_role not in ('leader', 'staff', 'pacer', 'member') then
    return jsonb_build_object('ok', false, 'message', '유효하지 않은 크루 역할입니다.');
  end if;

  select * into v_member from public.crew_members where id = p_member_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', '크루 멤버 정보를 찾을 수 없습니다.');
  end if;

  select * into v_host from public.hosts where id = v_member.host_id for update;
  if not found or v_host.owner_id <> v_uid then
    return jsonb_build_object('ok', false, 'message', '크루 소유자만 멤버를 관리할 수 있습니다.');
  end if;

  update public.crew_members
  set
    status = p_status,
    role = coalesce(p_role, v_member.role),
    cohort_label = coalesce(p_cohort_label, v_member.cohort_label),
    admin_memo = coalesce(p_admin_memo, v_member.admin_memo),
    joined_at = case
      when p_status = 'active' and v_member.joined_at is null then now()
      else v_member.joined_at
    end,
    updated_at = now()
  where id = p_member_id
  returning * into v_updated;

  select count(*)::integer into v_active_count
  from public.crew_members
  where host_id = v_member.host_id
    and status = 'active';

  update public.hosts
  set member_count = v_active_count
  where id = v_member.host_id;

  return jsonb_build_object(
    'ok', true,
    'member_id', v_updated.id,
    'status', v_updated.status,
    'role', v_updated.role,
    'member_count', v_active_count,
    'message', case
      when p_status = 'active' and v_member.status <> 'active' then '정회원으로 승인되었습니다.'
      when p_status = 'rejected' then '가입 신청이 거절되었습니다.'
      when p_status = 'inactive' then '휴면 상태로 전환되었습니다.'
      else '크루 멤버 정보가 저장되었습니다.'
    end
  );
end;
$$;

revoke all on function public.review_crew_member(uuid, text, text, text, text) from public, anon;
grant execute on function public.review_crew_member(uuid, text, text, text, text) to authenticated;

-- 6) RPC: Leave crew (self inactive + atomic member_count sync)
create or replace function public.leave_crew(
  p_host_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_member public.crew_members%rowtype;
  v_active_count integer := 0;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  select * into v_member
  from public.crew_members
  where host_id = p_host_id and user_id = v_uid
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'message', '가입된 크루 멤버십을 찾을 수 없습니다.');
  end if;

  update public.crew_members
  set status = 'inactive', updated_at = now()
  where id = v_member.id;

  select count(*)::integer into v_active_count
  from public.crew_members
  where host_id = p_host_id
    and status = 'active';

  update public.hosts
  set member_count = v_active_count
  where id = p_host_id;

  return jsonb_build_object(
    'ok', true,
    'member_count', v_active_count,
    'message', '크루에서 탈퇴했습니다.'
  );
end;
$$;

revoke all on function public.leave_crew(uuid) from public, anon;
grant execute on function public.leave_crew(uuid) to authenticated;

-- 7) Extend apply_to_session & prepare_payment_order for crew members_only sessions
-- Preserves 7%/10% guest-paid fee model & no invite-code gate from 0008.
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

  -- Check membership for members_only sessions (both parent-linked flash events & standalone crew-only sessions)
  if v_session.visibility = 'members_only' then
    select exists (
      select 1
      from public.crew_members cm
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

  -- Check membership for members_only sessions
  if v_session.visibility = 'members_only' then
    select exists (
      select 1
      from public.crew_members cm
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

-- 8) Populate realistic Crew OS metadata on Seoul seed hosts
update public.hosts
set
  home_region = '잠실 트랙 · 여의도·반포 한강',
  regular_schedule = '매주 수 19:30 · 목 20:00',
  pace_range = '4''00"~5''45" · 그룹별 페이서 운영',
  is_recruiting_members = true,
  member_join_question = '최근 10K 기록(또는 평소 페이스)과 함께 달성하고 싶은 목표를 알려주세요.'
where handle = 'raw_run_lab';

update public.hosts
set
  home_region = '북한산 · 인왕산 · 청계산',
  regular_schedule = '매주 토 06:30 · 일 07:00',
  pace_range = '입문~중급 · 트레일 초보 환영',
  is_recruiting_members = true,
  member_join_question = '최근 등산/트레일 러닝 경험과 보유 중인 트레일화 여부를 알려주세요.'
where handle = 'seoul_ridge';

update public.hosts
set
  home_region = '성수 연무장길 · 서울숲',
  regular_schedule = '매주 토 10:00 · 일 09:00',
  pace_range = '오픈~프로 · 스케일링 가능',
  is_recruiting_members = true,
  member_join_question = 'HYROX 대회 목표(솔로/더블스)와 평소 러닝·근력 운동 빈도를 적어주세요.'
where handle = 'kinetic_seongsu';

update public.hosts
set
  home_region = '한남동 · 서울숲 잔디마당',
  regular_schedule = '매주 일 10:30 · 평일 저녁 팝업',
  pace_range = '전 레벨 환영 · 러너·하이커 특화',
  is_recruiting_members = true,
  member_join_question = '주로 즐기는 스포츠 종목과 집중적으로 풀고 싶은 부위를 알려주세요.'
where handle = 'raw_flow_hannam';
