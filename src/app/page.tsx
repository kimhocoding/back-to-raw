"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ArrowRight,
  BadgeCheck,
  LayoutList,
  LayoutGrid,
  Zap,
  Mountain,
  Flame,
  Wind,
  MapPin,
  Check,
  Plus,
  Repeat,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { SessionCard } from "@/components/SessionCard";
import { TimelineSessionRow } from "@/components/TimelineSessionRow";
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

const SPORT_FILTERS: Array<{ id: "all" | SportCategory; label: string }> = [
  { id: "all", label: "전체" },
  { id: "running", label: "러닝" },
  { id: "trail", label: "트레일" },
  { id: "hiking", label: "하이킹" },
  { id: "hyrox", label: "HYROX·피트니스" },
  { id: "wellness", label: "요가·리커버리" },
  { id: "cycling", label: "사이클" },
  { id: "climbing", label: "클라이밍" },
];

const HOME_PREVIEW_LIMIT = 6;
const DAYS_KO = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

function groupByDate(list: SessionItem[]) {
  const map = new Map<
    string,
    { key: string; datePrimary: string; daySecondary: string; items: SessionItem[] }
  >();
  for (const s of list) {
    const d = new Date(s.nextOccurrenceAt || s.startsAt);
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

export default function DiscoverPage() {
  const {
    loadingLive,
    sessions,
    hosts,
    getHostById,
    getSessionCounts,
    followedHostIds,
    toggleFollowHost,
  } = useApp();

  const [pillarFilter, setPillarFilter] = useState<"all" | SessionPillar>("all");
  const [scheduleFilter, setScheduleFilter] = useState<"all" | ScheduleType>("all");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [sportFilter, setSportFilter] = useState<"all" | SportCategory>("all");
  const [timeFilter, setTimeFilter] = useState<TimeSlotFilter>("all");
  const [priceFilter, setPriceFilter] = useState<"all" | PricingType>("all");
  const [viewMode, setViewMode] = useState<"timeline" | "grid">("timeline");
  const [query, setQuery] = useState("");

  const openSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.status === "open" && s.visibility !== "members_only")
        .sort((a, b) =>
          (a.nextOccurrenceAt || a.startsAt).localeCompare(b.nextOccurrenceAt || b.startsAt)
        ),
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return openSessions
      .filter((s) => (pillarFilter === "all" ? true : s.pillar === pillarFilter))
      .filter((s) => (scheduleFilter === "all" ? true : s.scheduleType === scheduleFilter))
      .filter((s) => matchesRegionGroup(s.region, s.locationName, regionFilter))
      .filter((s) => (sportFilter === "all" ? true : s.sportCategory === sportFilter))
      .filter((s) => matchesTimeSlot(s.nextOccurrenceAt || s.startsAt, timeFilter))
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
  }, [
    openSessions,
    pillarFilter,
    scheduleFilter,
    regionFilter,
    sportFilter,
    timeFilter,
    priceFilter,
    query,
    getHostById,
  ]);

  const previewSessions = filteredSessions.slice(0, HOME_PREVIEW_LIMIT);
  const remainingCount = Math.max(0, filteredSessions.length - HOME_PREVIEW_LIMIT);
  const dateGroups = useMemo(() => groupByDate(previewSessions), [previewSessions]);

  const categories: Array<{
    name: string;
    filter: SportCategory;
    count: number;
    icon: typeof Zap;
    iconBg: string;
    iconColor: string;
  }> = [
    {
      name: "러닝 · 트랙",
      filter: "running",
      count: openSessions.filter((s) => s.sportCategory === "running").length,
      icon: Zap,
      iconBg: "bg-orange-50",
      iconColor: "text-orange-500",
    },
    {
      name: "트레일 · 하이킹",
      filter: "trail",
      count: openSessions.filter(
        (s) => s.sportCategory === "trail" || s.sportCategory === "hiking"
      ).length,
      icon: Mountain,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
    },
    {
      name: "HYROX · 피트니스",
      filter: "hyrox",
      count: openSessions.filter((s) => s.sportCategory === "hyrox").length,
      icon: Flame,
      iconBg: "bg-violet-50",
      iconColor: "text-violet-600",
    },
    {
      name: "요가 · 리커버리",
      filter: "wellness",
      count: openSessions.filter((s) => s.sportCategory === "wellness").length,
      icon: Wind,
      iconBg: "bg-sky-50",
      iconColor: "text-sky-600",
    },
  ];

  const localRegions = REGION_GROUPS.filter((r) => r.id !== "all");

  const selectCategory = (cat: SportCategory) => {
    setSportFilter(cat);
    document.getElementById("discover")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const selectRegion = (regionId: string) => {
    setRegionFilter(regionId);
    document.getElementById("discover")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const allSessionsHref = (() => {
    const params = new URLSearchParams();
    if (pillarFilter !== "all") params.set("pillar", pillarFilter);
    if (scheduleFilter !== "all") params.set("schedule", scheduleFilter);
    if (regionFilter !== "all") params.set("region", regionFilter);
    if (sportFilter !== "all") params.set("sport", sportFilter);
    const qs = params.toString();
    return qs ? `/sessions?${qs}` : "/sessions";
  })();

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-8 sm:space-y-10">
      {/* ============================================================ */}
      {/* 1. EDITORIAL COMPACT HERO SECTION                            */}
      {/* ============================================================ */}
      <section className="mx-auto max-w-3xl pt-7 pb-1 text-center sm:pt-10 sm:pb-2">
        <div className="space-y-3.5 sm:space-y-4">
          <p className="text-[12px] sm:text-[13px] font-medium tracking-[0.04em] text-[#696D73]">
            Return to Raw Energy
          </p>

          <h1 className="break-keep text-[30px] sm:text-[46px] font-semibold leading-[1.15] tracking-[-0.035em] text-[#131517]">
            살아있는 에너지가 모이는 공간
            <br />
            <span className="luma-gradient-text">여기서 시작</span>
          </h1>

          <p className="mx-auto max-w-lg break-keep text-[14px] sm:text-[15px] leading-[1.6] text-[#696D73]">
            러닝·트레일·하이킹·HYROX·리커버리 세션을 발견하고 5초 만에 참여하세요.
            호스트와 크루는 평생 월 0원으로 신청·면책·출석을 한 번에 운영합니다.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <a
              href="#discover"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-5 py-2.5 text-[14px] font-medium text-white shadow-sm transition hover:bg-[#2C2F33]"
            >
              이번 주 세션 탐색 ({openSessions.length})
              <ArrowRight className="h-4 w-4 text-white/75" />
            </a>
            <Link
              href="/studio/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-black/[0.05] px-5 py-2.5 text-[14px] font-medium text-[#131517] transition hover:bg-black/[0.09]"
            >
              호스트 무료 시작 · 월 0원
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. COMPACT CATEGORY QUICK BAR                                */}
      {/* ============================================================ */}
      <section className="space-y-3 border-t border-black/[0.06] pt-6">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[16px] sm:text-[18px] font-semibold tracking-[-0.02em] text-[#131517]">
            카테고리별 탐색
          </h2>
          <p className="hidden sm:block text-[13px] text-[#696D73]">
            관심 종목을 누르면 바로 세션 목록으로 이동합니다.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const active = sportFilter === cat.filter;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => selectCategory(cat.filter)}
                className={`group flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 sm:px-3.5 sm:py-3 text-left transition ${
                  active
                    ? "border-[#131517] bg-white shadow-sm"
                    : "border-black/[0.06] bg-white hover:border-black/[0.15] hover:shadow-[0_6px_20px_-10px_rgba(0,0,0,0.1)]"
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${cat.iconBg} ${cat.iconColor}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <span className="block truncate text-[13px] sm:text-[14px] font-semibold text-[#131517]">
                    {cat.name}
                  </span>
                  <span className="block text-[11px] text-[#696D73]">
                    {cat.count}개 오픈
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. EXACT LUMA DATE TIMELINE PREVIEW + VIEW ALL SESSIONS      */}
      {/* ============================================================ */}
      <section id="discover" className="scroll-mt-20 space-y-4 border-t border-black/[0.06] pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[12px] font-medium text-[#696D73]">
              다가오는 액티브 커뮤니티 세션
            </p>
            <h2 className="mt-0.5 text-[24px] font-semibold tracking-[-0.025em] text-[#131517]">
              세션 탐색
              <span className="ml-2 text-[16px] font-normal text-[#959AA1]">
                {filteredSessions.length}
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Link
              href={allSessionsHref}
              className="inline-flex items-center gap-1 rounded-xl border border-black/[0.08] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#131517] transition hover:border-black/20"
            >
              전체보기 <ArrowRight className="h-3.5 w-3.5 text-[#696D73]" />
            </Link>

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

        {/* 3-Pillar Segment + Short/Regular Schedule Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/[0.05] p-1">
            {PILLAR_TABS.map((tab) => {
              const active = pillarFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPillarFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-[12px] sm:text-[13px] font-semibold transition ${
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

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-black/[0.07] bg-white p-1">
              {SCHEDULE_FILTERS.map((sf) => {
                const active = scheduleFilter === sf.id;
                return (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => setScheduleFilter(sf.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12px] font-medium transition ${
                      active
                        ? "bg-[#131517] text-white"
                        : "text-[#696D73] hover:text-[#131517]"
                    }`}
                  >
                    {sf.id === "regular" && <Repeat className="h-3 w-3" />}
                    {sf.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-52">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#959AA1]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="지역, 호스트, 코스 검색..."
                className="w-full rounded-xl border border-black/[0.08] bg-white py-1.5 pl-8.5 pr-3 text-[13px] outline-none placeholder:text-[#959AA1] transition focus:border-black/25"
              />
            </div>
          </div>
        </div>

        {/* Region + Sport Filter Pills */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar scroll-fade-x">
            {REGION_GROUPS.map((r) => {
              const active = regionFilter === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRegionFilter(r.id)}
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
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar scroll-fade-x">
            {SPORT_FILTERS.map((item) => {
              const active = sportFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSportFilter(item.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${
                    active
                      ? "bg-[#131517] text-white"
                      : "border border-black/[0.07] bg-white text-[#696D73] hover:border-black/[0.16] hover:text-[#131517]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scroll-fade-x">
              {(
                [
                  { id: "all", label: "전체 시간" },
                  { id: "morning", label: "새벽·오전" },
                  { id: "weekday_evening", label: "평일 저녁" },
                  { id: "weekend", label: "주말" },
                ] as Array<{ id: TimeSlotFilter; label: string }>
              ).map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeFilter(tf.id)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    timeFilter === tf.id
                      ? "bg-[#131517] text-white"
                      : "bg-black/[0.04] text-[#696D73] hover:text-[#131517]"
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scroll-fade-x">
              {(
                [
                  { id: "all", label: "전체 가격" },
                  { id: "free", label: "무료" },
                  { id: "deposit", label: "보증금" },
                  { id: "paid", label: "유료" },
                  { id: "sponsor", label: "브랜드 시착" },
                ] as Array<{ id: "all" | PricingType; label: string }>
              ).map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPriceFilter(pf.id)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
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
        </div>

        {/* Preview Feed (Up to 4 on Home + Full Directory CTA) */}
        {loadingLive && previewSessions.length === 0 ? (
          <div className="space-y-3 pt-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-black/[0.05] bg-white/80"
              />
            ))}
          </div>
        ) : previewSessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white/80 p-12 text-center">
            <p className="text-[15px] font-semibold text-[#131517]">
              조건에 맞는 오픈 세션이 아직 없습니다.
            </p>
            <p className="mt-1 text-[13px] text-[#696D73]">
              필터를 초기화하거나, 이 지역의 첫 번째 세션을 직접 열어보세요.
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
                세션 만들기
              </Link>
            </div>
          </div>
        ) : viewMode === "timeline" ? (
          <div className="space-y-8 pt-2">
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
          <div className="grid gap-4 sm:grid-cols-2">
            {previewSessions.map((session) => {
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

        {/* Prominent View All Sessions CTA */}
        {filteredSessions.length > 0 && (
          <div className="pt-3 text-center">
            <Link
              href={allSessionsHref}
              className="inline-flex items-center gap-2 rounded-full border border-black/[0.1] bg-white px-6 py-2.5 text-[13px] font-medium text-[#131517] shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition hover:border-black/25 hover:shadow-md"
            >
              {remainingCount > 0
                ? `전체 ${filteredSessions.length}개 세션 모두 보기 (+${remainingCount}개 더)`
                : `전체 세션 탐색 페이지로 이동 (${filteredSessions.length}개)`}
              <ArrowRight className="h-3.5 w-3.5 text-[#696D73]" />
            </Link>
          </div>
        )}
      </section>

      {/* ============================================================ */}
      {/* 4. EXACT LUMA — EXPLORE LOCAL EVENTS (지역별 탐색)           */}
      {/* ============================================================ */}
      <section className="space-y-4 border-t border-black/[0.06] pt-10">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#131517]">
              지역별 탐색
            </h2>
            <p className="mt-0.5 text-[14px] text-[#696D73]">
              내 주변이나 주말 원정 갈 지역의 세션을 빠르게 찾아보세요.
            </p>
          </div>
          <Link
            href="/sessions"
            className="hidden sm:inline-flex items-center gap-1 text-[13px] font-medium text-[#696D73] hover:text-[#131517]"
          >
            전국 전체보기 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {localRegions.map((reg) => {
            const count = openSessions.filter((s) =>
              matchesRegionGroup(s.region, s.locationName, reg.id)
            ).length;
            const active = regionFilter === reg.id;
            return (
              <button
                key={reg.id}
                type="button"
                onClick={() => selectRegion(active ? "all" : reg.id)}
                className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? "border-[#131517] bg-white shadow-sm"
                    : "border-black/[0.06] bg-white hover:border-black/[0.15] hover:shadow-[0_6px_20px_-10px_rgba(0,0,0,0.09)]"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${reg.badgeBg} ${reg.badgeColor}`}
                  >
                    <MapPin className="h-4 w-4" />
                  </span>
                  <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[11px] font-medium text-[#474B52]">
                    {count}개
                  </span>
                </div>
                <span className="mt-3 text-[14px] font-semibold text-[#131517]">
                  {reg.label}
                </span>
                <span className="mt-0.5 line-clamp-1 text-[11px] text-[#959AA1]">
                  {reg.sublabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 5. EXACT LUMA FEATURED CALENDARS (호스트 & 크루)              */}
      {/* ============================================================ */}
      <section className="space-y-4 border-t border-black/[0.06] pt-10">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#131517]">
              추천 호스트 & 크루 캘린더
            </h2>
            <p className="mt-0.5 text-[14px] text-[#696D73]">
              구독해 두면 새 세션이 열릴 때 가장 먼저 알림을 받을 수 있습니다.
            </p>
          </div>
          <Link
            href="/hosts"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#696D73] hover:text-[#131517]"
          >
            전체 보기 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {hosts.map((host) => {
            const isFollowing = followedHostIds.includes(host.id);
            return (
              <div
                key={host.id}
                className="flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition hover:border-black/[0.14] hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.1)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/@${host.handle}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#131517] text-[13px] font-semibold text-white"
                    >
                      {host.avatarInitials}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleFollowHost(host.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-medium transition ${
                        isFollowing
                          ? "bg-black/[0.06] text-[#131517]"
                          : "bg-[#131517] text-white hover:bg-[#2C2F33]"
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <Check className="h-3 w-3" /> 구독 중
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" /> 구독
                        </>
                      )}
                    </button>
                  </div>

                  <Link href={`/@${host.handle}`} className="mt-3 block group">
                    <div className="flex items-center gap-1">
                      <span className="text-[15px] font-semibold text-[#131517] group-hover:underline">
                        {host.name}
                      </span>
                      {host.isVerified && (
                        <BadgeCheck className="h-4 w-4 text-[#3B82F6]" />
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[#696D73]">
                      {host.tagline}
                    </p>
                  </Link>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-black/[0.05] pt-3 text-[11px] text-[#959AA1]">
                  <span>세션 {host.totalSessionsHosted}회</span>
                  <span>출석 {host.avgAttendanceRate}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 6. SUBTLE LUMA HOST CTA FOOTER CARD                          */}
      {/* ============================================================ */}
      <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(0,0,0,0.025)]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-[#696D73]">
              호스트 · 크루 · 인플루언서 월 0원
            </span>
            <h3 className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-[#131517]">
              구글폼 · 계좌확인 · 엑셀 대신 링크 하나로 운영하세요.
            </h3>
            <p className="mt-1 text-[14px] text-[#696D73]">
              전용 링크인바이오(
              <code className="rounded bg-black/[0.05] px-1.5 py-0.5 text-[12px] text-[#131517]">
                /@내핸들
              </code>
              )와 안전 면책 동의, 입금 1클릭 확정, 대기자 자동 승격을 지금 무료로 시작할 수 있습니다.
            </p>
          </div>
          <Link
            href="/studio"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#131517] px-5 py-3 text-[14px] font-medium text-white transition hover:bg-[#2C2F33]"
          >
            호스트 스튜디오 열기
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
