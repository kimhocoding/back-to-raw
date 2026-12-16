"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  LayoutList,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  SlidersHorizontal,
  ChevronDown,
  Repeat,
  Clock,
  LocateFixed,
  Loader2,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { SessionCard } from "@/components/SessionCard";
import { TimelineSessionRow } from "@/components/TimelineSessionRow";
import { SessionMapExplorer } from "@/components/SessionMapExplorer";
import {
  PILLAR_CONFIG,
  PricingType,
  REGION_GROUPS,
  ScheduleType,
  SessionItem,
  SessionPillar,
  SportCategory,
  TimeSlotFilter,
  matchesRegionGroup,
} from "@/lib/types";
import { matchesTimeSlot } from "@/lib/format";

const PILLAR_TABS: Array<{ id: "all" | SessionPillar; label: string }> = [
  { id: "all", label: "전체" },
  { id: "event", label: "이벤트" },
  { id: "class", label: "클래스" },
  { id: "crew", label: "크루" },
];

const SCHEDULE_FILTERS: Array<{ id: "all" | ScheduleType; label: string }> = [
  { id: "all", label: "전체" },
  { id: "short", label: "단기" },
  { id: "regular", label: "정기 코스" },
];

const TIME_FILTERS: Array<{ id: TimeSlotFilter; label: string }> = [
  { id: "all", label: "전체" },
  { id: "morning", label: "새벽·오전" },
  { id: "afternoon", label: "오후" },
  { id: "weekday_evening", label: "평일 저녁" },
  { id: "weekend", label: "주말" },
];

const PRICE_FILTERS: Array<{ id: "all" | PricingType; label: string }> = [
  { id: "all", label: "전체" },
  { id: "free", label: "무료" },
  { id: "deposit", label: "보증금" },
  { id: "paid", label: "유료" },
  { id: "sponsor", label: "브랜드 시착" },
];

const SPORT_FILTERS: Array<{ id: "all" | SportCategory; label: string }> = [
  { id: "all", label: "전체 종목" },
  { id: "running", label: "러닝" },
  { id: "trail", label: "트레일" },
  { id: "hiking", label: "하이킹" },
  { id: "hyrox", label: "HYROX·피트니스" },
  { id: "wellness", label: "요가·리커버리" },
  { id: "cycling", label: "사이클" },
  { id: "climbing", label: "클라이밍" },
];

type SortMode = "soonest" | "urgent" | "popular";

const DAYS_KO = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

function effectiveDate(s: SessionItem): string {
  return s.nextOccurrenceAt || s.startsAt;
}

function groupByDate(list: SessionItem[]) {
  const map = new Map<
    string,
    { key: string; datePrimary: string; daySecondary: string; items: SessionItem[] }
  >();
  for (const s of list) {
    const d = new Date(effectiveDate(s));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        datePrimary: `${d.getMonth() + 1}월 ${d.getDate()}일`,
        daySecondary: DAYS_KO[d.getDay()],
        items: [],
      });
    }
    map.get(key)!.items.push(s);
  }
  return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
}

function mapCoordsToRegionGroup(lat: number, lng: number): { id: string; label: string } {
  if (lat < 34.1) return { id: "jeju-gangwon", label: "강원·제주" };
  if (lng > 128.0 && lat < 36.6) return { id: "busan", label: "부산·영남" };
  if (lng > 127.6 && lat >= 36.6) return { id: "jeju-gangwon", label: "강원·제주" };
  if (lat >= 37.54 && lat <= 37.7 && lng >= 126.8 && lng <= 127.18) {
    return { id: "seoul-seongsu", label: "성수·한남·강북" };
  }
  if (lat >= 37.45 && lat < 37.54 && lng >= 126.8 && lng <= 127.18) {
    return { id: "seoul-gangnam", label: "잠실·여의도·한강" };
  }
  return { id: "gyeonggi", label: "경기·인천" };
}

interface AllSessionsInnerProps {
  initialPillar: "all" | SessionPillar;
  initialSchedule: "all" | ScheduleType;
  initialRegion: string;
  initialSport: "all" | SportCategory;
}

