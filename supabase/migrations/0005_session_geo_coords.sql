-- 0005_session_geo_coords.sql
-- Synced with live Supabase project xkdvnxhqxhbmfutrhtdp (migration: session_geo_coords)

alter table public.sessions
  add column if not exists lat double precision,
  add column if not exists lng double precision;

create index if not exists idx_sessions_geo on public.sessions (lat, lng)
  where lat is not null and lng is not null;

-- Seed accurate meeting-point coordinates for all 11 live sessions
update public.sessions set lat = 37.5158, lng = 127.0728 where slug = 'carbon-race-track-trial-jamsil';
update public.sessions set lat = 37.5271, lng = 126.9327 where slug = 'yeouido-twilight-8k-tempo';
update public.sessions set lat = 37.6634, lng = 127.0119 where slug = 'bukhansan-sunrise-trail-12k';
update public.sessions set lat = 37.5776, lng = 126.9665 where slug = 'inwangsan-sunset-city-hiking';
update public.sessions set lat = 37.5445, lng = 127.0560 where slug = 'hyrox-seoul-full-simulation-seongsu';
update public.sessions set lat = 37.5396, lng = 127.0017 where slug = 'sunday-runners-mobility-breathwork-hannam';
update public.sessions set lat = 37.4480, lng = 127.0558 where slug = 'cheonggyesan-morning-trail-gyeonggi';
update public.sessions set lat = 35.1532, lng = 129.1186 where slug = 'busan-gwanganli-sunrise-7k';
update public.sessions set lat = 33.4622, lng = 126.3095 where slug = 'jeju-aewol-coastal-run-recovery';
update public.sessions set lat = 37.5528, lng = 127.0005 where slug = 'flash-namsan-uphill-coffee-run';
update public.sessions set lat = 37.5444, lng = 127.0374 where slug = 'flash-hyrox-member-sunday-5k-shakeout';
