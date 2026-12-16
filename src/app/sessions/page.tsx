"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  LayoutList,
  LayoutGrid,
  MapPin,
  ArrowLeft,
  SlidersHorizontal,
  ChevronDown,
  Repeat,
  Clock,
  LocateFixed,
  Loader2,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { SessionCard } from "@/components/SessionCard";
import { TimelineSessionRow } from "@/components/TimelineSessionRow";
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

const PILLAR_TABS: Array<{ id: "all" | SessionPillar; label: string; sub?: string }> = [
  { id: "all", label: "전체" },
  { id: "event", label: "이벤트", sub: "함께하기" },
  { id: "class", label: "클래스", sub: "배우기" },
  { id: "crew", label: "크루", sub: "하나되기" },
];

const SCHEDULE_FILTERS: Array<{ id: "all" | ScheduleType; label: string }> = [
  { id: "all", label: "전체 기간" },
  { id: "short", label: "단기" },
  { id: "regular", label: "정기 코스" },
];

const TIME_FILTERS: Array<{ id: TimeSlotFilter; label: string }> = [
  { id: "all", label: "전체 시간" },
  { id: "morning", label: "새벽·오전" },
  { id: "afternoon", label: "오후" },
  { id: "weekday_evening", label: "평일 저녁" },
  { id: "weekend", label: "주말" },
];

