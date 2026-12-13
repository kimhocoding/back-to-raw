# Back to Raw (v2) — 액티브 스포츠 & 웰니스 올인원 OS

> **브랜드**: `Back to Raw` (`Move Time Outside`)  
> **철학**: *"인간은 가장 원초적인 모습으로 돌아갈 때, 가장 높은 수준의 에너지를 유지하게 된다."*  
> **스택**: Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase Postgres/RLS

## 핵심 모듈

1. **Discover Feed (`/`)**: 실내·실외 액티브 스포츠 & 웰니스 통합 탐색 피드 (러닝·트레일·하이킹·HYROX·요가/리커버리·사이클·클라이밍 + 유형/검색 필터)
2. **Session Detail & 5초 신청 (`/s/[slug]`)**: 종목별 동적 스펙, 안전 면책 동의서(Waiver), 1단계 직결 송금 안내, 확정자 전용 오픈채팅 자동 해제, 디지털 체크인 패스, 유입 출처(`?ref=host` vs `discover`) 자동 추적
3. **Host Link-in-Bio 홈 (`/@[handle]` → `/host/[handle]`)**: 인스타 프로필용 전용 홈, 신뢰 지표(누적 세션·평균 출석률·팔로워), 오픈 알림 팔로우, 동적 OG 썸네일(`/api/og`), 리얼 후기
4. **Host Studio OS (`/studio`, `/studio/new`, `/studio/sessions/[id]`, `/studio/profile`)**:
   - 30초 세션 개설 스튜디오 (종목별 동적 폼 + 실시간 카드 프리뷰)
   - 원클릭 참여자 관리 콘솔 (입금 1클릭 확정, 현장 출석 체크, 노쇼 기록, 대기자 자동 승격, 카톡용 확정자 명단 복사, 전체 공지)
   - 정기 세션 +7일 1클릭 복제
5. **My Raw Activity Hub (`/my`)**: 출석 신뢰도 배지, 체크인 패스, 신청 취소(대기자 자동 승격 연동), 팔로우 알림 관리

## 로컬 실행

```bash
npm install
npm run dev
# http://localhost:3000
```

## Supabase 실연동

1. `.env.example`을 `.env.local`로 복사해 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` 입력
2. `supabase/migrations/0001_init.sql` 적용 (전체 테이블 + RLS + 트리거 포함)
