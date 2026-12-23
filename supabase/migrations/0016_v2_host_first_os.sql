-- ============================================================================
-- Back to Raw v2.0 — Migration 0016: Host-First Wellness Community OS
-- 100% Additive & Backward-Compatible with live main (backtoraw.kr)
-- ============================================================================

-- 1. Expand public.sessions sport_category CHECK constraint for Holistic Wellness
--    and add modular toggle + payment_link columns with safe defaults.
alter table public.sessions drop constraint if exists sessions_sport_category_check;

alter table public.sessions
  add constraint sessions_sport_category_check
  check (
    sport_category in (
      'running',
      'trail',
      'hiking',
      'hyrox',
      'wellness',
      'cycling',
      'climbing',
      'yoga',
      'pilates',
      'mindfulness',
      'recovery',
      'ritual',
      'fitness',
      'water',
      'retreat'
    )
  );

alter table public.sessions
  add column if not exists require_waiver boolean not null default true,
  add column if not exists is_public_explore boolean not null default true,
  add column if not exists payment_link text not null default '';

alter table public.sessions
  drop constraint if exists sessions_payment_link_check;
alter table public.sessions
  add constraint sessions_payment_link_check
  check (payment_link = '' or payment_link ~ '^https://');

create index if not exists idx_sessions_public_explore_starts
  on public.sessions (starts_at asc)
  where is_public_explore = true and status = 'open';

-- 2. Enhance public.hosts (reusable default_payment_link) & public.registrations (depositor_name)
alter table public.hosts
  add column if not exists default_payment_link text not null default '';

alter table public.hosts
  drop constraint if exists hosts_default_payment_link_check;
alter table public.hosts
  add constraint hosts_default_payment_link_check
  check (default_payment_link = '' or default_payment_link ~ '^https://');

alter table public.registrations
  add column if not exists depositor_name text not null default '';

-- 3. Korean Phone Number Normalization Helper (+82 10-... -> 010-XXXX-XXXX)
create or replace function public.normalize_kr_phone(p_raw text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_digits text;
begin
  if p_raw is null or trim(p_raw) = '' then
    return '';
  end if;
  v_digits := regexp_replace(p_raw, '[^0-9]', '', 'g');
  if v_digits like '8210%' then
    v_digits := '0' || substr(v_digits, 3);
  elsif v_digits like '8201%' then
    v_digits := substr(v_digits, 3);
  elsif v_digits like '821%' and length(v_digits) in (11, 12) then
    v_digits := '0' || substr(v_digits, 3);
  end if;
  if length(v_digits) = 11 and v_digits ~ '^01[016789]' then
    return substr(v_digits, 1, 3) || '-' || substr(v_digits, 4, 4) || '-' || substr(v_digits, 8, 4);
  elsif length(v_digits) = 10 and v_digits ~ '^01[016789]' then
    return substr(v_digits, 1, 3) || '-' || substr(v_digits, 4, 3) || '-' || substr(v_digits, 7, 4);
  end if;
  return trim(p_raw);
end;
$$;

-- 4. Upgrade handle_new_user() to normalize Kakao Biz App phone_number into emergency_contact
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
    '멤버'
  );
  v_initials := upper(left(v_name, 2));
  v_phone := public.normalize_kr_phone(
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'emergency_contact'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'phone_number'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
      nullif(trim(new.phone), ''),
      ''
    )
  );
  v_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'thumbnail_image'), '')
  );

  insert into public.profiles (
    id, display_name, email, avatar_initials, avatar_url, emergency_contact, bio, favorite_sports
  )
  values (
    new.id, v_name, v_email, v_initials, v_avatar, v_phone, 'Back to Raw 웰니스 멤버', array['running', 'wellness']
  )
  on conflict (id) do update
    set email = case when excluded.email <> '' then excluded.email else public.profiles.email end,
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        emergency_contact = case
          when coalesce(trim(public.profiles.emergency_contact), '') = '' and excluded.emergency_contact <> ''
            then excluded.emergency_contact
          else public.profiles.emergency_contact
        end;

  return new;
end;
$$;

