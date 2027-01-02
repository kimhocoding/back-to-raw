-- 0026_host_ux_upgrade.sql
-- Additive-only host UX upgrade migration (PG review & existing data safe)

-- 1. public.hosts columns
alter table public.hosts
  add column if not exists avatar_url text;

alter table public.hosts
  add column if not exists default_payout_account text;

alter table public.hosts
  add column if not exists default_openchat_url text;

alter table public.hosts
  add column if not exists default_cohosts jsonb not null default '[]'::jsonb;

-- 2. public.sessions columns
alter table public.sessions
  add column if not exists short_code text;

alter table public.sessions
  add column if not exists pre_question_options jsonb not null default '[]'::jsonb;

alter table public.sessions
  add column if not exists auto_alimtalk_settings jsonb not null default '{"apply":true,"confirm":true,"status":true,"reminder":true}'::jsonb;

create unique index if not exists idx_sessions_short_code_unique
  on public.sessions (short_code)
  where short_code is not null;

-- 3. Storage policies on existing public `session-photos` bucket for host avatars (`avatars/{user_id}/...`)
do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'session_photos_avatars_authenticated_insert'
  ) then
    create policy session_photos_avatars_authenticated_insert
      on storage.objects
      for insert
      to authenticated
      with check (
        bucket_id = 'session-photos'
        and (storage.foldername(name))[1] = 'avatars'
        and (storage.foldername(name))[2] = (select auth.uid())::text
      );
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'session_photos_avatars_authenticated_update'
  ) then
    create policy session_photos_avatars_authenticated_update
      on storage.objects
      for update
      to authenticated
      using (
        bucket_id = 'session-photos'
        and (storage.foldername(name))[1] = 'avatars'
        and (storage.foldername(name))[2] = (select auth.uid())::text
      )
      with check (
        bucket_id = 'session-photos'
        and (storage.foldername(name))[1] = 'avatars'
        and (storage.foldername(name))[2] = (select auth.uid())::text
      );
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'session_photos_avatars_authenticated_delete'
  ) then
    create policy session_photos_avatars_authenticated_delete
      on storage.objects
      for delete
      to authenticated
      using (
        bucket_id = 'session-photos'
        and (storage.foldername(name))[1] = 'avatars'
        and (storage.foldername(name))[2] = (select auth.uid())::text
      );
  end if;
end $$;