const PRICE_FILTERS: Array<{ id: "all" | PricingType; label: string }> = [
  { id: "all", label: "전체 가격" },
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
  const [showDetailFilters, setShowDetailFilters] = useState(
    initialSchedule !== "all"
  );
  const [locating, setLocating] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("soonest");
  const [viewMode, setViewMode] = useState<"timeline" | "grid">("timeline");
  const [query, setQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(12);

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      showToast("이 브라우저는 위치 탐색을 지원하지 않습니다. 지역 칩을 직접 선택해 주세요.", "dark");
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
        showToast("위치 권한이 허용되지 않았습니다. 위 지역 필터에서 권역을 선택해 주세요.", "dark");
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

  const activeRegionObj = REGION_GROUPS.find((r) => r.id === regionFilter);
  const activePillarCfg = pillarFilter !== "all" ? PILLAR_CONFIG[pillarFilter] : null;
  const detailFilterCount =
    (scheduleFilter !== "all" ? 1 : 0) +
    (timeFilter !== "all" ? 1 : 0) +
    (priceFilter !== "all" ? 1 : 0);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#696D73] hover:text-[#131517]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> 홈으로
          </Link>
          <h1 className="mt-1.5 break-keep text-[28px] font-semibold tracking-[-0.03em] text-[#131517]">
            {activePillarCfg ? activePillarCfg.fullLabel : "전체 액티브 탐색"}
            <span className="ml-2 text-[17px] font-normal text-[#959AA1]">
              {filteredSessions.length}
            </span>
          </h1>
          <p className="mt-1 break-keep text-[14px] text-[#696D73]">
            {activePillarCfg
              ? activePillarCfg.description
              : activeRegionObj && activeRegionObj.id !== "all"
                ? `${activeRegionObj.label} (${activeRegionObj.sublabel})에서 열리는 이벤트·클래스·크루`
                : "이벤트(함께하기) · 클래스(배우기) · 크루(하나되기)를 단기/정기별로 탐색하세요."}
          </p>
        </div>

        {/* Sort + View Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-black/[0.08] bg-white px-2.5 py-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#959AA1]" />
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="bg-transparent text-[12px] font-medium text-[#131517] outline-none"
              aria-label="정렬 기준"
            >
              <option value="soonest">빠른 일정순</option>
              <option value="urgent">마감 임박순</option>
              <option value="popular">참여 인기순</option>
            </select>
          </div>

          <div className="inline-flex rounded-xl bg-black/[0.05] p-1">
            <button
              type="button"
              onClick={() => setViewMode("timeline")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[12px] font-medium transition ${
                viewMode === "timeline"
                  ? "bg-white text-[#131517] shadow-sm"
                  : "text-[#696D73] hover:text-[#131517]"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" /> 타임라인
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[12px] font-medium transition ${
                viewMode === "grid"
                  ? "bg-white text-[#131517] shadow-sm"
                  : "text-[#696D73] hover:text-[#131517]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> 카드
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Axis Slim Filter Panel (2 core rows + collapsible detail filters) */}
      <div className="rounded-2xl border border-black/[0.06] bg-white p-3.5 sm:p-4 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        {/* Row 1: 3-Pillar Segment + Search + Detail Filter Toggle */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/[0.05] p-1">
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
                  className={`rounded-lg px-2.5 py-1.5 text-[12px] sm:text-[13px] font-semibold transition ${
                    active
                      ? "bg-white text-[#131517] shadow-sm"
                      : "text-[#696D73] hover:text-[#131517]"
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.sub && (
                    <span className="hidden md:inline ml-1 text-[11px] font-normal text-[#959AA1]">
                      {tab.sub}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-52 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#959AA1]" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleLimit(12);
                }}
                placeholder="지역, 호스트, 코스 검색..."
                className="w-full rounded-full border border-black/[0.08] bg-[#FAFAFA] py-1.5 pl-8.5 pr-3 text-[12px] sm:text-[13px] outline-none placeholder:text-[#959AA1] transition focus:border-black/25 focus:bg-white"
              />
            </div>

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
              세부 필터
              {detailFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-white/20 px-1 text-[10px] font-semibold text-white">
                  {detailFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Row 2: Geolocation + Region Pills + Sport Pills (Unified rounded-full with scroll-fade-x) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar scroll-fade-x">
          <button
            type="button"
            disabled={locating}
            onClick={handleLocateMe}
            className="shrink-0 inline-flex items-center gap-1 rounded-full border border-black/[0.14] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#131517] transition hover:border-black/30 disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <LocateFixed className="h-3 w-3" />
            )}
            내 주변
          </button>

          {REGION_GROUPS.map((r) => {
            const active = regionFilter === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setRegionFilter(r.id);
                  setVisibleLimit(12);
                }}
                className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
                  active
                    ? "bg-[#131517] text-white"
                    : "bg-black/[0.05] text-[#474B52] hover:bg-black/[0.09]"
                }`}
              >
                <MapPin className="h-3 w-3 opacity-70" />
                {r.label}
              </button>
            );
          })}

          <span className="mx-1 h-4 w-px shrink-0 bg-black/[0.1]" aria-hidden="true" />

          {SPORT_FILTERS.map((item) => {
            const active = sportFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSportFilter(item.id);
                  setVisibleLimit(12);
                }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
                  active
                    ? "bg-[#131517] text-white"
                    : "border border-black/[0.07] bg-white text-[#696D73] hover:border-black/[0.18] hover:text-[#131517]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Collapsible Detail Filters (Schedule + Time Slot + Price, unified rounded-full pills) */}
        {showDetailFilters && (
          <div className="space-y-2.5 border-t border-black/[0.06] pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold text-[#959AA1]">운영 주기</span>
              {SCHEDULE_FILTERS.map((sf) => {
                const active = scheduleFilter === sf.id;
                return (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => {
                      setScheduleFilter(sf.id);
                      setVisibleLimit(12);
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-medium transition ${
                      active
                        ? "bg-[#131517] text-white"
                        : "border border-black/[0.07] bg-white text-[#696D73] hover:text-[#131517]"
                    }`}
                  >
                    {sf.id === "regular" && <Repeat className="h-3 w-3" />}
                    {sf.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-fade-x">
              <span className="mr-1 shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-[#959AA1]">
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
                  className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition ${
                    timeFilter === tf.id
                      ? "bg-[#131517] text-white"
                      : "border border-black/[0.07] bg-white text-[#696D73] hover:text-[#131517]"
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-fade-x">
              <span className="mr-1 shrink-0 text-[11px] font-semibold text-[#959AA1]">가격·유형</span>
              {PRICE_FILTERS.map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => {
                    setPriceFilter(pf.id);
                    setVisibleLimit(12);
                  }}
                  className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition ${
                    priceFilter === pf.id
                      ? "bg-[#131517] text-white"
                      : "border border-black/[0.07] bg-white text-[#696D73] hover:text-[#131517]"
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {visibleSessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 bg-white/80 p-14 text-center">
          <p className="text-[15px] font-semibold text-[#131517]">
            선택한 조건의 오픈 세션이 아직 없습니다.
          </p>
          <p className="mt-1 text-[13px] text-[#696D73]">
            다른 지역·시간대·유형을 선택하거나, 이 조건의 첫 코스를 직접 열어보세요.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPillarFilter("all");
                setScheduleFilter("all");
                setRegionFilter("all");
                setSportFilter("all");
                setTimeFilter("all");
                setPriceFilter("all");
                setQuery("");
              }}
              className="rounded-xl bg-black/[0.06] px-4 py-2 text-[13px] font-medium text-[#131517]"
            >
              필터 초기화
            </button>
            <Link
              href="/studio/new"
              className="rounded-xl bg-[#131517] px-4 py-2 text-[13px] font-medium text-white"
            >
              새 코스 만들기
            </Link>
          </div>
        </div>
      ) : viewMode === "timeline" ? (
        <div className="space-y-8 pt-1">
          {dateGroups.map((group, idx) => (
            <div key={group.key} className="grid grid-cols-1 gap-3 md:grid-cols-12 md:gap-6">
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

              <div className="min-w-0 md:col-span-9 border-l border-dashed border-black/[0.12] pl-4 sm:pl-6 space-y-3.5">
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

      {/* Load More */}
      {hasMore && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => setVisibleLimit((n) => n + 12)}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-6 py-2.5 text-[13px] font-medium text-[#131517] shadow-sm transition hover:border-black/25"
          >
            더 보기 ({filteredSessions.length - visibleLimit}개 남음)
            <ChevronDown className="h-4 w-4 text-[#696D73]" />
          </button>
        </div>
      )}
    </div>
  );
}

function AllSessionsContent() {
  const searchParams = useSearchParams();
  const paramPillar = searchParams.get("pillar") as "all" | SessionPillar | null;
  const paramSchedule = searchParams.get("schedule") as "all" | ScheduleType | null;
  const paramRegion = searchParams.get("region") || "all";
  const paramSport = (searchParams.get("sport") as "all" | SportCategory) || "all";

  const initialPillar: "all" | SessionPillar =
    paramPillar && ["event", "class", "crew"].includes(paramPillar) ? paramPillar : "all";
  const initialSchedule: "all" | ScheduleType =
    paramSchedule && ["short", "regular"].includes(paramSchedule) ? paramSchedule : "all";

  return (
    <AllSessionsInner
      key={`${initialPillar}-${initialSchedule}-${paramRegion}-${paramSport}`}
      initialPillar={initialPillar}
      initialSchedule={initialSchedule}
      initialRegion={paramRegion}
      initialSport={paramSport}
    />
  );
}

export default function AllSessionsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-[#696D73]">
          세션 목록을 불러오는 중...
        </div>
      }
    >
      <AllSessionsContent />
    </Suspense>
  );
}
