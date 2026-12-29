-- Back to Raw v2.5 Migration (0020)
-- 1) Plan-based Alimtalk quotas on hosts & sessions (Free: 50/mo, Plus: 300/session, Pro: 800/mo)
-- 2) Extend get_cohost_invite_preview RPC with starts_at, location_name, region, sport_category

alter table public.hosts
  add column if not exists plan_tier text not null default 'free'
    check (plan_tier in ('free', 'plus', 'pro'));

alter table public.sessions
  add column if not exists plan_tier text not null default 'free'
    check (plan_tier in ('free', 'plus', 'pro'));

-- Fast quota lookup index on notification_logs
create index if not exists idx_notification_logs_session_channel_status_created
  on public.notification_logs (session_id, channel, status, created_at desc);

-- Extend get_cohost_invite_preview with session schedule & location metadata (backward compatible)
create or replace function public.get_cohost_invite_preview(p_token uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_invite public.session_cohosts%rowtype;
  v_session public.sessions%rowtype;
  v_host public.hosts%rowtype;
begin
  select * into v_invite from public.session_cohosts where invite_token = p_token;
  if not found then
    return jsonb_build_object('ok', false, 'message', '유효하지 않거나 만료된 초대 링크입니다.');
  end if;

  select * into v_session from public.sessions where id = v_invite.session_id;
  select * into v_host from public.hosts where id = v_session.host_id;

  return jsonb_build_object(
    'ok', true,
    'status', v_invite.status,
    'role', v_invite.role,
    'invited_label', coalesce(v_invite.invited_label, ''),
    'session_id', v_session.id,
    'session_title', coalesce(v_session.title, ''),
    'session_pillar', coalesce(v_session.pillar, 'event'),
    'session_schedule_type', coalesce(v_session.schedule_type, 'short'),
    'starts_at', v_session.starts_at,
    'location_name', coalesce(v_session.location_name, ''),
    'region', coalesce(v_session.region, ''),
    'sport_category', coalesce(v_session.sport_category, 'running'),
    'host_name', coalesce(v_host.name, '')
  );
end;
$function$;
