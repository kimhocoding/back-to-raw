-- 0002_v21_pillars_cohosts_flash.sql
-- Synced with live Supabase project xkdvnxhqxhbmfutrhtdp
-- Adds 3-pillar classification (event / class / crew), short/regular schedule tags,
-- weekly curriculum occurrences, 3-state occurrence check-ins, single-use co-host invite links,
-- and linked flash sub-events with non-recursive SECURITY DEFINER helpers.

alter table public.sessions
  add column if not exists pillar text not null default 'event'
    check (pillar in ('event', 'class', 'crew')),
  add column if not exists schedule_type text not null default 'short'
    check (schedule_type in ('short', 'regular')),
  add column if not exists parent_session_id uuid references public.sessions (id) on delete cascade,
  add column if not exists visibility text not null default 'public'
    check (visibility in ('public', 'members_only')),
  add column if not exists approval_required boolean not null default false,
  add column if not exists is_sponsored boolean not null default false,
  add column if not exists recurrence_label text not null default '',
  add column if not exists next_occurrence_at timestamptz;

create index if not exists idx_sessions_pillar_schedule on public.sessions (pillar, schedule_type, starts_at);
create index if not exists idx_sessions_parent_id on public.sessions (parent_session_id);

create table if not exists public.session_occurrences (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  week_number integer not null check (week_number > 0),
  title text not null,
  starts_at timestamptz not null,
  location_note text not null default '',
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_session_occurrences_session_week
  on public.session_occurrences (session_id, week_number);

create table if not exists public.occurrence_checkins (
  id uuid primary key default gen_random_uuid(),
  occurrence_id uuid not null references public.session_occurrences (id) on delete cascade,
  session_id uuid not null references public.sessions (id) on delete cascade,
  registration_id uuid not null references public.registrations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('present', 'absent', 'noshow')),
  checked_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_occurrence_checkins_unique
  on public.occurrence_checkins (occurrence_id, registration_id);
create index if not exists idx_occurrence_checkins_session_id on public.occurrence_checkins (session_id);
create index if not exists idx_occurrence_checkins_registration_id on public.occurrence_checkins (registration_id);
create index if not exists idx_occurrence_checkins_user_id on public.occurrence_checkins (user_id);
create index if not exists idx_occurrence_checkins_checked_by on public.occurrence_checkins (checked_by);

create table if not exists public.session_cohosts (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete cascade,
  display_name text not null default '',
  invited_label text not null default '',
  role text not null check (role in ('manager', 'staff')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  invite_token uuid not null unique default gen_random_uuid(),
  invited_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_session_cohosts_session_id on public.session_cohosts (session_id);
create index if not exists idx_session_cohosts_user_id on public.session_cohosts (user_id);
create index if not exists idx_session_cohosts_invited_by on public.session_cohosts (invited_by);
create unique index if not exists idx_session_cohosts_accepted_unique
  on public.session_cohosts (session_id, user_id)
  where user_id is not null and status = 'accepted';

create or replace function public.is_session_owner(p_session_id uuid, p_uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.sessions s
    join public.hosts h on h.id = s.host_id
    where s.id = p_session_id and h.owner_id = p_uid
  );
$$;

create or replace function public.is_session_manager(p_session_id uuid, p_uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_session_owner(p_session_id, p_uid)
    or exists (
      select 1 from public.session_cohosts c
      where c.session_id = p_session_id and c.user_id = p_uid
        and c.status = 'accepted' and c.role = 'manager'
    );
$$;

create or replace function public.is_session_staff(p_session_id uuid, p_uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_session_owner(p_session_id, p_uid)
    or exists (
      select 1 from public.session_cohosts c
      where c.session_id = p_session_id and c.user_id = p_uid
        and c.status = 'accepted' and c.role in ('manager', 'staff')
    );
$$;

revoke all on function public.is_session_owner(uuid, uuid) from public, anon, authenticated;
revoke all on function public.is_session_manager(uuid, uuid) from public, anon, authenticated;
revoke all on function public.is_session_staff(uuid, uuid) from public, anon, authenticated;

alter table public.session_occurrences enable row level security;
alter table public.occurrence_checkins enable row level security;
alter table public.session_cohosts enable row level security;

create policy "occurrences_select_public" on public.session_occurrences for select to anon, authenticated using (true);
create policy "occurrences_insert_manager" on public.session_occurrences for insert to authenticated with check (public.is_session_manager(session_id, (select auth.uid())));
create policy "occurrences_update_manager" on public.session_occurrences for update to authenticated using (public.is_session_manager(session_id, (select auth.uid()))) with check (public.is_session_manager(session_id, (select auth.uid())));

create policy "occurrence_checkins_select_own_or_staff" on public.occurrence_checkins for select to authenticated using ((select auth.uid()) = user_id or public.is_session_staff(session_id, (select auth.uid())));
create policy "occurrence_checkins_insert_staff" on public.occurrence_checkins for insert to authenticated with check (public.is_session_staff(session_id, (select auth.uid())));
create policy "occurrence_checkins_update_staff" on public.occurrence_checkins for update to authenticated using (public.is_session_staff(session_id, (select auth.uid()))) with check (public.is_session_staff(session_id, (select auth.uid())));
create policy "occurrence_checkins_delete_staff" on public.occurrence_checkins for delete to authenticated using (public.is_session_staff(session_id, (select auth.uid())));

create policy "cohosts_select_self_or_staff" on public.session_cohosts for select to authenticated using ((select auth.uid()) = user_id or public.is_session_staff(session_id, (select auth.uid())));
create policy "sessions_update_cohost_manager" on public.sessions for update to authenticated using (public.is_session_manager(id, (select auth.uid()))) with check (public.is_session_manager(id, (select auth.uid())));
create policy "registrations_select_cohost_staff" on public.registrations for select to authenticated using (public.is_session_staff(session_id, (select auth.uid())));
create policy "session_private_select_cohost_staff" on public.session_private_info for select to authenticated using (public.is_session_staff(session_id, (select auth.uid())));
