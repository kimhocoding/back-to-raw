-- 0006_fee_payer_and_seoul_focus.sql
-- Synced with live Supabase project xkdvnxhqxhbmfutrhtdp (migration: fee_payer_and_seoul_focus)

-- 1) Add fee_payer ('guest' | 'host') to public.sessions
alter table public.sessions
  add column if not exists fee_payer text not null default 'guest'
    check (fee_payer in ('guest', 'host'));

-- Set one live paid session to host-absorbed fee so both guest & host cases can be experienced live
update public.sessions
set fee_payer = 'host'
where slug = 'sunday-runners-mobility-breathwork-hannam';

-- 2) Refocus outlier Busan/Jeju demo seeds into Seoul core hubs for dense map-first discovery
update public.sessions
set
  title = '반포 한강 선라이즈 7K 템포 러닝 크루',
  subtitle = '잠수교·세빛섬을 가로지르는 상쾌한 새벽 한강 런 · 출석 시 보증금 100% 환급',
  description = '주말 아침 가장 고요한 반포 한강공원 달빛광장에서 출발해 잠수교와 동작대교 방면 7K를 달리는 모닝 러닝 크루 세션입니다. 페이스별 3개 그룹으로 운영되어 혼자 오셔도 리듬감 있게 완주할 수 있습니다.',
  region = '서울·서초',
  location_name = '반포 한강공원 달빛광장',
  lat = 37.5105,
  lng = 126.9958
where slug = 'busan-gwanganli-sunrise-7k';

update public.sessions
set
  title = '서울숲·뚝섬 선셋 리커버리 요가 & 브레스워크',
  subtitle = '노을 지는 서울숲 잔디밭에서 굳은 하체와 호흡을 리셋하는 75분 야외 리커버리',
  description = '주간 내내 쌓인 피로와 러닝·트레이닝 후 긴장된 고관절·햄스트링을 부드럽게 풀어내는 아웃도어 모빌리티 & 호흡 세션입니다. 입문자도 부담 없이 참여할 수 있도록 매트와 호흡 가이드를 함께 진행합니다.',
  region = '서울·성수',
  location_name = '서울숲 가족마당 잔디광장',
  lat = 37.5443,
  lng = 127.0374
where slug = 'jeju-aewol-coastal-run-recovery';

-- Sync private exact meeting notes for the two relocated Seoul sessions
update public.session_private_info
set exact_meeting_note = '고속터미널역 8-1번 출구 도보 10분, 반포 달빛광장 분수대 앞 RAW 깃발 집결',
    updated_at = now()
where session_id in (select id from public.sessions where slug = 'busan-gwanganli-sunrise-7k');

update public.session_private_info
set exact_meeting_note = '서울숲역 3번 출구 도보 5분, 서울숲 가족마당 중앙 느티나무 앞 15분 전 집결',
    updated_at = now()
where session_id in (select id from public.sessions where slug = 'jeju-aewol-coastal-run-recovery');