-- 5. Safe Public Attendees RPC (Strictly no PII: no phone, email, or user_id)
create or replace function public.get_session_public_attendees(p_session_id uuid)
returns table (
  display_name text,
  avatar_initials text,
  avatar_bg text,
  total_attended integer,
  status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(nullif(trim(r.applicant_name), ''), p.display_name, '멤버') as display_name,
    coalesce(nullif(trim(r.applicant_initials), ''), p.avatar_initials, 'BR') as avatar_initials,
    coalesce(nullif(trim(p.avatar_bg), ''), '#0E0F10') as avatar_bg,
    coalesce(p.total_attended, 0)::integer as total_attended,
    r.status
  from public.registrations r
  left join public.profiles p on p.id = r.user_id
  where r.session_id = p_session_id
    and r.status in ('confirmed', 'attended')
  order by r.created_at asc
  limit 60;
$$;

revoke all on function public.get_session_public_attendees(uuid) from public;
grant execute on function public.get_session_public_attendees(uuid) to anon, authenticated;

-- 6. Additive v2 Bank Transfer 0% Fee & Depositor Name Helper + Kakao Phone Sync RPC
create or replace function public.finalize_v2_bank_transfer(
  p_registration_id uuid,
  p_depositor_name text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := left(trim(coalesce(p_depositor_name, '')), 60);
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  update public.registrations
  set
    depositor_name = v_clean,
    fee_rate_pct = 0,
    platform_fee_krw = 0,
    payment_method = case when payment_method = 'none' then 'bank_transfer' else payment_method end,
    updated_at = now()
  where id = p_registration_id
    and user_id = v_uid
    and payment_method in ('bank_transfer', 'none');

  if not found then
    return jsonb_build_object('ok', false, 'message', '신청 내역을 찾을 수 없습니다.');
  end if;

  return jsonb_build_object('ok', true, 'depositor_name', v_clean);
end;
$$;

revoke all on function public.finalize_v2_bank_transfer(uuid, text) from public, anon;
grant execute on function public.finalize_v2_bank_transfer(uuid, text) to authenticated;

create or replace function public.sync_my_kakao_phone(p_raw_phone text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_normalized text;
begin
  if v_uid is null then
    return '';
  end if;
  v_normalized := public.normalize_kr_phone(p_raw_phone);
  if v_normalized = '' then
    return '';
  end if;
  update public.profiles
  set emergency_contact = v_normalized
  where id = v_uid
    and coalesce(trim(emergency_contact), '') = '';
  return v_normalized;
end;
$$;

revoke all on function public.sync_my_kakao_phone(text) from public, anon;
grant execute on function public.sync_my_kakao_phone(text) to authenticated;

-- 7. Session Shared Photo Album (public.session_photos + Storage bucket 'session-photos')
create table if not exists public.session_photos (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  uploader_user_id uuid not null references auth.users(id) on delete cascade,
  uploader_name text not null,
  storage_path text not null,
  public_url text not null,
  caption text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_session_photos_session_created
  on public.session_photos (session_id, created_at desc);

create index if not exists idx_session_photos_uploader
  on public.session_photos (uploader_user_id);

alter table public.session_photos enable row level security;

revoke all on public.session_photos from public;
grant select on public.session_photos to anon, authenticated;
grant insert, delete on public.session_photos to authenticated;

create policy "session_photos_select_policy"
on public.session_photos for select to anon, authenticated
using (
  exists (select 1 from public.sessions s where s.id = session_photos.session_id and s.visibility = 'public')
  or (
    (select auth.uid()) is not null and (
      public.is_session_staff(session_photos.session_id, (select auth.uid()))
      or exists (
        select 1 from public.registrations r
        where r.session_id = session_photos.session_id
          and r.user_id = (select auth.uid())
          and r.status in ('confirmed', 'attended')
      )
    )
  )
);

create policy "session_photos_insert_policy"
on public.session_photos for insert to authenticated
with check (
  uploader_user_id = (select auth.uid())
  and (
    public.is_session_staff(session_photos.session_id, (select auth.uid()))
    or exists (
      select 1 from public.registrations r
      where r.session_id = session_photos.session_id
        and r.user_id = (select auth.uid())
        and r.status in ('confirmed', 'attended')
    )
  )
);

create policy "session_photos_delete_policy"
on public.session_photos for delete to authenticated
using (
  uploader_user_id = (select auth.uid())
  or public.is_session_manager(session_photos.session_id, (select auth.uid()))
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'session-photos',
  'session-photos',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "session_photos_storage_public_read"
on storage.objects for select to anon, authenticated
using (bucket_id = 'session-photos');

create policy "session_photos_storage_authenticated_insert"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'session-photos'
  and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and (
    public.is_session_staff(((storage.foldername(name))[1])::uuid, (select auth.uid()))
    or exists (
      select 1 from public.registrations r
      where r.session_id = ((storage.foldername(name))[1])::uuid
        and r.user_id = (select auth.uid())
        and r.status in ('confirmed', 'attended')
    )
  )
);

create policy "session_photos_storage_authenticated_delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'session-photos'
  and (
    (storage.foldername(name))[2] = (select auth.uid())::text
    or (
      (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
      and public.is_session_manager(((storage.foldername(name))[1])::uuid, (select auth.uid()))
    )
  )
);
