-- ============================================================================
-- Back to Raw v2.2 — Migration 0018: 5 Wellness Pillars Category Expansion
-- 100% Additive & Backward-Compatible with existing sessions
-- ============================================================================

alter table public.sessions
  drop constraint if exists sessions_sport_category_check;

alter table public.sessions
  add constraint sessions_sport_category_check
  check (
    sport_category in (
      -- 01 MOVE (움직이고 활동하기)
      'running',
      'trail',
      'hiking',
      'fitness',
      'hyrox',
      'yoga',
      'pilates',
      'cycling',
      'climbing',
      'water',
      -- 02 RECOVER (쉬고 회복하기)
      'recovery',
      'mobility',
      'sauna',
      'therapy',
      'wellness',
      -- 03 MIND (마음 돌보기)
      'mindfulness',
      'breathwork',
      'soundbath',
      'journaling',
      'tea',
      -- 04 GROW (배우고 성장하기)
      'workshop',
      'coaching',
      'reading',
      'nutrition',
      'routine',
      -- 05 EXPLORE (새로운 경험하기)
      'earthing',
      'retreat',
      'social',
      'outdoor',
      'ritual'
    )
  );
