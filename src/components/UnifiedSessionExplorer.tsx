"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  List,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Repeat,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { SessionCard } from "./SessionCard";
import { UnifiedMapPane } from "./UnifiedMapPane";
import {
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
import {
  GeoCoords,
  formatDistanceKm,
  getSessionCoords,
  haversineKm,
} from "@/lib/geo";

export type CoreAreaTab = "all" | "running" | "outdoor" | "hyrox" | "wellness";
type SortMode = "soonest" | "urgent" | "popular" | "distance";

const CORE_AREA_TABS: Array<{ id: CoreAreaTab; label: string }> = [
  { id: "all", label: "전체" },
  { id: "running", label: "러닝" },
  { id: "outdoor", label: "트레일·하이킹" },
  { id: "hyrox", label: "HYROX" },
  { id: "wellness", label: "요가·리커버리" },
];

const PILLAR_FILTERS: Array<{ id: "all" | SessionPillar; label: string }> = [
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

const WEEKDAYS_LONG = [
  "일요일",
  "월요일",
  "화요일",
  "수요일",
  "목요일",
  "금요일",
  "토요일",
];

function effectiveDate(s: SessionItem): string {
  return s.nextOccurrenceAt || s.startsAt;
}

function sportToCoreAreaTab(sport?: "all" | SportCategory): CoreAreaTab {
  if (!sport || sport === "all") return "all";
  if (sport === "running") return "running";
  if (sport === "trail" || sport === "hiking") return "outdoor";
  if (sport === "hyrox") return "hyrox";
  if (sport === "wellness") return "wellness";
  return "all";
}

function groupByDate<T extends { session: SessionItem }>(entries: T[]) {
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const tomorrowKey = `${tomorrow.getFullYear()}-${tomorrow.getMonth()}-${tomorrow.getDate()}`;

  const map = new Map<
    string,
    {
      key: string;
      datePrimary: string;
      daySecondary: string;
      items: T[];
    }
  >();

  for (const entry of entries) {
    const d = new Date(effectiveDate(entry.session));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    const dKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

    let datePrimary = `${d.getMonth() + 1}월 ${d.getDate()}일`;
    let daySecondary = WEEKDAYS_LONG[d.getDay()];
    if (dKey === todayKey) {
      datePrimary = "오늘";
      daySecondary = `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAYS_LONG[d.getDay()]}`;
    } else if (dKey === tomorrowKey) {
      datePrimary = "내일";
      daySecondary = `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAYS_LONG[d.getDay()]}`;
    }

    if (!map.has(key)) {
      map.set(key, { key, datePrimary, daySecondary, items: [] });
    }
    map.get(key)!.items.push(entry);
  }

  return Array.from(map.values());
}

export interface UnifiedSessionExplorerProps {
  initialPillar?: "all" | SessionPillar;
  initialSport?: "all" | SportCategory;
  initialRegion?: string;
  initialSchedule?: "all" | ScheduleType;
}

export function UnifiedSessionExplorer({
  initialPillar = "all",
  initialSport = "all",
  initialRegion = "all",
  initialSchedule = "all",
}: UnifiedSessionExplorerProps) {
  const {
    loadingLive,
    sessions,
    getHostById,
    getSessionCounts,
    showToast,
  } = useApp();

  const [areaTab, setAreaTab] = useState<CoreAreaTab>(
    sportToCoreAreaTab(initialSport)
  );
  const [pillarFilter, setPillarFilter] = useState<"all" | SessionPillar>(initialPillar);
  const [regionFilter, setRegionFilter] = useState<string>(initialRegion);
  const [scheduleFilter, setScheduleFilter] = useState<"all" | ScheduleType>(initialSchedule);
  const [timeFilter, setTimeFilter] = useState<TimeSlotFilter>("all");
  const [priceFilter, setPriceFilter] = useState<"all" | PricingType>("all");
  const [sortMode, setSortMode] = useState<SortMode>("soonest");
  const [query, setQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Map & GPS interactive state
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [userPos, setUserPos] = useState<GeoCoords | null>(null);
  const [locating, setLocating] = useState(false);
  const [activeHub, setActiveHub] = useState<string>("all");
  const [mobileMode, setMobileMode] = useState<"list" | "map">("list");

  const openSessions = useMemo(
    () =>
      sessions.filter(
        (s) => s.status === "open" && s.visibility !== "members_only"
      ),
    [sessions]
  );

  const enrichedFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = openSessions
      .filter((s) => {
        if (areaTab === "all") return true;
        if (areaTab === "running") return s.sportCategory === "running";
        if (areaTab === "outdoor") {
          return s.sportCategory === "trail" || s.sportCategory === "hiking";
        }
        return s.sportCategory === areaTab;
      })
      .filter((s) => (pillarFilter === "all" ? true : s.pillar === pillarFilter))
      .filter((s) => matchesRegionGroup(s.region, s.locationName, regionFilter))
      .filter((s) => (scheduleFilter === "all" ? true : s.scheduleType === scheduleFilter))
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
      })
      .map((session) => {
        const coords = getSessionCoords(session);
        const distKm = userPos
          ? haversineKm(userPos.lat, userPos.lng, coords.lat, coords.lng)
          : null;
        return { session, coords, distKm };
      });

    return filtered.sort((a, b) => {
      if (sortMode === "distance" && userPos) {
        return (a.distKm ?? 9999) - (b.distKm ?? 9999);
      }
      if (sortMode === "urgent") {
        return (
          getSessionCounts(a.session.id).spotsLeft -
          getSessionCounts(b.session.id).spotsLeft
        );
      }
      if (sortMode === "popular") {
        const ac = getSessionCounts(a.session.id);
        const bc = getSessionCounts(b.session.id);
        return bc.confirmed + bc.pending - (ac.confirmed + ac.pending);
      }
      return effectiveDate(a.session).localeCompare(effectiveDate(b.session));
    });
  }, [
    openSessions,
    areaTab,
    pillarFilter,
    regionFilter,
    scheduleFilter,
    timeFilter,
    priceFilter,
    query,
    sortMode,
    userPos,
    getHostById,
    getSessionCounts,
  ]);

  const dateGroups = useMemo(
    () => groupByDate(enrichedFiltered),
    [enrichedFiltered]
  );

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      showToast("이 브라우저는 위치 조회를 지원하지 않습니다. 지도 상단 거점 칩을 이용해 보세요.", "dark");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSortMode("distance");
        setActiveHub("");
        setLocating(false);
        showToast("내 위치 기준 가까운 순으로 정렬했습니다!", "volt");
      },
      () => {
        setLocating(false);
        setActiveHub("all");
        showToast("위치 권한이 허용되지 않아 서울 핵심 거점으로 안내합니다.", "dark");
      },
      { timeout: 6500 }
    );
  };

  const handleHubJump = (hubId: string) => {
    setActiveHub(hubId);
    setRegionFilter(hubId);
  };

  const handleSelectPin = (sessionId: string | null) => {
    setSelectedId(sessionId);
    if (sessionId && typeof window !== "undefined" && window.innerWidth >= 1024) {
      const cardEl = document.getElementById(`session-card-${sessionId}`);
      cardEl?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const activeFilterCount =
    (pillarFilter !== "all" ? 1 : 0) +
    (regionFilter !== "all" ? 1 : 0) +
    (scheduleFilter !== "all" ? 1 : 0) +
    (timeFilter !== "all" ? 1 : 0) +
    (priceFilter !== "all" ? 1 : 0) +
    (sortMode !== "soonest" ? 1 : 0);

  const activeChips: Array<{ id: string; label: string; clear: () => void }> = [];
  if (pillarFilter !== "all") {
    const p = PILLAR_FILTERS.find((x) => x.id === pillarFilter);
    activeChips.push({
      id: "pillar",
      label: p?.label ?? pillarFilter,
      clear: () => setPillarFilter("all"),
    });
  }
  if (regionFilter !== "all") {
    const r = REGION_GROUPS.find((x) => x.id === regionFilter);
    activeChips.push({
      id: "region",
      label: r?.label ?? regionFilter,
      clear: () => {
        setRegionFilter("all");
        setActiveHub("all");
      },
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
  if (sortMode !== "soonest") {
    const sortLabel =
      sortMode === "distance"
        ? "가까운 거리순"
        : sortMode === "urgent"
          ? "마감 임박순"
          : "참여 인기순";
    activeChips.push({
      id: "sort",
      label: sortLabel,
      clear: () => setSortMode("soonest"),
    });
  }

  const resetAll = () => {
    setAreaTab("all");
    setPillarFilter("all");
    setRegionFilter("all");
    setActiveHub("all");
    setScheduleFilter("all");
    setTimeFilter("all");
    setPriceFilter("all");
    setSortMode("soonest");
    setQuery("");
  };

  return (
    <section id="discover" className="scroll-mt-20 space-y-5">
      {/* ============================================================ */}
      {/* 1. UNIFIED 1-LINE CONTROL BAR (Zero 3-Way View Toggle)       */}
      {/* ============================================================ */}
      <div className="space-y-3 border-b border-black/[0.07] pb-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: 4 Core Area Tabs */}
          <div className="flex items-center gap-5 overflow-x-auto no-scrollbar scroll-fade-x">
            {CORE_AREA_TABS.map((tab) => {
              const active = areaTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAreaTab(tab.id)}
                  className={`relative shrink-0 pb-2 text-[14px] transition ${
                    active
                      ? "font-bold text-[#111315]"
                      : "font-medium text-[#5C6066] hover:text-[#111315]"
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-[#111315]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Compact Search + One-Click GPS + Single Filter Drawer Button */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-56 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B9098]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="지역, 호스트, 코스 검색..."
                className="w-full rounded-full border border-black/[0.09] bg-white py-1.5 pl-8.5 pr-3 text-[12px] sm:text-[13px] text-[#111315] outline-none placeholder:text-[#8B9098] transition focus:border-[#111315]"
              />
            </div>

            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locating}
              className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition ${
                userPos
                  ? "border-[#111315] bg-[#C8FF00] text-[#111315]"
                  : "border-black/[0.09] bg-white text-[#111315] hover:border-[#111315]"
              }`}
            >
              {locating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LocateFixed className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">내 위치</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-expanded={drawerOpen}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition ${
                drawerOpen || activeFilterCount > 0
                  ? "border-[#111315] bg-[#111315] text-[#C8FF00]"
                  : "border-black/[0.09] bg-white text-[#111315] hover:border-[#111315]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              필터
              {activeFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C8FF00] px-1 text-[10px] font-extrabold text-[#111315]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Unified Filter Drawer */}
        {drawerOpen && (
          <div className="rounded-2xl border border-black/[0.08] bg-white p-4 space-y-3 shadow-[0_10px_30px_-14px_rgba(17,19,21,0.12)]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 text-[11px] font-bold text-[#8B9098]">유형</span>
              {PILLAR_FILTERS.map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPillarFilter(pf.id)}
                  className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                    pillarFilter === pf.id
                      ? "bg-[#111315] text-[#C8FF00]"
                      : "border border-black/[0.08] bg-white text-[#5C6066] hover:text-[#111315]"
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-[#8B9098]">
                <MapPin className="h-3 w-3" /> 거점
              </span>
              {REGION_GROUPS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setRegionFilter(r.id);
                    setActiveHub(r.id);
                  }}
                  className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                    regionFilter === r.id
                      ? "bg-[#111315] text-[#C8FF00]"
                      : "border border-black/[0.08] bg-white text-[#5C6066] hover:text-[#111315]"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-[#8B9098]">
                <Clock className="h-3 w-3" /> 시간대
              </span>
              {TIME_FILTERS.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeFilter(tf.id)}
                  className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                    timeFilter === tf.id
                      ? "bg-[#111315] text-[#C8FF00]"
                      : "border border-black/[0.08] bg-white text-[#5C6066] hover:text-[#111315]"
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 text-[11px] font-bold text-[#8B9098]">가격</span>
              {PRICE_FILTERS.map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPriceFilter(pf.id)}
                  className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                    priceFilter === pf.id
                      ? "bg-[#111315] text-[#C8FF00]"
                      : "border border-black/[0.08] bg-white text-[#5C6066] hover:text-[#111315]"
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="w-16 shrink-0 text-[11px] font-bold text-[#8B9098]">주기</span>
                {SCHEDULE_FILTERS.map((sf) => (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => setScheduleFilter(sf.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                      scheduleFilter === sf.id
                        ? "bg-[#111315] text-[#C8FF00]"
                        : "border border-black/[0.08] bg-white text-[#5C6066] hover:text-[#111315]"
                    }`}
                  >
                    {sf.id === "regular" && <Repeat className="h-3 w-3" />}
                    {sf.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#8B9098]">정렬</span>
                <select
                  value={sortMode}
                  onChange={(e) => {
                    const next = e.target.value as SortMode;
                    if (next === "distance" && !userPos) {
                      handleLocateMe();
                      return;
                    }
                    setSortMode(next);
                  }}
                  aria-label="정렬 기준"
                  className="rounded-full border border-black/[0.1] bg-[#F8F8F5] px-3 py-1 text-[12px] font-semibold text-[#111315] outline-none"
                >
                  <option value="soonest">빠른 일정순</option>
                  <option value="urgent">마감 임박순</option>
                  <option value="popular">참여 인기순</option>
                  <option value="distance">가까운 거리순</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Active Removable Filter Chips */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] px-2.5 py-1 text-[11px] font-semibold text-[#111315] hover:bg-black/[0.1]"
              >
                {chip.label}
                <X className="h-3 w-3 text-[#5C6066]" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetAll}
              className="px-1.5 text-[11px] font-semibold text-[#8B9098] hover:text-[#111315]"
            >
              초기화
            </button>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 2. UNIFIED SPLIT EXPERIENCE (Desktop 7:5 / Mobile Toggle)    */}
      {/* ============================================================ */}
      {/* Mobile-only Map Mode */}
      {mobileMode === "map" && (
        <div className="lg:hidden">
          <UnifiedMapPane
            items={enrichedFiltered}
            hoveredId={hoveredId}
            selectedId={selectedId}
            onSelectPin={handleSelectPin}
            userPos={userPos}
            locating={locating}
            onLocateMe={handleLocateMe}
            activeHub={activeHub}
            onHubJump={handleHubJump}
            heightClassName="h-[calc(100vh-235px)] min-h-[430px]"
          />
        </div>
      )}

      {/* Main Split Grid (Desktop always shows both 7:5; Mobile shows list when mobileMode === "list") */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 lg:gap-7 ${
          mobileMode === "map" ? "hidden lg:grid" : ""
        }`}
      >
        {/* LEFT 7 COLS: Unified Date-Grouped Photo Card Feed (Cards + Timeline merged) */}
        <div className="min-w-0 lg:col-span-7 space-y-8">
          {loadingLive && enrichedFiltered.length === 0 ? (
            <div className="grid gap-5 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-[4/3] animate-pulse rounded-2xl bg-black/[0.05]" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-black/[0.05]" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-black/[0.04]" />
                </div>
              ))}
            </div>
          ) : enrichedFiltered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/15 bg-white/80 p-12 text-center">
              <p className="text-[15px] font-bold text-[#111315]">
                선택한 조건의 오픈 세션이 아직 없습니다.
              </p>
              <p className="mt-1 text-[13px] text-[#5C6066]">
                필터를 완화하거나 이 지역의 첫 세션을 직접 열어보세요.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={resetAll}
                  className="rounded-full bg-black/[0.06] px-4 py-2 text-[13px] font-semibold text-[#111315]"
                >
                  필터 초기화
                </button>
                <Link
                  href="/studio/new"
                  className="rounded-full bg-[#111315] px-4 py-2 text-[13px] font-semibold text-white hover:text-[#C8FF00]"
                >
                  세션 열기
                </Link>
              </div>
            </div>
          ) : (
            dateGroups.map((group, idx) => (
              <div key={group.key} className="space-y-4">
                {/* Date Group Header with Volt Lime Dot on First Group */}
                <div className="flex items-baseline gap-2.5 border-b border-black/[0.06] pb-2">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      idx === 0
                        ? "bg-[#C8FF00] ring-2 ring-[#111315]/80"
                        : "bg-black/20"
                    }`}
                  />
                  <h2 className="font-display text-[17px] font-extrabold tracking-[-0.025em] text-[#111315]">
                    {group.datePrimary}
                  </h2>
                  <span className="text-[13px] font-medium text-[#8B9098]">
                    {group.daySecondary}
                  </span>
                  <span className="ml-auto font-grotesk text-[11px] font-semibold text-[#8B9098]">
                    {group.items.length}개
                  </span>
                </div>

                {/* 2-Col Editorial Photo Cards (1-Col on Mobile) */}
                <div className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
                  {group.items.map(({ session, distKm }) => {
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
                        distanceLabel={
                          distKm !== null ? formatDistanceKm(distKm) : undefined
                        }
                        highlighted={selectedId === session.id}
                        onHover={setHoveredId}
                      />
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* RIGHT 5 COLS: Sticky Interactive Esri Topo Map (Desktop lg+) */}
        <div className="hidden lg:block lg:col-span-5">
          <div className="lg:sticky lg:top-[76px]">
            <UnifiedMapPane
              items={enrichedFiltered}
              hoveredId={hoveredId}
              selectedId={selectedId}
              onSelectPin={handleSelectPin}
              userPos={userPos}
              locating={locating}
              onLocateMe={handleLocateMe}
              activeHub={activeHub}
              onHubJump={handleHubJump}
              heightClassName="h-[calc(100vh-100px)] min-h-[520px]"
            />
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 3. MOBILE AIRBNB-STYLE SINGLE FLOATING MAP/LIST TOGGLE PILL  */}
      {/* ============================================================ */}
      <button
        type="button"
        onClick={() => setMobileMode((m) => (m === "list" ? "map" : "list"))}
        data-testid="mobile-map-toggle"
        className="fixed bottom-[84px] left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#111315] px-5 py-2.5 text-[13px] font-bold text-white shadow-[0_12px_32px_-6px_rgba(17,19,21,0.45)] ring-1 ring-white/15 transition active:scale-95 lg:hidden"
      >
        {mobileMode === "list" ? (
          <>
            <MapIcon className="h-4 w-4 text-[#C8FF00]" />
            <span>지도 보기</span>
          </>
        ) : (
          <>
            <List className="h-4 w-4 text-[#C8FF00]" />
            <span>목록 보기</span>
          </>
        )}
      </button>
    </section>
  );
}
