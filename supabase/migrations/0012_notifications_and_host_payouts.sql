-- ============================================================================
-- Back to Raw — Migration 0012: Host Payout Accounts (Strict Owner-Only RLS)
-- and Email Notification Logs / D-Day Reminder Dedup
-- ============================================================================

-- 1. Host Payout Accounts (Strictly isolated from hosts & host_private_info)
create table if not exists public.host_payout_accounts (
  host_id uuid primary key references public.hosts(id) on delete cascade,
  bank_name text not null default '',
  account_number text not null default '',
  account_holder text not null default '',
  tax_type text not null default 'individual'
    check (tax_type in ('individual', 'sole_proprietor', 'corporate')),
  payout_memo text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.host_payout_accounts enable row level security;

drop policy if exists "host_payout_accounts_owner_select" on public.host_payout_accounts;
create policy "host_payout_accounts_owner_select"
on public.host_payout_accounts
for select
to authenticated
using (
  exists (
    select 1
    from public.hosts h
    where h.id = host_payout_accounts.host_id
      and h.owner_id = (select auth.uid())
  )
);

drop policy if exists "host_payout_accounts_owner_insert" on public.host_payout_accounts;
create policy "host_payout_accounts_owner_insert"
on public.host_payout_accounts
for insert
to authenticated
with check (
  exists (
    select 1
    from public.hosts h
    where h.id = host_payout_accounts.host_id
      and h.owner_id = (select auth.uid())
  )
);

drop policy if exists "host_payout_accounts_owner_update" on public.host_payout_accounts;
create policy "host_payout_accounts_owner_update"
on public.host_payout_accounts
for update
to authenticated
using (
  exists (
    select 1
    from public.hosts h
    where h.id = host_payout_accounts.host_id
      and h.owner_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.hosts h
    where h.id = host_payout_accounts.host_id
      and h.owner_id = (select auth.uid())
  )
);

drop policy if exists "host_payout_accounts_owner_delete" on public.host_payout_accounts;
create policy "host_payout_accounts_owner_delete"
on public.host_payout_accounts
for delete
to authenticated
using (
  exists (
    select 1
    from public.hosts h
    where h.id = host_payout_accounts.host_id
      and h.owner_id = (select auth.uid())
  )
);

-- 2. Notification Logs (Email / Alimtalk history & D-Day reminder dedup)
create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.sessions(id) on delete cascade,
  registration_id uuid references public.registrations(id) on delete cascade,
  recipient_user_id uuid references auth.users(id) on delete set null,
  recipient_email text not null default '',
  channel text not null default 'email'
    check (channel in ('email', 'alimtalk')),
  event_type text not null
    check (
      event_type in (
        'registration_confirmed',
        'registration_pending',
        'host_new_applicant',
        'status_approved',
        'status_cancelled',
        'dday_reminder'
      )
    ),
  status text not null default 'sent'
    check (status in ('sent', 'skipped_no_key', 'failed')),
  subject text not null default '',
  error_message text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists idx_notification_logs_dedup
  on public.notification_logs (registration_id, event_type)
  where registration_id is not null
    and event_type = 'dday_reminder'
    and status = 'sent';

create index if not exists idx_notification_logs_session_created
  on public.notification_logs (session_id, created_at desc);

create index if not exists idx_notification_logs_recipient
  on public.notification_logs (recipient_user_id);

alter table public.notification_logs enable row level security;

drop policy if exists "notification_logs_select_own_or_staff" on public.notification_logs;
create policy "notification_logs_select_own_or_staff"
on public.notification_logs
for select
to authenticated
using (
  recipient_user_id = (select auth.uid())
  or (
    session_id is not null
    and public.is_session_staff(session_id, (select auth.uid()))
  )
);

drop policy if exists "notification_logs_insert_self_or_staff" on public.notification_logs;
create policy "notification_logs_insert_self_or_staff"
on public.notification_logs
for insert
to authenticated
with check (
  recipient_user_id = (select auth.uid())
  or (
    registration_id is not null
    and exists (
      select 1
      from public.registrations r
      where r.id = notification_logs.registration_id
        and r.user_id = (select auth.uid())
    )
  )
  or (
    session_id is not null
    and public.is_session_staff(session_id, (select auth.uid()))
  )
);

-- 3. Secure RPC for server notification route to resolve recipient emails without exposing profiles table
create or replace function public.get_notification_dispatch_targets(
  p_session_id uuid,
  p_registration_id uuid default null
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
  v_reg public.registrations%rowtype;
  v_guest_email text := '';
  v_targets jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  if p_registration_id is not null then
    select * into v_reg from public.registrations where id = p_registration_id;
    if not found then
      return jsonb_build_object('ok', false, 'message', '신청 내역을 찾을 수 없습니다.');
    end if;
    if v_reg.user_id <> v_uid and not public.is_session_staff(v_reg.session_id, v_uid) then
      return jsonb_build_object('ok', false, 'message', '알림 발송 권한이 없습니다.');
    end if;
    select * into v_session from public.sessions where id = v_reg.session_id;
  else
    if p_session_id is null or not public.is_session_staff(p_session_id, v_uid) then
      return jsonb_build_object('ok', false, 'message', '세션 운영진만 리마인더를 발송할 수 있습니다.');
    end if;
    select * into v_session from public.sessions where id = p_session_id;
  end if;

  if not found then
    return jsonb_build_object('ok', false, 'message', '세션을 찾을 수 없습니다.');
  end if;

  select * into v_host from public.hosts where id = v_session.host_id;
  if found and v_host.owner_id is not null then
    select coalesce(p.email, u.email, '')
      into v_host_email
    from auth.users u
    left join public.profiles p on p.id = u.id
    where u.id = v_host.owner_id;
  end if;

  if p_registration_id is not null then
    select coalesce(p.email, u.email, '')
      into v_guest_email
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
        'host_email', coalesce(v_host_email, '')
      ),
      'registration', jsonb_build_object(
        'id', v_reg.id,
        'user_id', v_reg.user_id,
        'applicant_name', v_reg.applicant_name,
        'email', coalesce(v_guest_email, ''),
        'checkin_code', v_reg.checkin_code,
        'selected_option', v_reg.selected_option,
        'status', v_reg.status
      )
    );
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'registration_id', r.id,
        'user_id', r.user_id,
        'applicant_name', r.applicant_name,
        'email', coalesce(p.email, u.email, ''),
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
      'host_email', coalesce(v_host_email, '')
    ),
    'targets', v_targets
  );
end;
$$;

revoke execute on function public.get_notification_dispatch_targets(uuid, uuid) from public, anon;
grant execute on function public.get_notification_dispatch_targets(uuid, uuid) to authenticated;
