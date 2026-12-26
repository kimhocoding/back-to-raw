-- Back to Raw v2.0 Growth OS Migration (0019)
-- Adds partner_inquiries, plan_inquiries, and staff_checkin_tokens (no punch-card/pass tables)

-- 1) 브랜드 협업 문의 테이블 (/partner)
create table if not exists public.partner_inquiries (
  id uuid primary key default gen_random_uuid(),
  brand_name text not null,
  contact_info text not null,
  collab_types text[] not null default '{}',
  details text not null default '',
  created_at timestamptz not null default now()
);

alter table public.partner_inquiries enable row level security;
-- 공개 INSERT는 API Route(service_role)로 처리하므로 클라이언트 직접 조회/쓰기 차단

-- 2) 유료 패스(Plus/Pro/Premium) 사전 신청 테이블 (/pricing)
create table if not exists public.plan_inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  plan_tier text not null check (plan_tier in ('plus', 'pro', 'premium')),
  host_name text not null,
  contact_info text not null,
  memo text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_plan_inquiries_user_id
  on public.plan_inquiries(user_id);

alter table public.plan_inquiries enable row level security;

-- 3) 체크인 전용 스태프 링크 토큰 테이블 (/checkin/[token])
create table if not exists public.staff_checkin_tokens (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  token text not null unique,
  created_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_staff_checkin_tokens_session_id
  on public.staff_checkin_tokens(session_id);
create index if not exists idx_staff_checkin_tokens_token
  on public.staff_checkin_tokens(token);
create index if not exists idx_staff_checkin_tokens_created_by
  on public.staff_checkin_tokens(created_by);

alter table public.staff_checkin_tokens enable row level security;
