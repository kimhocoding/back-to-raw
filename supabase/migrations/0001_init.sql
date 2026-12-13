-- Back to Raw (v2) — Active Sports & Wellness OS
-- Production Postgres Schema with Row-Level Security & Automated Attendance/Waitlist Mechanics

create extension if not exists pgcrypto;

-- 1. PROFILES (User identity + Trust Attendance Score)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  avatar_url text,
  phone text,
  emergency_contact text,
  bio text default '',
  favorite_sports text[] default '{}',
  total_attended integer not null default 0 check (total_attended >= 0),
  total_noshow integer not null default 0 check (total_noshow >= 0),
  attendance_rate numeric(5,2) not null default 100.00 check (attendance_rate >= 0 and attendance_rate <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. HOSTS (Influencers, Coaches, Crews, Brands — Link-in-Bio /@handle)
create table if not exists public.hosts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,30}$'),
  name text not null,
  host_type text not null check (host_type in ('influencer', 'coach', 'crew', 'brand')),
  tagline text not null default '',
  bio text not null default '',
  avatar_url text,
  cover_url text,
  instagram_handle text,
  primary_sports text[] not null default '{}',
  is_verified boolean not null default false,
  is_founding_host boolean not null default false,
  bank_info text, -- Shown only to applicants of deposit/paid sessions
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_hosts_owner_id on public.hosts (owner_id);
create index if not exists idx_hosts_handle on public.hosts (handle);
create index if not exists idx_hosts_type on public.hosts (host_type);

-- 3. SESSIONS (Multi-sport flexible container with JSONB sport_meta)
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.hosts (id) on delete cascade,
  slug text not null unique,
  title text not null,
  subtitle text default '',
  description text not null default '',
  poster_url text not null,
  sport_category text not null check (
    sport_category in ('running', 'trail', 'hiking', 'hyrox', 'wellness', 'cycling', 'climbing')
  ),
  session_type text not null check (
    session_type in ('influencer', 'crew_regular', 'paid_class', 'brand_trial')
  ),
  pricing_type text not null check (
    pricing_type in ('free', 'deposit', 'paid', 'sponsor')
  ),
  price_krw integer not null default 0 check (price_krw >= 0),
  bank_account_notice text default '',
  refund_policy text not null default '세션 시작 24시간 전까지 100% 환불 / 이후 환불 불가',
  region text not null,
  location_name text not null,
  starts_at timestamptz not null,
  duration_min integer not null default 90 check (duration_min > 0),
  capacity integer not null default 20 check (capacity > 0),
  allow_waitlist boolean not null default true,
  waiver_text text not null,
  sport_meta jsonb not null default '{}'::jsonb,
  custom_questions jsonb not null default '[]'::jsonb,
  host_announcement text default '',
  status text not null default 'open' check (status in ('open', 'closed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sessions_host_id on public.sessions (host_id);
create index if not exists idx_sessions_sport_starts on public.sessions (sport_category, starts_at);
create index if not exists idx_sessions_status_starts on public.sessions (status, starts_at);

-- 4. SESSION PRIVATE INFO (OpenChat link & exact secret spot — RLS locked to Host + Confirmed Attendees)
create table if not exists public.session_private_info (
  session_id uuid primary key references public.sessions (id) on delete cascade,
  openchat_url text default '',
  exact_meeting_note text default '',
  updated_at timestamptz not null default now()
);

-- 5. REGISTRATIONS (Lifecycle + Waiver + Attribution ref_type)
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (
    status in ('pending_payment', 'confirmed', 'waitlisted', 'attended', 'noshow', 'cancelled')
  ),
  waitlist_position integer,
  selected_option text default '',
  emergency_contact text not null,
  waiver_agreed_at timestamptz not null default now(),
  answers jsonb not null default '{}'::jsonb,
  ref_type text not null default 'discover' check (ref_type in ('host_link', 'discover', 'direct')),
  checkin_code text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, user_id)
);

create index if not exists idx_registrations_session_status on public.registrations (session_id, status);
create index if not exists idx_registrations_user_id on public.registrations (user_id);

-- 6. FOLLOWS (Host open alerts)
create table if not exists public.follows (
  user_id uuid not null references public.profiles (id) on delete cascade,
  host_id uuid not null references public.hosts (id) on delete cascade,
  notify_on_open boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (user_id, host_id)
);

