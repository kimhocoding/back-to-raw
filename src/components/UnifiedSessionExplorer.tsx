"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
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
  formatPriceLabel,
  formatTimeOnly,
  matchesTimeSlot,
} from "@/lib/format";
import {
  GeoCoords,
  formatDistanceKm,
  getSessionCoords,
  getSessionSpecStamp,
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

/**
 * Returns the upcoming effective ISO timestamp for display/sorting.
 * For regular recurring sessions whose stored timestamp has already passed,
 * automatically rolls forward in 7-day increments to the next matching weekday & time.
 */
function effectiveDate(s: SessionItem, nowMs: number): string {
  const raw = s.nextOccurrenceAt || s.startsAt;
  if (s.scheduleType !== "regular") return raw;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  let guard = 0;
  while (d.getTime() < nowMs && guard < 52) {
    d.setDate(d.getDate() + 7);
    guard += 1;
  }
  return d.toISOString();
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
    let datePrimary = `${m}월 ${day}일`;
    if (dKey === todayKey) {
      datePrimary = "오늘";
    } else if (dKey === tomorrowKey) {
      datePrimary = "내일";
    }

    if (!map.has(key)) {
      map.set(key, { key, datePrimary, dateCode, items: [] });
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

  const openSessions = useMemo(
    () =>
      sessions.filter(
        (s) => s.status === "open" && s.visibility !== "members_only"
      ),
    [sessions]
  );

  // Real-time counts per core sport tab
  const areaCounts = useMemo(() => {
    const counts: Record<CoreAreaTab, number> = {
      all: openSessions.length,
      running: 0,
      outdoor: 0,
      hyrox: 0,
      wellness: 0,
    };
    for (const s of openSessions) {
      if (s.sportCategory === "running") counts.running += 1;
      else if (s.sportCategory === "trail" || s.sportCategory === "hiking")
        counts.outdoor += 1;
      else if (s.sportCategory === "hyrox") counts.hyrox += 1;
      else if (s.sportCategory === "wellness") counts.wellness += 1;
    }
    return counts;
  }, [openSessions]);

  const enrichedFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = openSessions
      .map((session) => ({
        session,
        displayIso: effectiveDate(session, mountNowMs),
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
    openSessions,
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

  const dateGroups = useMemo(
    () => groupByDate(enrichedFiltered, mountNowMs),
    [enrichedFiltered, mountNowMs]
  );

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      showToast(
        "이 브라우저는 위치 조회를 지원하지 않습니다. 지도 상단 거점 칩을 이용해 보세요.",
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
        showToast("내 위치 기준 가까운 순으로 정렬했습니다!", "volt");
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
      {/* 1. UNIFIED 1-LINE CONTROL BAR (Live Counts + h-9 Alignment)  */}
      {/* ============================================================ */}
      <div className="space-y-3 border-b border-black/[0.08] pb-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: 4 Core Area Tabs with Subtle Live Tabular Counts */}
          <div
            role="tablist"
            aria-label="핵심 종목 필터"
            className="flex items-center gap-5 overflow-x-auto no-scrollbar scroll-fade-x"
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
                  className={`relative inline-flex min-h-[40px] shrink-0 items-center gap-1.5 pb-1.5 text-[14px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] rounded-sm ${
                    active
                      ? "font-extrabold text-[#111315]"
                      : "font-medium text-[#555960] hover:text-[#111315]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-grotesk text-[11px] font-bold tabular-nums transition-colors ${
                      active ? "text-[#111315]" : "text-[#767B84]"
                    }`}
                  >
                    {count}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-[#111315] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] origin-left ${
                      active ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Right: Pixel-Aligned h-9 Search + One-Click GPS + Single Filter Drawer Button */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-56 sm:flex-none">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6F747C]"
              />
              <input
                type="search"
                name="session-search"
                autoComplete="off"
                aria-label="지역, 호스트, 코스 검색"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="지역, 호스트, 코스 검색…"
                className="h-9 w-full rounded-full border border-black/[0.09] bg-white pl-8.5 pr-3 text-[12.5px] text-[#111315] placeholder:text-[#767B84] transition-[border-color,box-shadow] duration-150 focus:border-[#111315] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] focus-visible:ring-offset-1"
              />
            </div>

            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locating}
              aria-label="내 위치 기준 가까운 세션 찾기"
              className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 text-[12px] font-bold transition-[background-color,border-color,color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] focus-visible:ring-offset-1 disabled:opacity-60 ${
                userPos
                  ? "border-[#111315] bg-[#C8FF00] text-[#111315]"
                  : "border-black/[0.09] bg-white text-[#111315] hover:border-[#111315]"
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
              className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-[background-color,border-color,color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] focus-visible:ring-offset-1 ${
                drawerOpen || activeFilterCount > 0
                  ? "border-[#111315] bg-[#111315] text-[#C8FF00]"
                  : "border-black/[0.09] bg-white text-[#111315] hover:border-[#111315]"
              }`}
            >
              <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
              <span>필터</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C8FF00] px-1 font-grotesk text-[10px] font-extrabold tabular-nums text-[#111315]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Unified Filter Drawer */}
        {drawerOpen && (
          <div className="rounded-2xl border border-black/[0.08] bg-white p-4 space-y-3 shadow-[0_12px_32px_-16px_rgba(17,19,21,0.14)]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 text-[11.5px] font-bold text-[#555960]">유형</span>
              {PILLAR_FILTERS.map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPillarFilter(pf.id)}
                  className={`min-h-[32px] rounded-full px-3 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] ${
                    pillarFilter === pf.id
                      ? "bg-[#111315] text-[#C8FF00]"
                      : "border border-black/[0.08] bg-white text-[#555960] hover:border-black/25 hover:text-[#111315]"
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 inline-flex items-center gap-1 text-[11.5px] font-bold text-[#555960]">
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
                  className={`min-h-[32px] rounded-full px-3 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] ${
                    regionFilter === r.id
                      ? "bg-[#111315] text-[#C8FF00]"
                      : "border border-black/[0.08] bg-white text-[#555960] hover:border-black/25 hover:text-[#111315]"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 inline-flex items-center gap-1 text-[11.5px] font-bold text-[#555960]">
                <Clock aria-hidden="true" className="h-3 w-3" /> 시간대
              </span>
              {TIME_FILTERS.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeFilter(tf.id)}
                  className={`min-h-[32px] rounded-full px-3 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] ${
                    timeFilter === tf.id
                      ? "bg-[#111315] text-[#C8FF00]"
                      : "border border-black/[0.08] bg-white text-[#555960] hover:border-black/25 hover:text-[#111315]"
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 text-[11.5px] font-bold text-[#555960]">가격</span>
              {PRICE_FILTERS.map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPriceFilter(pf.id)}
                  className={`min-h-[32px] rounded-full px-3 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] ${
                    priceFilter === pf.id
                      ? "bg-[#111315] text-[#C8FF00]"
                      : "border border-black/[0.08] bg-white text-[#555960] hover:border-black/25 hover:text-[#111315]"
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="w-16 shrink-0 text-[11.5px] font-bold text-[#555960]">주기</span>
                {SCHEDULE_FILTERS.map((sf) => (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => setScheduleFilter(sf.id)}
                    className={`inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] ${
                      scheduleFilter === sf.id
                        ? "bg-[#111315] text-[#C8FF00]"
                        : "border border-black/[0.08] bg-white text-[#555960] hover:border-black/25 hover:text-[#111315]"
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
                  className="text-[11.5px] font-bold text-[#555960]"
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
                  className="h-8 rounded-full border border-black/[0.1] bg-[#F8F8F5] px-3 text-[12px] font-semibold text-[#111315] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]"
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
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-black/[0.06] px-2.5 py-1 text-[11.5px] font-semibold text-[#111315] transition-colors hover:bg-black/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]"
              >
                <span>{chip.label}</span>
                <X aria-hidden="true" className="h-3 w-3 text-[#555960]" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetAll}
              className="rounded-full px-2 py-1 text-[11.5px] font-semibold text-[#555960] hover:text-[#111315] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]"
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
            heightClassName="h-[calc(100dvh-425px)] min-h-[360px] max-h-[415px]"
          />
        </div>
      )}

      {/* ============================================================ */}
      {/* 3. ATHLETIC EDITORIAL FEED (7 Cols) + STICKY RADAR MAP (5)   */}
      {/* ============================================================ */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 lg:gap-8 ${
          isDesktop === false && mobileMode === "map" ? "hidden" : ""
        }`}
      >
        {/* LEFT 7 COLS: Back to Raw Race-Sheet Date Groups + 4:3 Editorial Photo Rows */}
        <div className="min-w-0 lg:col-span-7 space-y-7 pb-24 lg:pb-0">
          {loadingLive && enrichedFiltered.length === 0 ? (
            <div className="space-y-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 py-3">
                  <div className="h-[72px] w-[96px] sm:h-[96px] sm:w-[128px] shrink-0 animate-pulse rounded-xl bg-black/[0.06]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-black/[0.05]" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-black/[0.06]" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-black/[0.04]" />
                  </div>
                </div>
              ))}
            </div>
          ) : enrichedFiltered.length === 0 ? (
            <div className="rounded-2xl border border-black/[0.08] bg-white p-12 text-center">
              <p className="font-display text-[16px] font-extrabold text-[#111315]">
                선택한 조건의 오픈 세션이 아직 없습니다.
              </p>
              <p className="mt-1 text-[13px] text-[#555960]">
                필터를 완화하거나 이 지역의 첫 세션을 직접 열어보세요.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={resetAll}
                  className="min-h-[38px] rounded-full bg-black/[0.06] px-4 py-2 text-[13px] font-bold text-[#111315] transition-colors hover:bg-black/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]"
                >
                  필터 초기화
                </button>
                <Link
                  href="/studio/new"
                  className="inline-flex min-h-[38px] items-center rounded-full bg-[#111315] px-4 py-2 text-[13px] font-bold text-[#C8FF00] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]"
                >
                  세션 열기
                </Link>
              </div>
            </div>
          ) : (
            dateGroups.map((group, idx) => (
              <div key={group.key} className="space-y-1.5">
                {/* Sports Timetable Date Anchor Header */}
                <div className="flex items-center gap-2.5 pb-1.5">
                  <span
                    aria-hidden="true"
                    className={`h-4 w-1.5 shrink-0 rounded-full ${
                      idx === 0 ? "bg-[#C8FF00]" : "bg-[#111315]/20"
                    }`}
                  />
                  <h2 className="font-display text-[16px] font-extrabold tracking-[-0.025em] text-[#111315]">
                    {group.datePrimary}
                  </h2>
                  <span className="font-grotesk text-[12px] font-semibold uppercase tracking-wider tabular-nums text-[#6B7078]">
                    {group.dateCode}
                  </span>
                </div>

                {/* Editorial Rows on Canvas (Float to White on Hover) */}
                <div className="divide-y divide-black/[0.06]">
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
                      ? "BRAND SPONSOR"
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
                          className={`group -mx-2.5 flex items-center gap-3.5 sm:gap-4 rounded-2xl px-2.5 py-3.5 transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] ${
                            isSelected
                              ? "bg-white ring-1 ring-[#111315] shadow-[0_10px_28px_-14px_rgba(17,19,21,0.16)]"
                              : "hover:bg-white hover:shadow-[0_10px_28px_-14px_rgba(17,19,21,0.14)]"
                          }`}
                        >
                          {/* Left: 4:3 Wide Athletic Photo + Bottom-Left Spec Stamp */}
                          <div className="relative h-[72px] w-[96px] sm:h-[96px] sm:w-[128px] shrink-0 overflow-hidden rounded-xl bg-[#EAEAE4]">
                            <img
                              src={session.posterUrl}
                              alt={session.title}
                              width={128}
                              height={96}
                              loading={isAboveFold ? "eager" : "lazy"}
                              className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                            />
                            {specStamp && (
                              <span className="pointer-events-none absolute bottom-1.5 left-1.5 max-w-[90%] truncate rounded-md bg-[#111315]/82 px-1.5 py-0.5 font-grotesk text-[9.5px] sm:text-[10px] font-bold tracking-[0.02em] tabular-nums text-white backdrop-blur-sm">
                                {specStamp}
                              </span>
                            )}
                          </div>

                          {/* Center: Kinetic Info Stack */}
                          <div className="min-w-0 flex-1 space-y-1">
                            {/* Line 1: Time + Micro Tag + Urgency (+ Mobile Inline Price Pill) */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 flex-nowrap items-center gap-x-1.5 overflow-hidden text-[11.5px] sm:text-[12px]">
                                <span className="shrink-0 whitespace-nowrap font-grotesk font-bold tabular-nums text-[#111315]">
                                  {timeText}
                                </span>
                                <span aria-hidden="true" className="shrink-0 text-black/25">
                                  ·
                                </span>
                                <span
                                  className={`truncate font-semibold ${
                                    isSponsored
                                      ? "font-grotesk text-[11px] font-bold tracking-tight text-[#111315]"
                                      : "text-[#555960]"
                                  }`}
                                >
                                  {microTag}
                                </span>
                                {spotsLeft > 0 && spotsLeft <= 4 && (
                                  <>
                                    <span aria-hidden="true" className="shrink-0 text-black/25">
                                      ·
                                    </span>
                                    <span className="shrink-0 whitespace-nowrap font-bold tabular-nums text-[#D9381A]">
                                      잔여 {spotsLeft}석
                                    </span>
                                  </>
                                )}
                              </div>
                              <span
                                className={`sm:hidden shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 font-display text-[10.5px] font-extrabold tabular-nums text-[#111315] transition-colors duration-150 ${
                                  isSelected ? "bg-[#C8FF00]" : "bg-black/[0.06]"
                                }`}
                              >
                                {formatPriceLabel(
                                  session.pricingType,
                                  session.priceKrw
                                )}
                              </span>
                            </div>

                            {/* Line 2: Title */}
                            <h3 className="font-display text-[14.5px] sm:text-[17px] font-extrabold leading-[1.3] tracking-[-0.025em] text-[#111315] line-clamp-2">
                              {session.title}
                            </h3>

                            {/* Line 3: Host + Venue + GPS Distance */}
                            <div className="flex items-center gap-1 min-w-0 text-[11.5px] sm:text-[12px] text-[#555960]">
                              <span className="inline-flex shrink-0 max-w-[100px] sm:max-w-[140px] items-center gap-0.5 font-semibold text-[#3B3F46]">
                                <span className="truncate">
                                  {host?.name ?? "호스트"}
                                </span>
                                {host?.isVerified && (
                                  <BadgeCheck
                                    aria-hidden="true"
                                    className="h-3 w-3 shrink-0 text-[#3B82F6]"
                                  />
                                )}
                              </span>
                              <span aria-hidden="true" className="shrink-0 text-black/25">
                                ·
                              </span>
                              <span className="truncate sm:hidden">
                                {shortLocationName}
                              </span>
                              <span className="hidden truncate sm:inline">
                                {session.locationName}
                              </span>
                              {distKm !== null && (
                                <>
                                  <span aria-hidden="true" className="shrink-0 text-black/25">
                                    ·
                                  </span>
                                  <span className="shrink-0 font-grotesk font-bold tabular-nums text-[#111315]">
                                    {formatDistanceKm(distKm)}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Right: Desktop Price Pill + Status & Hover Arrow */}
                          <div className="hidden sm:flex shrink-0 flex-col items-end justify-between self-stretch py-0.5">
                            <span
                              className={`whitespace-nowrap rounded-full px-2.5 py-1 font-display text-[12px] font-extrabold tabular-nums text-[#111315] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                isSelected
                                  ? "bg-[#C8FF00]"
                                  : "bg-black/[0.05] group-hover:bg-[#C8FF00]"
                              }`}
                            >
                              {formatPriceLabel(
                                session.pricingType,
                                session.priceKrw
                              )}
                            </span>

                            <div className="flex items-center gap-1 text-[11px] font-semibold tabular-nums text-[#6B7078]">
                              <span className="whitespace-nowrap">
                                {spotsLeft === 0
                                  ? "대기 가능"
                                  : occupied > 0
                                    ? `${occupied}명 참여`
                                    : "모집 중"}
                              </span>
                              <ArrowRight
                                aria-hidden="true"
                                className="h-3 w-3 -translate-x-1 text-[#111315] opacity-0 transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:opacity-100"
                              />
                            </div>
                          </div>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* RIGHT 5 COLS: Sticky Live Vector Radar Map (Desktop ONLY — Single Mount!) */}
        {isDesktop === true && !mapExpanded && (
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-[76px]">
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
      {/* 4. EXPANDED WIDE MODAL RADAR MAP (Desktop Maximize2 Button)  */}
      {/* ============================================================ */}
      {mapExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="서울 세션 전체 지도"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 sm:p-6 backdrop-blur-sm overscroll-contain"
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
      {/* 5. MOBILE AIRBNB-STYLE SINGLE FLOATING MAP/LIST TOGGLE PILL  */}
      {/* ============================================================ */}
      <button
        type="button"
        onClick={() => setMobileMode((m) => (m === "list" ? "map" : "list"))}
        data-testid="mobile-map-toggle"
        className="fixed bottom-[78px] left-1/2 z-30 inline-flex min-h-[40px] -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#111315] px-4.5 py-2 text-[12.5px] font-extrabold text-white shadow-[0_12px_32px_-6px_rgba(17,19,21,0.45)] ring-1 ring-white/15 transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8FF00] lg:hidden"
      >
        {mobileMode === "list" ? (
          <>
            <MapIcon aria-hidden="true" className="h-4 w-4 text-[#C8FF00]" />
            <span>지도 보기</span>
          </>
        ) : (
          <>
            <List aria-hidden="true" className="h-4 w-4 text-[#C8FF00]" />
            <span>목록 보기</span>
          </>
        )}
      </button>
    </section>
  );
}
