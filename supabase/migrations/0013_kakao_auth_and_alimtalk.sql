-- ============================================================================
-- Back to Raw — Migration 0013: Kakao OAuth Profile Trigger Hardening &
-- Alimtalk Recipient Phone Support in Notification Dispatch RPC
-- ============================================================================

-- 1. Harden handle_new_user() for Kakao OAuth (nickname, thumbnail_image, nullable email)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_initials text;
  v_phone text;
  v_avatar text;
  v_email text;
begin
  v_email := coalesce(trim(new.email), '');
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'preferred_username'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'user_name'), ''),
    nullif(split_part(v_email, '@', 1), ''),
    '러너'
  );
  v_initials := upper(left(v_name, 2));
  v_phone := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'emergency_contact'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'phone_number'), ''),
    ''
  );
  v_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'thumbnail_image'), '')
  );

  insert into public.profiles (
    id,
    display_name,
    email,
    avatar_initials,
    avatar_url,
    emergency_contact,
    bio,
    favorite_sports
  )
  values (
    new.id,
    v_name,
    v_email,
    v_initials,
    v_avatar,
    v_phone,
    'Back to Raw 액티브 멤버',
    array['running', 'hiking']
  )
  on conflict (id) do update
    set email = case
          when excluded.email <> '' then excluded.email
          else public.profiles.email
        end,
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);

  return new;
end;
$$;

-- 2. Extend get_notification_dispatch_targets() to also return emergency_contact (phone)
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
      return jsonb_build_object('ok', false, 'message', '세션 운영진만 리마인더를 발송할 수 있습니다.');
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

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'registration_id', r.id,
        'user_id', r.user_id,
        'applicant_name', r.applicant_name,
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

revoke execute on function public.get_notification_dispatch_targets(uuid, uuid) from public, anon;
grant execute on function public.get_notification_dispatch_targets(uuid, uuid) to authenticated;
