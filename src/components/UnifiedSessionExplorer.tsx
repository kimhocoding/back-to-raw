"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  ChevronDown,
  ChevronUp,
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
import { UnifiedMapPane } from "./UnifiedMapPane";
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
import {
  formatDateShort,
  formatPriceLabel,
  formatTimeOnly,
  getEffectiveSessionStart,
  isPastSingleSession,
  matchesTimeSlot,
} from "@/lib/format";
import {
  GeoCoords,
  formatDistanceKm,
  getSessionCoords,
  getSessionSpecStamp,
  haversineKm,
} from "@/lib/geo";
import { usePgStatus } from "@/lib/usePgStatus";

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
  { id: "crew", label: "크루" },
  { id: "class", label: "클래스" },
];

const PILLAR_SUBTITLES: Record<SessionPillar, string> = {
  event: "이번 주 서울에서 열리는 원데이 소셜런·팝업·체험 세션",
  crew: "매주 함께 달리고 성장하는 서울 정기 크루 · 정회원/게스트 모집",
  class: "전문 코치의 러닝 폼·트레일·하이록스·리커버리 체계적 커리큘럼",
};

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
];

const WEEKDAYS_EN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function subscribeDesktopMedia(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getDesktopSnapshot(): boolean | null {
  if (typeof window === "undefined") return null;
  return window.matchMedia("(min-width: 1024px)").matches;
}

function getDesktopServerSnapshot(): boolean | null {
  return null;
}

function useIsDesktop(): boolean | null {
  return useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopSnapshot,
    getDesktopServerSnapshot
  );
}

function sportToCoreAreaTab(sport?: "all" | SportCategory): CoreAreaTab {
  if (!sport || sport === "all") return "all";
  if (sport === "running") return "running";
  if (sport === "trail" || sport === "hiking") return "outdoor";
  if (sport === "hyrox") return "hyrox";
  if (sport === "wellness") return "wellness";
  return "all";
}

function matchesCoreAreaTab(sport: SportCategory, tab: CoreAreaTab): boolean {
  if (tab === "all") return true;
  if (tab === "running") return sport === "running";
  if (tab === "outdoor") return sport === "trail" || sport === "hiking";
  return sport === tab;
}

