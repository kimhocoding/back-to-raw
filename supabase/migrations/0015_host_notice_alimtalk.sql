-- ============================================================================
-- Back to Raw — Migration 0015: Host Notice Alimtalk Center, Batch Tracking,
-- and Multi-Audience / Selected-Recipients Dispatch RPC
-- ============================================================================

-- 1. Expand notification_logs.event_type CHECK constraint to include 'host_notice'
do $$
declare
  v_con text;
begin
  for v_con in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'notification_logs'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%event_type%'
  loop
    execute format('alter table public.notification_logs drop constraint if exists %I', v_con);
  end loop;
end $$;

alter table public.notification_logs
  add constraint notification_logs_event_type_check
  check (
    event_type in (
      'registration_confirmed',
      'registration_pending',
      'host_new_applicant',
      'status_approved',
      'status_cancelled',
      'dday_reminder',
      'host_notice'
    )
  );

-- 2. Add batch_id for accurate per-session manual batch rate-limiting & audit grouping
alter table public.notification_logs
  add column if not exists batch_id text not null default '';

create index if not exists idx_notification_logs_session_event_created
  on public.notification_logs (session_id, event_type, created_at desc);

-- 3. Upgrade get_notification_dispatch_targets() to support multi-status & selected registrationIds
drop function if exists public.get_notification_dispatch_targets(uuid, uuid);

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

revoke all on function public.get_notification_dispatch_targets(uuid, uuid, boolean, uuid[]) from public, anon;
grant execute on function public.get_notification_dispatch_targets(uuid, uuid, boolean, uuid[]) to authenticated;
