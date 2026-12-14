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
} from "lucide-react";
import { useApp } from "@/lib/store";
import { SessionCard } from "@/components/SessionCard";
import { TimelineSessionRow } from "@/components/TimelineSessionRow";
import {
  REGION_GROUPS,
  SessionItem,
  SessionType,
  SportCategory,
  matchesRegionGroup,
} from "@/lib/types";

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

const TYPE_FILTERS: Array<{ id: "all" | SessionType; label: string }> = [
  { id: "all", label: "전체 유형" },
  { id: "influencer", label: "인플루언서" },
  { id: "crew_regular", label: "크루 정기" },
  { id: "paid_class", label: "유료 클래스" },
  { id: "brand_trial", label: "브랜드 시착" },
];

type SortMode = "soonest" | "urgent" | "popular";

const DAYS_KO = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

function groupByDate(list: SessionItem[]) {
  const map = new Map<
    string,
    { key: string; datePrimary: string; daySecondary: string; items: SessionItem[] }
  >();
  for (const s of list) {
    const d = new Date(s.startsAt);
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

function AllSessionsContent() {
  const searchParams = useSearchParams();
  const initialRegion = searchParams.get("region") || "all";
  const initialSport = (searchParams.get("sport") as "all" | SportCategory) || "all";

  const { sessions, getHostById, getSessionCounts } = useApp();

  const [regionFilter, setRegionFilter] = useState<string>(initialRegion);
  const [sportFilter, setSportFilter] = useState<"all" | SportCategory>(initialSport);
  const [typeFilter, setTypeFilter] = useState<"all" | SessionType>("all");
  const [sortMode, setSortMode] = useState<SortMode>("soonest");
  const [viewMode, setViewMode] = useState<"timeline" | "grid">("timeline");
  const [query, setQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(12);

  const openSessions = useMemo(
    () => sessions.filter((s) => s.status === "open"),
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = openSessions
      .filter((s) => matchesRegionGroup(s.region, s.locationName, regionFilter))
      .filter((s) => (sportFilter === "all" ? true : s.sportCategory === sportFilter))
      .filter((s) => (typeFilter === "all" ? true : s.sessionType === typeFilter))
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
      return a.startsAt.localeCompare(b.startsAt);
    });
  }, [
    openSessions,
    regionFilter,
    sportFilter,
    typeFilter,
    query,
    sortMode,
    getHostById,
    getSessionCounts,
  ]);

  const visibleSessions = filteredSessions.slice(0, visibleLimit);
  const hasMore = filteredSessions.length > visibleLimit;
  const dateGroups = useMemo(() => groupByDate(visibleSessions), [visibleSessions]);

  const activeRegionObj = REGION_GROUPS.find((r) => r.id === regionFilter);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#696D73] hover:text-[#131517]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> 홈으로
          </Link>
          <h1 className="mt-1.5 text-[28px] font-semibold tracking-[-0.03em] text-[#131517]">
            전체 세션 탐색
            <span className="ml-2 text-[18px] font-normal text-[#959AA1]">
              {filteredSessions.length}
            </span>
          </h1>
          <p className="mt-1 text-[14px] text-[#696D73]">
            {activeRegionObj && activeRegionObj.id !== "all"
              ? `${activeRegionObj.label} (${activeRegionObj.sublabel}) 지역의 오픈 세션을 보고 있습니다.`
              : "전국의 러닝·트레일·하이킹·HYROX·리커버리 세션을 지역과 종목별로 한눈에 탐색하세요."}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white px-3 py-1.5 text-[12px]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#959AA1]" />
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="bg-transparent font-medium text-[#131517] outline-none"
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
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12px] font-medium transition ${
                viewMode === "timeline"
                  ? "bg-white text-[#131517] shadow-sm"
                  : "text-[#696D73]"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" /> 타임라인
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12px] font-medium transition ${
                viewMode === "grid"
                  ? "bg-white text-[#131517] shadow-sm"
                  : "text-[#696D73]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> 카드
            </button>
          </div>
        </div>
      </div>

      {/* Filter Panel Card */}
      <div className="rounded-2xl border border-black/[0.06] bg-white p-4 space-y-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        {/* 1) Region Filter Row */}
        <div className="space-y-2">
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#696D73]">
            <MapPin className="h-3.5 w-3.5 text-[#959AA1]" /> 지역별 탐색
          </p>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {REGION_GROUPS.map((r) => {
              const count = openSessions.filter((s) =>
                matchesRegionGroup(s.region, s.locationName, r.id)
              ).length;
              const active = regionFilter === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setRegionFilter(r.id);
                    setVisibleLimit(12);
                  }}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
                    active
                      ? "bg-[#131517] text-white"
                      : "bg-[#F7F8F9] text-[#474B52] hover:bg-black/[0.08]"
                  }`}
                >
                  <span>{r.label}</span>
                  <span className={active ? "text-white/70" : "text-[#959AA1]"}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2) Sport Filter Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-black/[0.05] pt-3 no-scrollbar">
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
                className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition ${
                  active
                    ? "bg-[#131517] text-white"
                    : "border border-black/[0.07] bg-white text-[#696D73] hover:text-[#131517]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* 3) Type + Search Row */}
        <div className="flex flex-col gap-2.5 border-t border-black/[0.05] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[12px] font-medium transition ${
                  typeFilter === t.id
                    ? "bg-black/[0.08] text-[#131517]"
                    : "text-[#696D73] hover:bg-black/[0.04]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#959AA1]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="세션명, 호스트, 장소 검색..."
              className="w-full rounded-xl border border-black/[0.08] bg-[#FAFAFA] py-1.5 pl-8.5 pr-3 text-[13px] outline-none focus:border-black/25 focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Results List */}
      {visibleSessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 bg-white p-12 text-center">
          <p className="text-[15px] font-semibold text-[#131517]">
            선택한 조건의 오픈 세션이 없습니다.
          </p>
          <p className="mt-1 text-[13px] text-[#696D73]">
            지역이나 종목 필터를 초기화하거나, 이 지역의 첫 호스트로 세션을 열어보세요!
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRegionFilter("all");
                setSportFilter("all");
                setTypeFilter("all");
                setQuery("");
              }}
              className="rounded-xl bg-black/[0.06] px-4 py-2 text-[13px] font-medium text-[#131517]"
            >
              필터 전체 초기화
            </button>
            <Link
              href="/studio/new"
              className="rounded-xl bg-[#131517] px-4 py-2 text-[13px] font-medium text-white"
            >
              세션 만들기
            </Link>
          </div>
        </div>
      ) : viewMode === "timeline" && sortMode === "soonest" ? (
        <div className="space-y-8 pt-1">
          {dateGroups.map((group, idx) => (
            <div key={group.key} className="grid gap-3 md:grid-cols-12 md:gap-6">
              <div className="md:col-span-3">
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

              <div className="md:col-span-9 border-l border-dashed border-black/[0.12] pl-4 sm:pl-6 space-y-3.5">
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

      {/* Load More Pagination */}
      {hasMore && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => setVisibleLimit((n) => n + 12)}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-6 py-2.5 text-[13px] font-medium text-[#131517] shadow-sm transition hover:border-black/25"
          >
            세션 더 보기 ({filteredSessions.length - visibleLimit}개 남음)
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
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