function groupByDate<T extends { session: SessionItem; displayIso: string }>(
  entries: T[],
  nowMs: number
) {
  const now = new Date(nowMs);
  const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const tomorrowKey = `${tomorrow.getFullYear()}-${tomorrow.getMonth()}-${tomorrow.getDate()}`;

  const map = new Map<
    string,
    {
      key: string;
      datePrimary: string;
      dateCode: string;
      isToday: boolean;
      items: T[];
    }
  >();

  for (const entry of entries) {
    const d = new Date(entry.displayIso);
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const key = `${d.getFullYear()}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dKey = `${d.getFullYear()}-${d.getMonth()}-${day}`;

    const dateCode = `${String(m).padStart(2, "0")}.${String(day).padStart(2, "0")} ${WEEKDAYS_EN[d.getDay()]}`;
    const isToday = dKey === todayKey;
    let datePrimary = `${m}월 ${day}일`;
    if (isToday) {
      datePrimary = "오늘";
    } else if (dKey === tomorrowKey) {
      datePrimary = "내일";
    }

    if (!map.has(key)) {
      map.set(key, { key, datePrimary, dateCode, isToday, items: [] });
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

  const isDesktop = useIsDesktop();
  const { pgActive } = usePgStatus();
  const [mountNowMs] = useState<number>(() => Date.now());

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
  const [mapExpanded, setMapExpanded] = useState(false);
  const [showPastSessions, setShowPastSessions] = useState(false);

  const openSessions = useMemo(
    () =>
      sessions.filter(
        (s) => s.status === "open" && s.visibility !== "members_only"
      ),
    [sessions]
  );

  const upcomingOpenSessions = useMemo(
    () => openSessions.filter((s) => !isPastSingleSession(s, mountNowMs)),
    [openSessions, mountNowMs]
  );

  const pastSingleOpenSessions = useMemo(
    () => openSessions.filter((s) => isPastSingleSession(s, mountNowMs)),
    [openSessions, mountNowMs]
  );

  const pillarCounts = useMemo(() => {
    const counts: Record<"all" | SessionPillar, number> = {
      all: upcomingOpenSessions.length,
      event: 0,
      crew: 0,
      class: 0,
    };
    for (const s of upcomingOpenSessions) {
      if (s.pillar === "event") counts.event += 1;
      else if (s.pillar === "crew") counts.crew += 1;
      else if (s.pillar === "class") counts.class += 1;
    }
    return counts;
  }, [upcomingOpenSessions]);

  const pillarScopedUpcoming = useMemo(
    () =>
      pillarFilter === "all"
        ? upcomingOpenSessions
        : upcomingOpenSessions.filter((s) => s.pillar === pillarFilter),
    [upcomingOpenSessions, pillarFilter]
  );

  const areaCounts = useMemo(() => {
    const counts: Record<CoreAreaTab, number> = {
      all: pillarScopedUpcoming.length,
      running: 0,
      outdoor: 0,
      hyrox: 0,
      wellness: 0,
    };
    for (const s of pillarScopedUpcoming) {
      if (s.sportCategory === "running") counts.running += 1;
      else if (s.sportCategory === "trail" || s.sportCategory === "hiking")
        counts.outdoor += 1;
      else if (s.sportCategory === "hyrox") counts.hyrox += 1;
      else if (s.sportCategory === "wellness") counts.wellness += 1;
    }
    return counts;
  }, [pillarScopedUpcoming]);

  const enrichedFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = upcomingOpenSessions
      .map((session) => ({
        session,
        displayIso: getEffectiveSessionStart(session, mountNowMs),
      }))
      .filter(({ session }) => matchesCoreAreaTab(session.sportCategory, areaTab))
      .filter(({ session }) =>
        pillarFilter === "all" ? true : session.pillar === pillarFilter
      )
      .filter(({ session }) =>
        matchesRegionGroup(session.region, session.locationName, regionFilter)
      )
      .filter(({ session }) =>
        scheduleFilter === "all" ? true : session.scheduleType === scheduleFilter
      )
      .filter(({ displayIso }) => matchesTimeSlot(displayIso, timeFilter))
      .filter(({ session }) => {
        if (priceFilter === "all") return true;
        return session.pricingType === priceFilter;
      })
      .filter(({ session }) => {
        if (!q) return true;
        const host = getHostById(session.hostId);
        return (
          session.title.toLowerCase().includes(q) ||
          session.subtitle.toLowerCase().includes(q) ||
          session.region.toLowerCase().includes(q) ||
          session.locationName.toLowerCase().includes(q) ||
          (host?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .map(({ session, displayIso }) => {
        const coords = getSessionCoords(session);
        const distKm = userPos
          ? haversineKm(userPos.lat, userPos.lng, coords.lat, coords.lng)
          : null;
        return { session, displayIso, coords, distKm };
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
      return a.displayIso.localeCompare(b.displayIso);
    });
  }, [
    upcomingOpenSessions,
    mountNowMs,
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

  const filteredPastSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pastSingleOpenSessions
      .filter((session) => matchesCoreAreaTab(session.sportCategory, areaTab))
      .filter((session) =>
        pillarFilter === "all" ? true : session.pillar === pillarFilter
      )
      .filter((session) =>
        matchesRegionGroup(session.region, session.locationName, regionFilter)
      )
      .filter((session) =>
        scheduleFilter === "all" ? true : session.scheduleType === scheduleFilter
      )
      .filter((session) => matchesTimeSlot(session.startsAt, timeFilter))
      .filter((session) => {
        if (priceFilter === "all") return true;
        return session.pricingType === priceFilter;
      })
      .filter((session) => {
        if (!q) return true;
        const host = getHostById(session.hostId);
        return (
          session.title.toLowerCase().includes(q) ||
          session.subtitle.toLowerCase().includes(q) ||
          session.region.toLowerCase().includes(q) ||
          session.locationName.toLowerCase().includes(q) ||
          (host?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  }, [
    pastSingleOpenSessions,
    areaTab,
    pillarFilter,
    regionFilter,
    scheduleFilter,
    timeFilter,
    priceFilter,
    query,
    getHostById,
  ]);

  const dateGroups = useMemo(
    () => groupByDate(enrichedFiltered, mountNowMs),
    [enrichedFiltered, mountNowMs]
  );

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      showToast(
        "이 브라우저는 위치 조회를 지원하지 않습니다. 지도 상단 거점 바를 이용해 보세요.",
        "dark"
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSortMode("distance");
        setActiveHub("");
        setLocating(false);
        showToast("내 위치 기준 가까운 순으로 정렬했습니다.", "dark");
      },
      () => {
        setLocating(false);
        setActiveHub("all");
        showToast(
          "위치 권한이 허용되지 않아 서울 핵심 거점으로 안내합니다.",
          "dark"
        );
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
    if (sessionId && isDesktop) {
      const rowEl = document.getElementById(`session-row-${sessionId}`);
      rowEl?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const activeFilterCount =
    (regionFilter !== "all" ? 1 : 0) +
    (scheduleFilter !== "all" ? 1 : 0) +
    (timeFilter !== "all" ? 1 : 0) +
    (priceFilter !== "all" ? 1 : 0) +
    (sortMode !== "soonest" ? 1 : 0);

  const activeChips: Array<{ id: string; label: string; clear: () => void }> = [];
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
    <section id="discover" className="scroll-mt-20 space-y-6">
      {/* ============================================================ */}
      {/* 1. 3-PILLAR PRIMARY SWITCHER + ARCHITECTURAL CONTROL BAR     */}
      {/* ============================================================ */}
      <div className="space-y-3 border-b border-[#E6E5E0] pb-3.5">
        {/* Top Priority: Event · Crew · Class 3-Pillar Segment Switcher */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="세션 유형 3대 축"
            data-testid="pillar-switcher"
            className="inline-flex w-full sm:w-auto items-center rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-1 gap-1"
          >
            {PILLAR_FILTERS.map((pf) => {
              const active = pillarFilter === pf.id;
              return (
                <button
                  key={pf.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`pillar-tab-${pf.id}`}
                  onClick={() => setPillarFilter(pf.id)}
                  className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-[4px] px-3.5 py-1.5 text-[12.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                    active
                      ? "bg-[#0E0F10] font-bold text-white"
                      : "font-semibold text-[#5A5D62] hover:text-[#0E0F10]"
                  }`}
                >
                  {active && pf.id !== "all" && (
                    <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                  )}
                  <span>{pf.label}</span>
                  <span
                    className={`font-grotesk text-[11px] tabular-nums ${
                      active ? "text-white/75" : "text-[#8E9298]"
                    }`}
                  >
                    {pillarCounts[pf.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {pillarFilter !== "all" && (
            <p
              data-testid="pillar-editorial-subtitle"
              className="text-[12.5px] font-medium text-[#5A5D62] break-keep"
            >
              {PILLAR_SUBTITLES[pillarFilter]}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: 4 Core Area Tabs with Subtle Tabular Counts */}
          <div
            role="tablist"
            aria-label="핵심 종목 필터"
            className="flex items-center gap-6 overflow-x-auto no-scrollbar scroll-fade-x"
          >
            {CORE_AREA_TABS.map((tab) => {
              const active = areaTab === tab.id;
              const count = areaCounts[tab.id];
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`area-tab-${tab.id}`}
                  onClick={() => setAreaTab(tab.id)}
                  className={`relative inline-flex min-h-[40px] shrink-0 items-center gap-1.5 pb-1.5 text-[14px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] rounded-[4px] ${
                    active
                      ? "font-bold text-[#0E0F10]"
                      : count === 0
                        ? "font-medium text-[#B8BBC0] hover:text-[#5A5D62]"
                        : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-grotesk text-[11px] font-semibold tabular-nums ${
                      active
                        ? "text-[#0E0F10]"
                        : count === 0
                          ? "text-[#C5C7CC]"
                          : "text-[#8E9298]"
                    }`}
                  >
                    {count}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 right-0 h-[2px] bg-[#0E0F10] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] origin-left ${
                      active ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Right: Sharp h-9 Matte Stone Search + GPS + Filter */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-56 sm:flex-none">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E9298]"
              />
              <input
                type="search"
                name="session-search"
                autoComplete="off"
                aria-label="지역, 호스트, 코스 검색"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="지역, 호스트, 코스 검색…"
                className="h-9 w-full rounded-[6px] border border-transparent bg-[#F5F4F0] pl-8.5 pr-3 text-[12.5px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors duration-150 focus:border-[#0E0F10] focus:bg-white focus-visible:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locating}
              aria-label="내 위치 기준 가까운 세션 찾기"
              className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[6px] border px-3 text-[12px] font-semibold transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] disabled:opacity-60 ${
                userPos
                  ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                  : "border-[#DCDAD3] bg-white text-[#0E0F10] hover:border-[#0E0F10]"
              }`}
            >
              {locating ? (
                <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LocateFixed aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">내 위치</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-expanded={drawerOpen}
              className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[6px] border px-3.5 text-[12px] font-semibold transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                drawerOpen || activeFilterCount > 0
                  ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                  : "border-[#DCDAD3] bg-white text-[#0E0F10] hover:border-[#0E0F10]"
              }`}
            >
              <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
              <span>필터</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-[4px] bg-[#E8451E] px-1 font-grotesk text-[10px] font-bold tabular-nums text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Architectural Filter Drawer */}
        {drawerOpen && (
          <div className="rounded-[8px] border border-[#DCDAD3] bg-[#F5F4F0]/55 p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5A5D62]">
                <MapPin aria-hidden="true" className="h-3 w-3" /> 거점
              </span>
              {REGION_GROUPS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setRegionFilter(r.id);
                    setActiveHub(r.id);
                  }}
                  className={`min-h-[30px] rounded-[4px] border px-2.5 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                    regionFilter === r.id
                      ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                      : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5A5D62]">
                <Clock aria-hidden="true" className="h-3 w-3" /> 시간대
              </span>
              {TIME_FILTERS.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeFilter(tf.id)}
                  className={`min-h-[30px] rounded-[4px] border px-2.5 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                    timeFilter === tf.id
                      ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                      : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 text-[11.5px] font-semibold text-[#5A5D62]">가격</span>
              {PRICE_FILTERS.map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPriceFilter(pf.id)}
                  className={`min-h-[30px] rounded-[4px] border px-2.5 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                    priceFilter === pf.id
                      ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                      : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E5E0] pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="w-16 shrink-0 text-[11.5px] font-semibold text-[#5A5D62]">주기</span>
                {SCHEDULE_FILTERS.map((sf) => (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => setScheduleFilter(sf.id)}
                    className={`inline-flex min-h-[30px] items-center gap-1 rounded-[4px] border px-2.5 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                      scheduleFilter === sf.id
                        ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                        : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                    }`}
                  >
                    {sf.id === "regular" && (
                      <Repeat aria-hidden="true" className="h-3 w-3" />
                    )}
                    {sf.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="explorer-sort-select"
                  className="text-[11.5px] font-semibold text-[#5A5D62]"
                >
                  정렬
                </label>
                <select
                  id="explorer-sort-select"
                  value={sortMode}
                  onChange={(e) => {
                    const next = e.target.value as SortMode;
                    if (next === "distance" && !userPos) {
                      handleLocateMe();
                      return;
                    }
                    setSortMode(next);
                  }}
                  className="h-8 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 text-[12px] font-semibold text-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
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

        {/* Active Removable Filter Tags */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={chip.clear}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2.5 py-1 text-[11.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
              >
                <span>{chip.label}</span>
                <X aria-hidden="true" className="h-3 w-3 text-[#5A5D62]" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetAll}
              className="rounded-[4px] px-2 py-1 text-[11.5px] font-semibold text-[#5A5D62] underline-offset-4 hover:text-[#0E0F10] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
            >
              초기화
            </button>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 2. MOBILE-ONLY MAP VIEW (Single Mount — Zero Duplicate Pins) */}
      {/* ============================================================ */}
      {isDesktop === false && mobileMode === "map" && (
        <div className="lg:hidden">
          <UnifiedMapPane
            items={enrichedFiltered}
            hoveredId={hoveredId}
            selectedId={selectedId}
            onHoverPin={setHoveredId}
            onSelectPin={handleSelectPin}
            userPos={userPos}
            locating={locating}
            onLocateMe={handleLocateMe}
            activeHub={activeHub}
            onHubJump={handleHubJump}
            heightClassName="h-[calc(100dvh-455px)] min-h-[340px] max-h-[390px]"
          />
        </div>
      )}

      {/* ============================================================ */}
      {/* 3. SWISS TRACK FEED (7 Cols) + POSITRON VECTOR MAP (5 Cols)  */}
      {/* ============================================================ */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 lg:gap-10 ${
          isDesktop === false && mobileMode === "map" ? "hidden" : ""
        }`}
      >
        {/* LEFT 7 COLS: Sticker-Free Large 4:3 Photography + Swiss Typography */}
        <div className="min-w-0 lg:col-span-7 space-y-8 pb-20 lg:pb-0">
          {loadingLive && enrichedFiltered.length === 0 ? (
            <div className="divide-y divide-[#E6E5E0]">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 py-4">
                  <div className="h-[87px] w-[116px] sm:h-[126px] sm:w-[168px] shrink-0 animate-pulse rounded-[6px] bg-[#F5F4F0]" />
                  <div className="flex-1 space-y-2.5">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-[#F5F4F0]" />
                    <div className="h-5 w-3/4 animate-pulse rounded bg-[#F5F4F0]" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-[#F5F4F0]" />
                  </div>
                </div>
              ))}
            </div>
          ) : enrichedFiltered.length === 0 ? (
            <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] p-12 text-center">
              <p className="font-display text-[16px] font-bold text-[#0E0F10]">
                선택한 조건의 오픈 세션이 아직 없습니다.
              </p>
              <p className="mt-1 text-[13px] text-[#5A5D62]">
                필터를 완화하거나 이 지역의 첫 세션을 직접 열어보세요.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={resetAll}
                  className="h-9 rounded-[6px] border border-[#DCDAD3] bg-white px-4 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                >
                  필터 초기화
                </button>
                <Link
                  href="/studio/new"
                  className="inline-flex h-9 items-center rounded-[6px] bg-[#0E0F10] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                >
                  세션 열기
                </Link>
              </div>
            </div>
          ) : (
            dateGroups.map((group, idx) => (
              <div key={group.key}>
                {/* Swiss Race-Sheet Date Anchor Header */}
                <div className="flex items-baseline justify-between border-b border-[#E6E5E0] pb-2">
                  <div className="flex items-center gap-2">
                    {group.isToday && (
                      <span
                        aria-hidden="true"
                        className="inline-block h-[6px] w-[6px] shrink-0 bg-[#E8451E]"
                      />
                    )}
                    <h2 className="font-display text-[15px] font-bold tracking-[-0.02em] text-[#0E0F10]">
                      {group.datePrimary}
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] tabular-nums text-[#8E9298]">
                    {group.dateCode}
                  </span>
                </div>

                {/* Editorial Rows (Pure Surface Shift on Hover, Zero Box-in-Box) */}
                <div>
                  {group.items.map(({ session, displayIso, distKm }, rowIdx) => {
                    const host = getHostById(session.hostId);
                    const counts = getSessionCounts(session.id);
                    const occupied = counts.confirmed + counts.pending;
                    const spotsLeft = counts.spotsLeft;
                    const specStamp = getSessionSpecStamp(session);
                    const isSelected = selectedId === session.id;
                    const isSponsored =
                      session.isSponsored || session.pricingType === "sponsor";
                    const microTag = isSponsored
                      ? "BRAND"
                      : PILLAR_CONFIG[session.pillar].label;
                    const timeText = (
                      session.recurrenceLabel || formatTimeOnly(displayIso)
                    )
                      .replace(/\s*·\s*상시\s*운영/g, "")
                      .trim();
                    const shortLocationName = session.locationName
                      .replace(/\s*\([^)]*\)\s*/g, " ")
                      .trim();
                    const isAboveFold = idx === 0 || (idx === 1 && rowIdx < 2);
                    const minTierPrice =
                      session.pillar === "class" &&
                      session.ticketTiers &&
                      session.ticketTiers.length > 0
                        ? Math.min(...session.ticketTiers.map((t) => t.priceKrw))
                        : null;
                    const priceText =
                      minTierPrice !== null && session.pricingType === "paid"
                        ? `${minTierPrice.toLocaleString("ko-KR")}원~`
                        : formatPriceLabel(session.pricingType, session.priceKrw);
                    const isPaymentUpcoming =
                      !pgActive &&
                      (session.pricingType === "paid" ||
                        session.pricingType === "deposit") &&
                      (minTierPrice !== null ? minTierPrice > 0 : session.priceKrw > 0);
                    const primaryCredential = host?.coachCredentials?.[0] ?? "";
                    const pillarMetaLine =
                      session.pillar === "crew"
                        ? [
                            session.visibility === "members_only"
                              ? "정회원 전용"
                              : "게스트 환영",
                            host?.homeRegion || shortLocationName,
                          ]
                            .filter(Boolean)
                            .join(" · ")
                        : session.pillar === "class"
                          ? [
                              primaryCredential,
                              session.scheduleType === "regular"
                                ? "정기 커리큘럼"
                                : `${session.durationMin}분 클래스`,
                            ]
                              .filter(Boolean)
                              .join(" · ")
                          : null;

                    return (
                      <div key={session.id} id={`session-row-${session.id}`}>
                        <Link
                          href={`/s/${session.slug}`}
                          data-testid="editorial-session-row"
                          onMouseEnter={() => setHoveredId(session.id)}
                          onMouseLeave={() =>
                            setHoveredId((prev) =>
                              prev === session.id ? null : prev
                            )
                          }
                          onFocus={() => setHoveredId(session.id)}
                          onBlur={() =>
                            setHoveredId((prev) =>
                              prev === session.id ? null : prev
                            )
                          }
                          className={`group -mx-3 flex items-start sm:items-center gap-3.5 sm:gap-5 border-b border-[#E6E5E0] px-3 py-4 sm:py-5 rounded-[6px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                            isSelected
                              ? "bg-[#F5F4F0] ring-1 ring-[#0E0F10]"
                              : "hover:bg-[#F5F4F0]/75"
                          }`}
                        >
                          {/* Left: Clean Sticker-Free Large 4:3 Athletic Photography */}
                          <div className="h-[87px] w-[116px] sm:h-[126px] sm:w-[168px] shrink-0 overflow-hidden rounded-[6px] bg-[#EEEDE8]">
                            <img
                              src={session.posterUrl}
                              alt={session.title}
                              width={168}
                              height={126}
                              loading={isAboveFold ? "eager" : "lazy"}
                              className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                            />
                          </div>

                          {/* Center: Clean Swiss Typographic Hierarchy */}
                          <div className="min-w-0 flex-1 space-y-1.5">
                            {/* Line 1: Time + Spec + Category (Never truncate 이벤트/크루/클래스 on 390px) */}
                            <div className="flex items-baseline justify-between gap-2">
                              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                <span className="shrink-0 whitespace-nowrap font-grotesk text-[12.5px] font-bold tabular-nums text-[#0E0F10]">
                                  {timeText}
                                </span>
                                {specStamp && (
                                  <span className="hidden sm:inline shrink-0 whitespace-nowrap font-mono text-[11px] tabular-nums text-[#5A5D62]">
                                    {specStamp}
                                  </span>
                                )}
                                <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[#5A5D62]">
                                  {microTag}
                                </span>
                              </div>
                              {spotsLeft > 0 && spotsLeft <= 4 && (
                                <span className="sm:hidden shrink-0 whitespace-nowrap font-grotesk text-[11px] font-bold tabular-nums text-[#E8451E]">
                                  잔여 {spotsLeft}석
                                </span>
                              )}
                            </div>

                            {/* Line 2: Title */}
                            <h3 className="font-display text-[15.5px] sm:text-[18px] font-bold leading-[1.3] tracking-[-0.025em] text-[#0E0F10] break-keep line-clamp-2 transition-colors group-hover:text-[#0E0F10]">
                              {session.title}
                            </h3>

                            {/* Line 3: Pillar-Tailored Meta (Event: Venue / Crew: Access+Hub / Class: Coach Credential+Format) */}
                            <div className="flex items-center gap-1.5 min-w-0 text-[12.5px] text-[#5A5D62]">
                              {pillarMetaLine ? (
                                <span className="truncate font-medium text-[#5A5D62]">
                                  {pillarMetaLine}
                                </span>
                              ) : (
                                <>
                                  <span className="truncate sm:hidden">
                                    {shortLocationName}
                                  </span>
                                  <span className="hidden truncate sm:inline">
                                    {session.locationName}
                                  </span>
                                </>
                              )}
                              {distKm !== null && (
                                <>
                                  <span aria-hidden="true" className="shrink-0 text-[#DCDAD3]">
                                    ·
                                  </span>
                                  <span className="shrink-0 font-grotesk text-[12px] font-semibold tabular-nums text-[#0E0F10]">
                                    {formatDistanceKm(distKm)}
                                  </span>
                                </>
                              )}
                            </div>

                            {/* Line 4: Host + Mobile Price & Upcoming Badge */}
                            <div className="flex items-center justify-between gap-2 text-[12px] text-[#8E9298]">
                              <span className="inline-flex min-w-0 items-center gap-1 font-medium">
                                <span className="truncate">
                                  {host?.name ?? "호스트"}
                                </span>
                                {host?.isVerified && (
                                  <BadgeCheck
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5 shrink-0 text-[#5A5D62]"
                                  />
                                )}
                              </span>
                              <span className="sm:hidden inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                                <span className="font-display text-[13px] font-bold tabular-nums text-[#0E0F10]">
                                  {priceText}
                                </span>
                                {isPaymentUpcoming && (
                                  <span className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#5A5D62]">
                                    오픈 예정
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>

                          {/* Right: Pure Typographic Price & Status (Zero Gray Pill!) */}
                          <div className="hidden sm:flex shrink-0 flex-col items-end justify-between self-stretch py-1 pl-2">
                            <div className="flex items-center gap-1.5">
                              <span className="whitespace-nowrap font-display text-[15.5px] font-bold tabular-nums text-[#0E0F10]">
                                {priceText}
                              </span>
                              {isPaymentUpcoming && (
                                <span
                                  data-testid="payment-upcoming-badge"
                                  className="whitespace-nowrap rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5A5D62]"
                                >
                                  오픈 예정
                                </span>
                              )}
                            </div>

                            <span
                              className={`whitespace-nowrap text-[11.5px] tabular-nums ${
                                spotsLeft > 0 && spotsLeft <= 4
                                  ? "font-bold text-[#E8451E]"
                                  : spotsLeft === 0 || occupied > 0
                                    ? "font-medium text-[#5A5D62]"
                                    : "font-medium text-[#8E9298]"
                              }`}
                            >
                              {spotsLeft > 0 && spotsLeft <= 4
                                ? `잔여 ${spotsLeft}석`
                                : spotsLeft === 0
                                  ? "대기 가능"
                                  : occupied > 0
                                    ? `${occupied}명 참여`
                                    : "모집 중"}
                            </span>
                          </div>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}

          {/* Collapsible Past Single Sessions Archive (Hidden by Default) */}
          {filteredPastSessions.length > 0 && (
            <div className="border-t border-[#E6E5E0] pt-5">
              <button
                type="button"
                data-testid="past-sessions-toggle"
                aria-expanded={showPastSessions}
                onClick={() => setShowPastSessions((v) => !v)}
                className="inline-flex items-center gap-2 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2 text-[12.5px] font-semibold text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
              >
                <span className="tabular-nums">
                  지난 세션 보기 ({filteredPastSessions.length})
                </span>
                {showPastSessions ? (
                  <ChevronUp aria-hidden="true" className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" />
                )}
              </button>

              {showPastSessions && (
                <div className="mt-4 divide-y divide-[#E6E5E0] border-t border-[#E6E5E0]">
                  {filteredPastSessions.map((session) => {
                    const host = getHostById(session.hostId);
                    const microTag = PILLAR_CONFIG[session.pillar].label;
                    return (
                      <Link
                        key={session.id}
                        href={`/s/${session.slug}`}
                        className="group -mx-3 flex items-center gap-3.5 sm:gap-5 rounded-[6px] px-3 py-3.5 opacity-75 transition hover:bg-[#F5F4F0]/75 hover:opacity-100"
                      >
                        <div className="h-[72px] w-[96px] sm:h-[84px] sm:w-[112px] shrink-0 overflow-hidden rounded-[6px] bg-[#EEEDE8] grayscale-[30%]">
                          <img
                            src={session.posterUrl}
                            alt={session.title}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                            <span className="shrink-0 whitespace-nowrap rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5A5D62]">
                              종료
                            </span>
                            <span className="shrink-0 whitespace-nowrap font-grotesk font-semibold tabular-nums text-[#5A5D62]">
                              {formatDateShort(session.startsAt)} {formatTimeOnly(session.startsAt)}
                            </span>
                            <span className="shrink-0 whitespace-nowrap text-[#8E9298]">
                              {microTag}
                            </span>
                          </div>
                          <p className="font-display text-[14.5px] sm:text-[15.5px] font-bold text-[#0E0F10] line-clamp-1 break-keep">
                            {session.title}
                          </p>
                          <p className="truncate text-[12px] text-[#8E9298]">
                            {session.locationName} · {host?.name ?? "호스트"}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT 5 COLS: Sticky Positron Monochrome Vector Map (Desktop ONLY) */}
        {isDesktop === true && !mapExpanded && (
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-[84px]">
              <UnifiedMapPane
                items={enrichedFiltered}
                hoveredId={hoveredId}
                selectedId={selectedId}
                onHoverPin={setHoveredId}
                onSelectPin={handleSelectPin}
                userPos={userPos}
                locating={locating}
                onLocateMe={handleLocateMe}
                activeHub={activeHub}
                onHubJump={handleHubJump}
                isExpanded={false}
                onToggleExpand={() => setMapExpanded(true)}
                heightClassName="h-[min(560px,calc(100vh-140px))] min-h-[440px]"
              />
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 4. EXPANDED WIDE MODAL MAP (Desktop Maximize2)               */}
      {/* ============================================================ */}
      {mapExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="서울 세션 전체 지도"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 sm:p-6 backdrop-blur-xs overscroll-contain"
          onClick={() => setMapExpanded(false)}
        >
          <div
            className="h-[84vh] min-h-[540px] w-full max-w-6xl"
            onClick={(e) => e.stopPropagation()}
          >
            <UnifiedMapPane
              items={enrichedFiltered}
              hoveredId={hoveredId}
              selectedId={selectedId}
              onHoverPin={setHoveredId}
              onSelectPin={handleSelectPin}
              userPos={userPos}
              locating={locating}
              onLocateMe={handleLocateMe}
              activeHub={activeHub}
              onHubJump={handleHubJump}
              isExpanded
              onToggleExpand={() => setMapExpanded(false)}
              heightClassName="h-full"
            />
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 5. MOBILE SHARP RECTANGULAR MAP/LIST TOGGLE BUTTON           */}
      {/* ============================================================ */}
      <button
        type="button"
        onClick={() => setMobileMode((m) => (m === "list" ? "map" : "list"))}
        data-testid="mobile-map-toggle"
        className="fixed bottom-[70px] left-1/2 z-30 inline-flex min-h-[38px] -translate-x-1/2 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12.5px] font-semibold text-white shadow-md transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] lg:hidden"
      >
        {mobileMode === "list" ? (
          <>
            <MapIcon aria-hidden="true" className="h-3.5 w-3.5" />
            <span>지도 보기</span>
          </>
        ) : (
          <>
            <List aria-hidden="true" className="h-3.5 w-3.5" />
            <span>목록 보기</span>
          </>
        )}
      </button>
    </section>
  );
}
