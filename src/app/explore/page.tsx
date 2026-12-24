"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useApp } from "@/lib/store";
import {
  ExploreSpatialMap,
  MapBounds,
} from "@/components/ExploreSpatialMap";
import { PillarIcon } from "@/components/PineIcons";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";
import {
  DEFAULT_MAP_CENTER,
  formatDistanceKm,
  GeoCoords,
  getSessionCoords,
  getShortSpotName,
  haversineKm,
} from "@/lib/geo";
import {
  getPillarConfig,
  getPillarForCategory,
  HostProfile,
  SessionItem,
  SPORT_META_CONFIG,
  WELLNESS_PILLARS,
  WellnessPillarId,
} from "@/lib/types";
import {
  formatPriceLabel,
  formatSessionDate,
  formatTimeOnly,
  getEffectiveSessionStart,
  isPastSingleSession,
} from "@/lib/format";

const WEEKDAYS_FULL = [
  "일요일",
  "월요일",
  "화요일",
  "수요일",
  "목요일",
  "금요일",
  "토요일",
];
const WEEKDAYS_SHORT = ["일", "월", "화", "수", "목", "금", "토"];

type SortMode = "soon" | "nearest";

interface DateGroup {
  key: string;
  dateNum: string;
  weekdayFull: string;
  relativeTag: string;
  mobileHeader: string;
  isToday: boolean;
  items: SessionItem[];
}

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function groupSessionsByDate(list: SessionItem[], nowMs: number): DateGroup[] {
  const today = new Date(nowMs);
  today.setHours(0, 0, 0, 0);
  const todayMs = today.getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  const map = new Map<string, DateGroup>();

  for (const s of list) {
    const iso = getEffectiveSessionStart(s, nowMs);
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) continue;

    const key = toLocalDateKey(d);
    let group = map.get(key);
    if (!group) {
      const groupDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const diffDays = Math.round((groupDay.getTime() - todayMs) / dayMs);
      const isToday = diffDays === 0;
      const isTomorrow = diffDays === 1;
      const isThisWeek = diffDays >= 2 && diffDays <= 6;

      const m = d.getMonth() + 1;
      const day = d.getDate();
      const dateNum = `${String(m).padStart(2, "0")}.${String(day).padStart(
        2,
        "0"
      )}`;
      const weekdayFull = WEEKDAYS_FULL[d.getDay()];
      const weekdayShort = WEEKDAYS_SHORT[d.getDay()];

      const relativeTag = isToday
        ? "오늘"
        : isTomorrow
          ? "내일"
          : isThisWeek
            ? "이번 주"
            : "";

      const baseMobile = `${m}월 ${day}일 (${weekdayShort})`;
      const mobileHeader =
        isToday || isTomorrow ? `${relativeTag} · ${baseMobile}` : baseMobile;

      group = {
        key,
        dateNum,
        weekdayFull,
        relativeTag,
        mobileHeader,
        isToday,
        items: [],
      };
      map.set(key, group);
    }
    group.items.push(s);
  }

  return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
}

function formatCompactDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return formatTimeOnly(iso);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const wd = WEEKDAYS_SHORT[d.getDay()];
  return `${m}.${day} (${wd}) ${formatTimeOnly(iso)}`;
}