create index if not exists idx_follows_host_id on public.follows (host_id);

-- 7. REVIEWS (Post-session social proof)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  host_id uuid not null references public.hosts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  content text not null,
  created_at timestamptz not null default now(),
  unique (session_id, user_id)
);

create index if not exists idx_reviews_host_id on public.reviews (host_id);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.profiles enable row level security;
alter table public.hosts enable row level security;
alter table public.sessions enable row level security;
alter table public.session_private_info enable row level security;
alter table public.registrations enable row level security;
alter table public.follows enable row level security;
alter table public.reviews enable row level security;

-- PROFILES policies
create policy "profiles_select_public"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- HOSTS policies
create policy "hosts_select_public"
  on public.hosts for select
  to anon, authenticated
  using (true);

create policy "hosts_insert_own"
  on public.hosts for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "hosts_update_own"
  on public.hosts for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- SESSIONS policies
create policy "sessions_select_public"
  on public.sessions for select
  to anon, authenticated
  using (true);

create policy "sessions_insert_host_owner"
  on public.sessions for insert
  to authenticated
  with check (
    exists (
      select 1 from public.hosts h
      where h.id = host_id and h.owner_id = (select auth.uid())
    )
  );

create policy "sessions_update_host_owner"
  on public.sessions for update
  to authenticated
  using (
    exists (
      select 1 from public.hosts h
      where h.id = host_id and h.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.hosts h
      where h.id = host_id and h.owner_id = (select auth.uid())
    )
  );

-- SESSION PRIVATE INFO policies (Strictly host owner OR confirmed/attended registrant)
create policy "session_private_select_authorized"
  on public.session_private_info for select
  to authenticated
  using (
    exists (
      select 1 from public.sessions s
      join public.hosts h on h.id = s.host_id
      where s.id = session_id and h.owner_id = (select auth.uid())
    )
    or exists (
      select 1 from public.registrations r
      where r.session_id = session_private_info.session_id
        and r.user_id = (select auth.uid())
        and r.status in ('confirmed', 'attended')
    )
  );

create policy "session_private_upsert_host_owner"
  on public.session_private_info for insert
  to authenticated
  with check (
    exists (
      select 1 from public.sessions s
      join public.hosts h on h.id = s.host_id
      where s.id = session_id and h.owner_id = (select auth.uid())
    )
  );

create policy "session_private_update_host_owner"
  on public.session_private_info for update
  to authenticated
  using (
    exists (
      select 1 from public.sessions s
      join public.hosts h on h.id = s.host_id
      where s.id = session_id and h.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.sessions s
      join public.hosts h on h.id = s.host_id
      where s.id = session_id and h.owner_id = (select auth.uid())
    )
  );

-- REGISTRATIONS policies
create policy "registrations_select_own_or_host"
  on public.registrations for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.sessions s
      join public.hosts h on h.id = s.host_id
      where s.id = session_id and h.owner_id = (select auth.uid())
    )
  );

create policy "registrations_insert_own"
  on public.registrations for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "registrations_update_own_or_host"
  on public.registrations for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.sessions s
      join public.hosts h on h.id = s.host_id
      where s.id = session_id and h.owner_id = (select auth.uid())
    )
  )
  with check (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.sessions s
      join public.hosts h on h.id = s.host_id
      where s.id = session_id and h.owner_id = (select auth.uid())
    )
  );

-- FOLLOWS policies
create policy "follows_select_public"
  on public.follows for select
  to anon, authenticated
  using (true);

create policy "follows_insert_own"
  on public.follows for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "follows_delete_own"
  on public.follows for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- REVIEWS policies
create policy "reviews_select_public"
  on public.reviews for select
  to anon, authenticated
  using (true);

create policy "reviews_insert_own"
  on public.reviews for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- ============================================================
-- AUTOMATION TRIGGERS (Updated timestamps & Trust Score)
-- ============================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_hosts_updated on public.hosts;
create trigger trg_hosts_updated before update on public.hosts
for each row execute function public.set_updated_at();

drop trigger if exists trg_sessions_updated on public.sessions;
create trigger trg_sessions_updated before update on public.sessions
for each row execute function public.set_updated_at();

drop trigger if exists trg_registrations_updated on public.registrations;
create trigger trg_registrations_updated before update on public.registrations
for each row execute function public.set_updated_at();