function AllSessionsInner({
  initialPillar,
  initialSchedule,
  initialRegion,
  initialSport,
}: AllSessionsInnerProps) {
  const { sessions, getHostById, getSessionCounts, showToast } = useApp();

  const [pillarFilter, setPillarFilter] = useState<"all" | SessionPillar>(initialPillar);
  const [scheduleFilter, setScheduleFilter] = useState<"all" | ScheduleType>(initialSchedule);
  const [regionFilter, setRegionFilter] = useState<string>(initialRegion);
  const [sportFilter, setSportFilter] = useState<"all" | SportCategory>(initialSport);
  const [timeFilter, setTimeFilter] = useState<TimeSlotFilter>("all");
  const [priceFilter, setPriceFilter] = useState<"all" | PricingType>("all");
  const [showDetailFilters, setShowDetailFilters] = useState(false);
  const [locating, setLocating] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("soonest");
  const [viewMode, setViewMode] = useState<"timeline" | "grid" | "map">("timeline");
  const [query, setQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(12);

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      showToast("이 브라우저는 위치 탐색을 지원하지 않습니다. 지역을 직접 선택해 주세요.", "dark");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const matched = mapCoordsToRegionGroup(pos.coords.latitude, pos.coords.longitude);
        setRegionFilter(matched.id);
        setVisibleLimit(12);
        setLocating(false);
        showToast(`내 위치 기준 가까운 권역(${matched.label})으로 설정했습니다.`, "volt");
      },
      () => {
        setLocating(false);
        showToast("위치 권한이 허용되지 않았습니다. 지역 메뉴에서 직접 선택해 주세요.", "dark");
      },
      { timeout: 6000 }
    );
  };

  const publicSessions = useMemo(
    () =>
      sessions.filter(
        (s) => s.status === "open" && s.visibility !== "members_only"
      ),
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = publicSessions
      .filter((s) => (pillarFilter === "all" ? true : s.pillar === pillarFilter))
      .filter((s) => (scheduleFilter === "all" ? true : s.scheduleType === scheduleFilter))
      .filter((s) => matchesRegionGroup(s.region, s.locationName, regionFilter))
      .filter((s) => (sportFilter === "all" ? true : s.sportCategory === sportFilter))
      .filter((s) => matchesTimeSlot(effectiveDate(s), timeFilter))
      .filter((s) => {
        if (priceFilter === "all") return true;
        if (priceFilter === "sponsor") return s.isSponsored || s.pricingType === "sponsor";
        return s.pricingType === priceFilter;
      })
      .filter((s) => {
        if (!q) return true;
        const host = getHostById(s.hostId);
        return (
          s.title.toLowerCase().includes(q) ||
          s.subtitle.toLowerCase().includes(q) ||
          s.region.toLowerCase().includes(q) ||
          s.locationName.toLowerCase().includes(q) ||
          (host?.name.toLowerCase().includes(q) ?? false)
        );
      });

    return [...list].sort((a, b) => {
      if (sortMode === "urgent") {
        return getSessionCounts(a.id).spotsLeft - getSessionCounts(b.id).spotsLeft;
      }
      if (sortMode === "popular") {
        const ac = getSessionCounts(a.id);
        const bc = getSessionCounts(b.id);
        return bc.confirmed + bc.pending - (ac.confirmed + ac.pending);
      }
      return effectiveDate(a).localeCompare(effectiveDate(b));
    });
  }, [
    publicSessions,
    pillarFilter,
    scheduleFilter,
    regionFilter,
    sportFilter,
    timeFilter,
    priceFilter,
    query,
    sortMode,
    getHostById,
    getSessionCounts,
  ]);

  const visibleSessions = filteredSessions.slice(0, visibleLimit);
  const hasMore = filteredSessions.length > visibleLimit;
  const dateGroups = useMemo(() => groupByDate(visibleSessions), [visibleSessions]);

  const activePillarCfg = pillarFilter !== "all" ? PILLAR_CONFIG[pillarFilter] : null;
  const detailFilterCount =
    (scheduleFilter !== "all" ? 1 : 0) +
    (timeFilter !== "all" ? 1 : 0) +
    (priceFilter !== "all" ? 1 : 0);

  // Active removable chips for instant clarity
  const activeChips: Array<{ id: string; label: string; clear: () => void }> = [];
  if (regionFilter !== "all") {
    const r = REGION_GROUPS.find((x) => x.id === regionFilter);
    activeChips.push({
      id: "region",
      label: r?.label ?? regionFilter,
      clear: () => setRegionFilter("all"),
    });
  }
  if (sportFilter !== "all") {
    const sp = SPORT_FILTERS.find((x) => x.id === sportFilter);
    activeChips.push({
      id: "sport",
      label: sp?.label ?? sportFilter,
      clear: () => setSportFilter("all"),
    });
  }
  if (scheduleFilter !== "all") {
    const sc = SCHEDULE_FILTERS.find((x) => x.id === scheduleFilter);
    activeChips.push({
      id: "schedule",
      label: sc?.label ?? scheduleFilter,
      clear: () => setScheduleFilter("all"),
    });
  }
  if (timeFilter !== "all") {
    const tf = TIME_FILTERS.find((x) => x.id === timeFilter);
    activeChips.push({
      id: "time",
      label: tf?.label ?? timeFilter,
      clear: () => setTimeFilter("all"),
    });
  }
  if (priceFilter !== "all") {
    const pf = PRICE_FILTERS.find((x) => x.id === priceFilter);
    activeChips.push({
      id: "price",
      label: pf?.label ?? priceFilter,
      clear: () => setPriceFilter("all"),
    });
  }

  const resetAllFilters = () => {
    setPillarFilter("all");
    setScheduleFilter("all");
    setRegionFilter("all");
    setSportFilter("all");
    setTimeFilter("all");
    setPriceFilter("all");
    setQuery("");
    setVisibleLimit(12);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 space-y-5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#111315]">
            {activePillarCfg ? activePillarCfg.fullLabel : "세션 탐색"}
            <span className="ml-2 font-grotesk text-[16px] font-semibold text-[#8B9098]">
              {filteredSessions.length}
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111315] outline-none"
            aria-label="정렬 기준"
          >
            <option value="soonest">빠른 일정순</option>
            <option value="urgent">마감 임박순</option>
            <option value="popular">참여 인기순</option>
          </select>

          <div className="inline-flex rounded-full bg-black/[0.06] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("timeline")}
              aria-label="일정 보기"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold transition ${
                viewMode === "timeline"
                  ? "bg-white text-[#111315] shadow-sm"
                  : "text-[#5C6066] hover:text-[#111315]"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">일정</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="카드 보기"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold transition ${
                viewMode === "grid"
                  ? "bg-white text-[#111315] shadow-sm"
                  : "text-[#5C6066] hover:text-[#111315]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">카드</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              aria-label="지도 보기"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold transition ${
                viewMode === "map"
                  ? "bg-[#111315] text-[#C8FF00] shadow-sm"
                  : "text-[#5C6066] hover:text-[#111315]"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>지도</span>
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* SINGLE-LINE AIRBNB/LUMA CONTROL TOOLBAR (Zero Pill Bomb)     */}
      {/* ============================================================ */}
      <div className="space-y-2.5 border-b border-black/[0.07] pb-4">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          {/* Pillar Segment */}
          <div className="inline-grid grid-cols-4 gap-1 rounded-full bg-black/[0.05] p-1 w-full lg:w-auto shrink-0">
            {PILLAR_TABS.map((tab) => {
              const active = pillarFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setPillarFilter(tab.id);
                    setVisibleLimit(12);
                  }}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
                    active
                      ? "bg-white text-[#131517] shadow-sm"
                      : "text-[#696D73] hover:text-[#131517]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search + Region Select (with Locate Me) + Sport Select + Filter Toggle */}
          <div className="flex flex-wrap items-center gap-1.5 lg:flex-nowrap lg:flex-1 lg:justify-end">
            <div className="relative flex-1 min-w-[140px] lg:max-w-[210px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#959AA1]" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleLimit(12);
                }}
                placeholder="검색..."
                className="w-full rounded-full border border-black/[0.09] bg-white py-1.5 pl-8.5 pr-3 text-[12px] text-[#131517] outline-none placeholder:text-[#959AA1] transition focus:border-black/25"
              />
            </div>

            {/* Region Dropdown + Locate Me trigger */}
            <div className="inline-flex items-center rounded-full border border-black/[0.09] bg-white pl-2.5 pr-2 py-1 text-[12px]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#959AA1]" />
              <select
                value={regionFilter}
                onChange={(e) => {
                  if (e.target.value === "__locate__") {
                    handleLocateMe();
                    return;
                  }
                  setRegionFilter(e.target.value);
                  setVisibleLimit(12);
                }}
                aria-label="지역 선택"
                className="bg-transparent pl-1 pr-1 py-0.5 text-[12px] font-medium text-[#131517] outline-none"
              >
                <option value="__locate__">📍 내 주변 자동 선택</option>
                {REGION_GROUPS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id === "all" ? "전체 지역" : r.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating}
                title="내 주변 권역 자동 선택"
                aria-label="내 주변"
                className="ml-0.5 rounded-full p-0.5 text-[#696D73] hover:bg-black/[0.05] hover:text-[#131517] disabled:opacity-50"
              >
                {locating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {/* Sport Dropdown */}
            <select
              value={sportFilter}
              onChange={(e) => {
                setSportFilter(e.target.value as "all" | SportCategory);
                setVisibleLimit(12);
              }}
              aria-label="종목 선택"
              className="rounded-full border border-black/[0.09] bg-white px-3 py-1.5 text-[12px] font-medium text-[#131517] outline-none"
            >
              {SPORT_FILTERS.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.label}
                </option>
              ))}
            </select>

            {/* Detail Filter Toggle Button */}
            <button
              type="button"
              onClick={() => setShowDetailFilters((v) => !v)}
              aria-expanded={showDetailFilters}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition ${
                showDetailFilters || detailFilterCount > 0
                  ? "border-[#131517] bg-[#131517] text-white"
                  : "border-black/[0.09] bg-white text-[#474B52] hover:border-black/25 hover:text-[#131517]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              필터
              {detailFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-white/20 px-1 text-[10px] font-semibold">
                  {detailFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Detail Filter Drawer (Time / Price / Period) */}
        {showDetailFilters && (
          <div className="rounded-2xl border border-black/[0.07] bg-white p-4 space-y-3 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.08)]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-[#959AA1]">
                <Clock className="h-3 w-3" /> 시간대
              </span>
              {TIME_FILTERS.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => {
                    setTimeFilter(tf.id);
                    setVisibleLimit(12);
                  }}
                  className={`rounded-full px-3 py-1 text-[12px] font-medium transition ${
                    timeFilter === tf.id
                      ? "bg-[#131517] text-white"
                      : "border border-black/[0.08] bg-white text-[#696D73] hover:text-[#131517]"
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 text-[11px] font-semibold text-[#959AA1]">
                가격·유형
              </span>
              {PRICE_FILTERS.map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => {
                    setPriceFilter(pf.id);
                    setVisibleLimit(12);
                  }}
                  className={`rounded-full px-3 py-1 text-[12px] font-medium transition ${
                    priceFilter === pf.id
                      ? "bg-[#131517] text-white"
                      : "border border-black/[0.08] bg-white text-[#696D73] hover:text-[#131517]"
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 text-[11px] font-semibold text-[#959AA1]">
                운영 주기
              </span>
              {SCHEDULE_FILTERS.map((sf) => (
                <button
                  key={sf.id}
                  type="button"
                  onClick={() => {
                    setScheduleFilter(sf.id);
                    setVisibleLimit(12);
                  }}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-medium transition ${
                    scheduleFilter === sf.id
                      ? "bg-[#131517] text-white"
                      : "border border-black/[0.08] bg-white text-[#696D73] hover:text-[#131517]"
                  }`}
                >
                  {sf.id === "regular" && <Repeat className="h-3 w-3" />}
                  {sf.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Applied Removable Filter Chips (only rendered when active) */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] px-2.5 py-1 text-[11px] font-medium text-[#131517] hover:bg-black/[0.1]"
              >
                {chip.label}
                <X className="h-3 w-3 text-[#696D73]" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-1.5 text-[11px] font-medium text-[#959AA1] hover:text-[#131517]"
            >
              초기화
            </button>
          </div>
        )}
      </div>

      {/* Results Feed */}
      {visibleSessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 bg-white/80 p-14 text-center">
          <p className="text-[15px] font-semibold text-[#131517]">
            선택한 조건의 오픈 세션이 아직 없습니다.
          </p>
          <p className="mt-1 text-[13px] text-[#696D73]">
            조건을 완화하거나 이 지역의 첫 세션을 직접 열어보세요.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              type="button"
              onClick={resetAllFilters}
              className="rounded-full bg-black/[0.06] px-4 py-2 text-[13px] font-medium text-[#131517]"
            >
              필터 초기화
            </button>
            <Link
              href="/studio/new"
              className="rounded-full bg-[#131517] px-4 py-2 text-[13px] font-medium text-white"
            >
              새 세션 만들기
            </Link>
          </div>
        </div>
      ) : viewMode === "map" ? (
        <SessionMapExplorer
          sessions={filteredSessions}
          getHostById={getHostById}
          getSessionCounts={getSessionCounts}
          onNotify={showToast}
        />
      ) : viewMode === "timeline" ? (
        <div className="space-y-8 pt-1">
          {dateGroups.map((group, idx) => (
            <div
              key={group.key}
              className="grid grid-cols-1 gap-3 md:grid-cols-12 md:gap-6"
            >
              <div className="min-w-0 md:col-span-3">
                <div className="md:sticky md:top-20 flex items-center gap-2.5 md:block">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        idx === 0 ? "bg-[#131517]" : "bg-black/25"
                      }`}
                    />
                    <span className="text-[15px] font-semibold text-[#131517]">
                      {group.datePrimary}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#959AA1] md:pl-4 md:mt-0.5">
                    {group.daySecondary}
                  </p>
                </div>
              </div>

              <div className="min-w-0 md:col-span-9 border-l border-dashed border-black/[0.12] pl-4 sm:pl-6 space-y-3">
                {group.items.map((session) => {
                  const host = getHostById(session.hostId);
                  const counts = getSessionCounts(session.id);
                  return (
                    <TimelineSessionRow
                      key={session.id}
                      session={session}
                      host={host}
                      confirmedCount={counts.confirmed}
                      pendingCount={counts.pending}
                      spotsLeft={counts.spotsLeft}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSessions.map((session) => {
            const host = getHostById(session.hostId);
            const counts = getSessionCounts(session.id);
            return (
              <SessionCard
                key={session.id}
                session={session}
                host={host}
                confirmedCount={counts.confirmed}
                pendingCount={counts.pending}
                spotsLeft={counts.spotsLeft}
              />
            );
          })}
        </div>
      )}

      {/* Load More Pagination */}
      {hasMore && viewMode !== "map" && (
        <div className="pt-4 text-center">
          <button
            type="button"
            onClick={() => setVisibleLimit((n) => n + 12)}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-6 py-2.5 text-[13px] font-medium text-[#131517] transition hover:border-black/25"
          >
            더 보기 ({filteredSessions.length - visibleSessions.length}개 남음)
            <ChevronDown className="h-4 w-4 text-[#696D73]" />
          </button>
        </div>
      )}
    </div>
  );
}

function AllSessionsContent() {
  const searchParams = useSearchParams();
  const qp = searchParams.get("pillar");
  const qs = searchParams.get("schedule");
  const qr = searchParams.get("region");
  const qsp = searchParams.get("sport");

  const initialPillar: "all" | SessionPillar =
    qp === "event" || qp === "class" || qp === "crew" ? qp : "all";
  const initialSchedule: "all" | ScheduleType =
    qs === "short" || qs === "regular" ? qs : "all";
  const initialRegion = qr && REGION_GROUPS.some((r) => r.id === qr) ? qr : "all";
  const initialSport: "all" | SportCategory =
    qsp && SPORT_FILTERS.some((s) => s.id === qsp)
      ? (qsp as "all" | SportCategory)
      : "all";

  const filterKey = `${initialPillar}|${initialSchedule}|${initialRegion}|${initialSport}`;

  return (
    <AllSessionsInner
      key={filterKey}
      initialPillar={initialPillar}
      initialSchedule={initialSchedule}
      initialRegion={initialRegion}
      initialSport={initialSport}
    />
  );
}

export default function AllSessionsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 pt-12 sm:px-6">
          <div className="h-14 animate-pulse rounded-2xl bg-black/[0.04]" />
        </div>
      }
    >
      <AllSessionsContent />
    </Suspense>
  );
}