function ExploreSessionCard({
  session,
  host,
  confirmedCount,
  spotsLeft,
  nowMs,
  distanceKm,
  isActive,
  showDateInMeta,
  onHover,
}: {
  session: SessionItem;
  host?: HostProfile;
  confirmedCount: number;
  spotsLeft: number;
  nowMs: number;
  distanceKm: number | null;
  isActive: boolean;
  showDateInMeta: boolean;
  onHover: (id: string) => void;
}) {
  const pillar = getPillarConfig(getPillarForCategory(session.sportCategory));
  const effectiveStart = getEffectiveSessionStart(session, nowMs);
  const timeLabel = showDateInMeta
    ? formatCompactDateTime(effectiveStart)
    : formatTimeOnly(effectiveStart);
  const priceLabel = formatPriceLabel(session.pricingType, session.priceKrw);
  const isUrgent = spotsLeft > 0 && spotsLeft <= 4;
  const isFull = spotsLeft <= 0;
  const fillRatio =
    session.capacity > 0
      ? Math.min(100, Math.round((confirmedCount / session.capacity) * 100))
      : 0;

  return (
    <Link
      href={`/s/${encodeURIComponent(session.slug)}`}
      data-testid={`explore-card-${session.id}`}
      onMouseEnter={() => onHover(session.id)}
      onFocus={() => onHover(session.id)}
      className={`group flex items-center justify-between gap-3.5 rounded-[18px] bg-white p-3.5 transition-[border-color,box-shadow,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] sm:gap-5 sm:p-4 ${
        isActive
          ? "border-[1.5px] border-[#1B4332] shadow-[0_14px_28px_-16px_rgba(27,67,50,0.22)]"
          : "border border-[#121F18]/[0.08] shadow-[0_10px_24px_-18px_rgba(18,31,24,0.12)] hover:border-[#1B4332]/40"
      }`}
    >
      {/* Left 4-Row Info */}
      <div className="min-w-0 flex-1 space-y-1.5">
        {/* Row 1: Time + Distance Pine Mist Chip + Pillar */}
        <div className="flex flex-wrap items-center gap-2 text-[12px] tabular-nums">
          <span className="font-grotesk font-bold text-[#121F18]">
            {timeLabel}
          </span>
          {distanceKm !== null && (
            <span className="inline-flex items-center rounded-full bg-[#EEF4F0] px-2 py-0.5 font-grotesk text-[11px] font-bold text-[#1B4332]">
              {formatDistanceKm(distanceKm)}
            </span>
          )}
          <span className="font-jakarta text-[11px] font-bold tracking-[0.02em] text-[#2D6A4F]">
            {pillar.number} {pillar.en}
          </span>
        </div>

        {/* Row 2: Title */}
        <h3 className="line-clamp-2 text-[15.5px] font-bold leading-snug tracking-[-0.025em] text-[#121F18] break-keep transition-colors group-hover:text-[#1B4332] sm:text-[16px]">
          {session.title}
        </h3>

        {/* Row 3: Host · Location */}
        <p className="truncate text-[12px] text-[#53635A] sm:text-[12.5px]">
          <span className="font-medium">
            {host ? host.name : "Back to Raw"}
          </span>
          <span className="mx-1.5 text-[#121F18]/20" aria-hidden="true">
            ·
          </span>
          <span>{session.locationName}</span>
        </p>

        {/* Row 4: Price + Slim Pine Capacity Gauge / Urgent Terracotta Chip */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1 text-[12.5px] tabular-nums">
          <span className="font-grotesk font-bold text-[#121F18]">
            {priceLabel}
          </span>

          {isFull ? (
            <span className="text-[11.5px] font-semibold text-[#8B9B92]">
              마감 · 대기 접수
            </span>
          ) : isUrgent ? (
            <span className="inline-flex items-center rounded-full bg-[#FDF2EF] px-2 py-0.5 text-[11px] font-bold text-[#B84A32]">
              잔여 {spotsLeft}석
            </span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-[5px] w-12 overflow-hidden rounded-full bg-[#E9F1EC]"
              >
                <span
                  className="block h-full rounded-full bg-[#2D6A4F]"
                  style={{ width: `${Math.max(fillRatio, 8)}%` }}
                />
              </span>
              <span className="font-grotesk text-[11.5px] font-semibold text-[#53635A]">
                {confirmedCount}/{session.capacity}명
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Right Unadorned 4:3 Thumbnail */}
      <div className="h-[78px] w-[88px] shrink-0 overflow-hidden rounded-[12px] bg-[#EEF2EF] sm:h-[96px] sm:w-[132px]">
        <img
          src={session.posterUrl || "/posters/run-club.jpg"}
          alt={session.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
        />
      </div>
    </Link>
  );
}

function ExploreContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const { hydrated, loadingLive, sessions, getHostById, getSessionCounts } =
    useApp();

  const [pillarId, setPillarId] = useState<"all" | WellnessPillarId>("all");
  const [query, setQuery] = useState(initialQuery);
  const [sortMode, setSortMode] = useState<SortMode>("soon");
  const [userCoords, setUserCoords] = useState<GeoCoords | null>(null);
  const [geoStatus, setGeoStatus] = useState<
    "idle" | "locating" | "granted" | "denied"
  >("idle");
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [boundsFilter, setBoundsFilter] = useState<MapBounds | null>(null);
  const [nowMs] = useState(() => Date.now());

  const requestUserLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoStatus("denied");
      return;
    }
    setGeoStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGeoStatus("granted");
      },
      () => {
        setGeoStatus("denied");
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
    );
  }, []);

  // Quietly attempt geolocation on mount (no error popup if denied)
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    let active = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!active) return;
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGeoStatus("granted");
      },
      () => {
        if (!active) return;
        setGeoStatus("denied");
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
    );
    return () => {
      active = false;
    };
  }, []);

  const selectedPillarObj =
    pillarId !== "all" ? getPillarConfig(pillarId) : null;

  const {
    mapSessions,
    upcomingSessions,
    upcomingGroups,
    pastSessions,
    distanceMap,
    nearestSpotLabel,
  } = useMemo(() => {
    const q = query.trim().toLowerCase();

    const baseFiltered = sessions.filter((s) => {
      if (s.status !== "open") return false;
      if (s.visibility === "members_only") return false;
      if (s.isPublicExplore === false) return false;
      if (
        pillarId !== "all" &&
        getPillarForCategory(s.sportCategory) !== pillarId
      ) {
        return false;
      }
      if (q) {
        const host = getHostById(s.hostId);
        const sport = SPORT_META_CONFIG[s.sportCategory]?.label ?? "";
        const hay =
          `${s.title} ${s.subtitle} ${s.region} ${s.locationName} ${sport} ${
            host?.name ?? ""
          }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dMap = new Map<string, number>();
    let closestSpot: string | null = null;
    let closestKm = Infinity;

    if (userCoords) {
      for (const s of baseFiltered) {
        const c = getSessionCoords(s);
        const km = haversineKm(userCoords.lat, userCoords.lng, c.lat, c.lng);
        dMap.set(s.id, km);
        if (km < closestKm) {
          closestKm = km;
          closestSpot = getShortSpotName(s);
        }
      }
    }

    const upcomingAll = baseFiltered.filter(
      (s) => !isPastSingleSession(s, nowMs)
    );
    const pastAll = baseFiltered
      .filter((s) => isPastSingleSession(s, nowMs))
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));

    const inBoundsUpcoming = boundsFilter
      ? upcomingAll.filter((s) => {
          const c = getSessionCoords(s);
          return (
            c.lat <= boundsFilter.north &&
            c.lat >= boundsFilter.south &&
            c.lng <= boundsFilter.east &&
            c.lng >= boundsFilter.west
          );
        })
      : upcomingAll;

    const sortedUpcoming = [...inBoundsUpcoming].sort((a, b) => {
      if (sortMode === "nearest") {
        const ref = userCoords ?? DEFAULT_MAP_CENTER;
        const ca = getSessionCoords(a);
        const cb = getSessionCoords(b);
        const da =
          dMap.get(a.id) ?? haversineKm(ref.lat, ref.lng, ca.lat, ca.lng);
        const db =
          dMap.get(b.id) ?? haversineKm(ref.lat, ref.lng, cb.lat, cb.lng);
        if (Math.abs(da - db) > 0.05) return da - db;
      }
      return getEffectiveSessionStart(a, nowMs).localeCompare(
        getEffectiveSessionStart(b, nowMs)
      );
    });

    return {
      mapSessions: upcomingAll,
      upcomingSessions: sortedUpcoming,
      upcomingGroups: groupSessionsByDate(sortedUpcoming, nowMs),
      pastSessions: pastAll,
      distanceMap: dMap,
      nearestSpotLabel: closestKm <= 12 ? closestSpot : null,
    };
  }, [
    sessions,
    pillarId,
    query,
    getHostById,
    userCoords,
    boundsFilter,
    sortMode,
    nowMs,
  ]);

  const showSkeleton = !hydrated || (loadingLive && sessions.length === 0);
  const hasActiveFilters =
    pillarId !== "all" || Boolean(query.trim()) || boundsFilter !== null;

  const handleSortClick = (nextMode: SortMode) => {
    setSortMode(nextMode);
    if (nextMode === "nearest" && !userCoords && geoStatus === "idle") {
      requestUserLocation();
    }
  };

  const resetAllFilters = () => {
    setPillarId("all");
    setQuery("");
    setBoundsFilter(null);
  };

  return (
    <div className="pine-mist-backdrop min-h-screen bg-[#FAFBF9] text-[#121F18]">
      <div className="mx-auto max-w-[1040px] px-4 pb-24 pt-6 sm:px-6 sm:pt-9">
        {/* ROW 1: RAW PEBBLE TITLE + SEARCH */}
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <RawPebbleCharacter
              variant={pillarId === "all" ? "default" : pillarId}
              size={40}
              interactive
            />
            <div className="min-w-0">
              <h1 className="text-[22px] font-bold leading-tight tracking-[-0.035em] text-[#121F18] sm:text-[26px]">
                내 주변 웰니스 캘린더
              </h1>
              <p className="mt-0.5 truncate text-[12.5px] font-medium text-[#2D6A4F] sm:text-[13px]">
                {selectedPillarObj
                  ? `${selectedPillarObj.number} ${selectedPillarObj.en} · ${selectedPillarObj.ko}`
                  : nearestSpotLabel
                    ? `${nearestSpotLabel} 주변 · 지도와 일정으로 가까운 세션 찾기`
                    : "지도와 일정으로 가까운 세션 찾기"}
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-[272px]">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[#8B9B92]"
              strokeWidth={1.9}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="장소 · 종목 · 호스트 검색"
              className="h-10 w-full rounded-full border border-[#121F18]/[0.1] bg-white pl-10 pr-8 text-[13px] text-[#121F18] shadow-[0_4px_14px_-8px_rgba(18,31,24,0.1)] placeholder:text-[#8B9B92] transition-colors focus:border-[#1B4332] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="검색어 지우기"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#8B9B92] hover:bg-[#EEF4F0] hover:text-[#121F18]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* ROW 2: 5-PILLAR DEEP PINE CATEGORY TABS (NO PROVINCE TABS) */}
        <div
          data-testid="explore-pillars-bar"
          role="tablist"
          aria-label="5대 웰니스 축 필터"
          className="no-scrollbar scroll-fade-x mt-4 flex items-center gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={pillarId === "all"}
            data-testid="explore-pillar-all"
            onClick={() => setPillarId("all")}
            className={`inline-flex h-[36px] shrink-0 items-center rounded-full px-4 text-[12.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] ${
              pillarId === "all"
                ? "bg-[#1B4332] text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.45)]"
                : "border border-[#121F18]/[0.09] bg-white text-[#53635A] hover:border-[#1B4332]/30 hover:text-[#121F18]"
            }`}
          >
            전체
          </button>

          {WELLNESS_PILLARS.map((pillar) => {
            const active = pillarId === pillar.id;
            return (
              <button
                key={pillar.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`explore-pillar-${pillar.id}`}
                onClick={() =>
                  setPillarId((prev) => (prev === pillar.id ? "all" : pillar.id))
                }
                className={`inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] ${
                  active
                    ? "bg-[#1B4332] text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.45)]"
                    : "border border-[#121F18]/[0.09] bg-white text-[#53635A] hover:border-[#1B4332]/30 hover:text-[#121F18]"
                }`}
              >
                <PillarIcon pillar={pillar.id} active={active} size={14} />
                <span
                  className={`font-grotesk text-[11px] font-bold tabular-nums ${
                    active ? "text-[#C9DFD2]" : "text-[#2D6A4F]"
                  }`}
                >
                  {pillar.number}
                </span>
                <span className="font-jakarta font-bold">{pillar.en}</span>
              </button>
            );
          })}
        </div>

        {/* ROW 3: COMPACT SPATIAL PINE MAP (BETWEEN PILLARS AND LIST) */}
        <div className="mt-3.5">
          <ExploreSpatialMap
            sessions={mapSessions}
            userCoords={userCoords}
            geoStatus={geoStatus}
            nearestSpotLabel={nearestSpotLabel}
            activeSessionId={activeSessionId}
            onSelectSession={(id) => setActiveSessionId(id)}
            onHoverSession={(id) => setActiveSessionId(id)}
            onRequestLocation={requestUserLocation}
            boundsFilterActive={boundsFilter !== null}
            onToggleBoundsFilter={(b) => setBoundsFilter(b)}
            getSessionCounts={getSessionCounts}
            nowMs={nowMs}
          />
        </div>

        {/* ROW 4: META BAR & NEAREST / SOONEST SORT TOGGLE */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[13px] text-[#53635A] tabular-nums">
            <span>
              {showSkeleton ? (
                "불러오는 중"
              ) : (
                <>
                  예정된 세션{" "}
                  <strong className="font-grotesk font-bold text-[#121F18]">
                    {upcomingSessions.length}
                  </strong>
                  개
                </>
              )}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-[12px] font-semibold text-[#1B4332] underline decoration-[#1B4332]/35 underline-offset-4 hover:opacity-75"
              >
                초기화
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="세션 정렬 방식"
            data-testid="explore-sort-toggle"
            className="inline-flex items-center rounded-full border border-[#121F18]/[0.07] bg-[#EEF2EF] p-0.5 text-[12px]"
          >
            <button
              type="button"
              data-testid="explore-sort-nearest"
              aria-pressed={sortMode === "nearest"}
              onClick={() => handleSortClick("nearest")}
              className={`rounded-full px-3 py-1 transition-all ${
                sortMode === "nearest"
                  ? "bg-white font-bold text-[#121F18] shadow-[0_2px_6px_-2px_rgba(18,31,24,0.16)]"
                  : "font-semibold text-[#53635A] hover:text-[#121F18]"
              }`}
            >
              가까운 순
            </button>
            <button
              type="button"
              data-testid="explore-sort-soon"
              aria-pressed={sortMode === "soon"}
              onClick={() => handleSortClick("soon")}
              className={`rounded-full px-3 py-1 transition-all ${
                sortMode === "soon"
                  ? "bg-white font-bold text-[#121F18] shadow-[0_2px_6px_-2px_rgba(18,31,24,0.16)]"
                  : "font-semibold text-[#53635A] hover:text-[#121F18]"
              }`}
            >
              임박순
            </button>
          </div>
        </div>

        {/* ROW 5: NATURAL SCROLL SESSION CALENDAR LIST */}
        {showSkeleton ? (
          <div className="mt-6 space-y-5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex flex-col gap-3 md:flex-row md:gap-8 animate-pulse"
              >
                <div className="h-6 w-28 rounded bg-[#EEF2EF]" />
                <div className="h-28 flex-1 rounded-[18px] bg-[#EEF2EF]" />
              </div>
            ))}
          </div>
        ) : upcomingSessions.length === 0 && pastSessions.length === 0 ? (
          <div
            data-testid="explore-empty-cta"
            className="soft-card mt-6 flex flex-col items-center px-6 py-14 text-center"
          >
            <RawPebbleCharacter
              variant={pillarId === "all" ? "default" : pillarId}
              size={64}
            />
            <p className="mt-4 text-[15.5px] font-bold text-[#121F18] break-keep">
              {boundsFilter
                ? "선택한 지도 영역에 예정된 세션이 없습니다."
                : "조건에 맞는 웰니스 세션이 없습니다."}
            </p>
            <p className="mt-1 text-[13px] text-[#53635A]">
              지도를 넓히거나 내 주변 첫 세션을 30초 만에 열어보세요.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="btn-pine-soft inline-flex h-10 items-center rounded-full px-5 text-[13px] font-semibold"
                >
                  필터 초기화
                </button>
              )}
              <Link
                href="/new"
                className="btn-pine-primary inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13px] font-bold"
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M8 3.2V12.8M3.2 8H12.8"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                </svg>
                <span>세션 만들기</span>
              </Link>
            </div>
          </div>
        ) : (
          <div data-testid="explore-timeline" className="mt-5 space-y-12">
            {/* UPCOMING SESSIONS */}
            {upcomingSessions.length === 0 ? (
              <div
                data-testid="explore-empty-cta"
                className="soft-card flex flex-col items-center px-6 py-10 text-center"
              >
                <RawPebbleCharacter
                  variant={pillarId === "all" ? "default" : pillarId}
                  size={56}
                />
                <p className="mt-3 text-[14.5px] font-bold text-[#121F18]">
                  선택한 영역에 예정된 세션이 없습니다.
                </p>
                <div className="mt-4 flex items-center gap-2.5">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="btn-pine-soft inline-flex h-9 items-center rounded-full px-4 text-[12.5px] font-semibold"
                    >
                      전체 보기
                    </button>
                  )}
                  <Link
                    href="/new"
                    className="btn-pine-primary inline-flex h-9 items-center gap-1 rounded-full px-4 text-[12.5px] font-bold"
                  >
                    + 세션 만들기
                  </Link>
                </div>
              </div>
            ) : sortMode === "nearest" ? (
              /* NEAREST SORT: DISTANCE-ORDERED NATURAL SCROLL */
              <div className="space-y-3">
                {upcomingSessions.map((session) => {
                  const host = getHostById(session.hostId);
                  const counts = getSessionCounts(session.id);
                  const dist = distanceMap.has(session.id)
                    ? distanceMap.get(session.id)!
                    : null;
                  return (
                    <ExploreSessionCard
                      key={session.id}
                      session={session}
                      host={host}
                      confirmedCount={counts.confirmed}
                      spotsLeft={counts.spotsLeft}
                      nowMs={nowMs}
                      distanceKm={dist}
                      isActive={activeSessionId === session.id}
                      showDateInMeta
                      onHover={(id) => setActiveSessionId(id)}
                    />
                  );
                })}
              </div>
            ) : (
              /* SOONEST SORT (DEFAULT): DATE-GROUPED NATURAL SCROLL */
              <div className="space-y-7 md:space-y-9">
                {upcomingGroups.map((group) => (
                  <section
                    key={group.key}
                    className="flex flex-col gap-3 md:flex-row md:gap-6"
                  >
                    {/* Desktop Left Date Anchor (Whitespace + Typographic Rhythm, No Hard Vertical Line) */}
                    <div className="hidden md:block md:w-[132px] md:shrink-0 md:pt-1">
                      <div className="sticky top-22 space-y-0.5">
                        <p className="font-grotesk text-[21px] font-bold leading-none tracking-[-0.03em] tabular-nums text-[#121F18]">
                          {group.dateNum}
                        </p>
                        <p className="text-[12px] font-medium text-[#53635A]">
                          {group.weekdayFull}
                          {group.relativeTag && (
                            <span
                              className={
                                group.isToday
                                  ? " font-bold text-[#1B4332]"
                                  : " text-[#8B9B92]"
                              }
                            >
                              {" "}
                              · {group.relativeTag}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Mobile Date Group Header */}
                    <div className="flex items-center gap-2 md:hidden">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          group.isToday ? "bg-[#1B4332]" : "bg-[#8B9B92]/60"
                        }`}
                        aria-hidden="true"
                      />
                      <h2 className="text-[14.5px] font-bold tracking-[-0.02em] tabular-nums text-[#121F18]">
                        {group.mobileHeader}
                      </h2>
                    </div>

                    {/* Right Horizontal Cards Column */}
                    <div className="flex-1 space-y-3">
                      {group.items.map((session) => {
                        const host = getHostById(session.hostId);
                        const counts = getSessionCounts(session.id);
                        const dist = distanceMap.has(session.id)
                          ? distanceMap.get(session.id)!
                          : null;
                        return (
                          <ExploreSessionCard
                            key={session.id}
                            session={session}
                            host={host}
                            confirmedCount={counts.confirmed}
                            spotsLeft={counts.spotsLeft}
                            nowMs={nowMs}
                            distanceKm={dist}
                            isActive={activeSessionId === session.id}
                            showDateInMeta={false}
                            onHover={(id) => setActiveSessionId(id)}
                          />
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {/* PAST SESSIONS ARCHIVE */}
            {pastSessions.length > 0 && (
              <section className="border-t border-[#121F18]/[0.08] pt-8">
                <h2 className="mb-4 text-[16.5px] font-bold tracking-[-0.025em] text-[#53635A]">
                  지난 세션{" "}
                  <span className="font-grotesk text-[14px] font-bold tabular-nums text-[#2D6A4F]">
                    {pastSessions.length}
                  </span>
                </h2>
                <div className="divide-y divide-[#121F18]/[0.06] overflow-hidden rounded-[18px] border border-[#121F18]/[0.08] bg-white shadow-[0_10px_24px_-18px_rgba(18,31,24,0.1)]">
                  {pastSessions.map((s) => {
                    const host = getHostById(s.hostId);
                    return (
                      <Link
                        key={s.id}
                        href={`/s/${encodeURIComponent(s.slug)}`}
                        className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-[#FAFBF9]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[14.5px] font-bold text-[#121F18]">
                            {s.title}
                          </p>
                          <p className="mt-0.5 truncate text-[12px] text-[#53635A]">
                            {host ? host.name : "Back to Raw"} ·{" "}
                            {s.locationName}
                            {s.region ? ` (${s.region})` : ""}
                          </p>
                        </div>
                        <span className="shrink-0 font-grotesk text-[12px] font-semibold tabular-nums text-[#8B9B92]">
                          {formatSessionDate(s.startsAt)}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1040px] px-4 py-16 text-center text-sm text-[#8B9B92]">
          불러오는 중...
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
