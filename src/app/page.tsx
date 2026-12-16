"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  LayoutGrid,
  LayoutList,
  Map as MapIcon,
  Plus,
  Search,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { SessionItem } from "@/lib/types";
import { TimelineSessionRow } from "@/components/TimelineSessionRow";
import { SessionCard } from "@/components/SessionCard";
import { SessionMapExplorer } from "@/components/SessionMapExplorer";

type HomeSportTab = "all" | "running" | "outdoor" | "hyrox" | "wellness";

const HOME_SPORT_TABS: Array<{ id: HomeSportTab; label: string }> = [
  { id: "all", label: "전체" },
  { id: "running", label: "러닝" },
  { id: "outdoor", label: "트레일·하이킹" },
  { id: "hyrox", label: "HYROX" },
  { id: "wellness", label: "리커버리" },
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

function effectiveDate(session: SessionItem): string {
  return session.nextOccurrenceAt || session.startsAt;
}

function groupByDate(sessions: SessionItem[]) {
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
      items: SessionItem[];
    }
  >();

  for (const s of sessions) {
    const d = new Date(effectiveDate(s));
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
    map.get(key)!.items.push(s);
  }

  return Array.from(map.values());
}

const HOME_PREVIEW_LIMIT = 6;

export default function DiscoverHomePage() {
  const {
    loadingLive,
    sessions,
    hosts,
    followedHostIds,
    getHostById,
    getSessionCounts,
    toggleFollowHost,
    showToast,
  } = useApp();

  const [sportTab, setSportTab] = useState<HomeSportTab>("all");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "timeline" | "map">("grid");

  const openSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.status === "open" && s.visibility !== "members_only")
        .sort((a, b) => effectiveDate(a).localeCompare(effectiveDate(b))),
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return openSessions
      .filter((s) => {
        if (sportTab === "all") return true;
        if (sportTab === "running") return s.sportCategory === "running";
        if (sportTab === "outdoor") {
          return s.sportCategory === "trail" || s.sportCategory === "hiking";
        }
        return s.sportCategory === sportTab;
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
  }, [openSessions, sportTab, query, getHostById]);

  const previewSessions = filteredSessions.slice(0, HOME_PREVIEW_LIMIT);
  const remainingCount = Math.max(0, filteredSessions.length - previewSessions.length);
  const dateGroups = useMemo(() => groupByDate(previewSessions), [previewSessions]);

  const allSessionsHref = useMemo(() => {
    const params = new URLSearchParams();
    if (sportTab === "running") params.set("sport", "running");
    if (sportTab === "outdoor") params.set("sport", "trail");
    if (sportTab === "hyrox") params.set("sport", "hyrox");
    if (sportTab === "wellness") params.set("sport", "wellness");
    const qs = params.toString();
    return qs ? `/sessions?${qs}` : "/sessions";
  }, [sportTab]);

  const openMapView = () => {
    setViewMode("map");
    document.getElementById("discover")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-10 sm:space-y-12">
      {/* ============================================================ */}
      {/* 1. ATHLETIC EDITORIAL SLIM HEADER                            */}
      {/* ============================================================ */}
      <section className="pt-5 sm:pt-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          {/* Live Pulsing Status Chip */}
          <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#111315] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <span className="h-2 w-2 rounded-full bg-[#B8F200] animate-pulse ring-2 ring-[#C8FF00]/50" />
            <span>
              지금 <strong className="font-grotesk">{openSessions.length}개</strong> 세션 모집 중 · 서울·부산·제주
            </span>
          </div>

          <h1 className="font-display text-[26px] sm:text-[36px] font-extrabold leading-[1.16] tracking-[-0.035em] text-[#111315]">
            함께 움직일 때,{" "}
            <span className="volt-highlight">가장 살아있는 에너지</span>
          </h1>

          <p className="text-[14px] text-[#5C6066]">
            러닝·트레일·HYROX·리커버리 세션을 지도와 피드로 발견하고 5초 만에 참여하세요.
          </p>
        </div>

        {/* Minimal Search + Hip Map Trigger */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-56">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9098]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="지역, 종목, 호스트 검색..."
              className="w-full rounded-full border border-black/[0.09] bg-white py-2 pl-9.5 pr-4 text-[13px] text-[#111315] outline-none placeholder:text-[#8B9098] transition focus:border-[#111315]"
            />
          </div>
          <button
            type="button"
            onClick={openMapView}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold transition ${
              viewMode === "map"
                ? "bg-[#C8FF00] text-[#111315] ring-1 ring-[#111315]/15"
                : "bg-[#111315] text-white hover:text-[#C8FF00] hover:ring-2 hover:ring-[#C8FF00]/50"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            지도에서 찾기
          </button>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. SINGLE-LINE FILTER + PHOTO / TIMELINE / MAP FEED          */}
      {/* ============================================================ */}
      <section id="discover" className="scroll-mt-20 space-y-6">
        <div className="flex flex-col gap-3 border-b border-black/[0.07] pb-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5 overflow-x-auto no-scrollbar scroll-fade-x">
            {HOME_SPORT_TABS.map((tab) => {
              const active = sportTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSportTab(tab.id)}
                  className={`relative shrink-0 pb-3 text-[14px] transition ${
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

          <div className="flex items-center justify-between sm:justify-end gap-3 pb-2.5 sm:pb-3">
            <Link
              href={allSessionsHref}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#5C6066] transition hover:text-[#111315]"
            >
              상세 필터 <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <div className="inline-flex rounded-full bg-black/[0.06] p-0.5">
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
                <span>카드</span>
              </button>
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
                <span>일정</span>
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

        {/* Feed Body */}
        {loadingLive && previewSessions.length === 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[4/3] animate-pulse rounded-2xl bg-black/[0.05]" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-black/[0.05]" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-black/[0.04]" />
              </div>
            ))}
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white/80 p-12 text-center">
            <p className="text-[15px] font-bold text-[#111315]">
              조건에 맞는 오픈 세션이 없습니다.
            </p>
            <p className="mt-1 text-[13px] text-[#5C6066]">
              검색어를 지우거나 전체 세션에서 원하는 모임을 찾아보세요.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSportTab("all");
                  setQuery("");
                }}
                className="rounded-full bg-black/[0.06] px-4 py-2 text-[13px] font-semibold text-[#111315]"
              >
                초기화
              </button>
              <Link
                href="/sessions"
                className="rounded-full bg-[#111315] px-4 py-2 text-[13px] font-semibold text-white"
              >
                전체 세션 보기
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
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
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
        ) : (
          <div className="space-y-8">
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
                          idx === 0 ? "bg-[#111315]" : "bg-black/25"
                        }`}
                      />
                      <span className="font-display text-[15px] font-bold text-[#111315]">
                        {group.datePrimary}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#8B9098] md:pl-4 md:mt-0.5">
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
        )}

        {/* View All Sessions Link */}
        {filteredSessions.length > 0 && viewMode !== "map" && (
          <div className="pt-2 text-center">
            <Link
              href={allSessionsHref}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.12] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#111315] transition hover:border-[#111315]"
            >
              {remainingCount > 0
                ? `전체 ${filteredSessions.length}개 세션 모두 보기 (+${remainingCount}개 더)`
                : `상세 필터로 전체 ${filteredSessions.length}개 탐색`}
              <ArrowRight className="h-3.5 w-3.5 text-[#5C6066]" />
            </Link>
          </div>
        )}
      </section>

      {/* ============================================================ */}
      {/* 3. FEATURED HOSTS STRIP (4-Col) + 1-LINE HOST ₩0 BANNER      */}
      {/* ============================================================ */}
      <section className="space-y-4 border-t border-black/[0.06] pt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[19px] font-extrabold tracking-[-0.03em] text-[#111315]">
            추천 호스트 & 크루
          </h2>
          <Link
            href="/hosts"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#5C6066] hover:text-[#111315]"
          >
            전체 보기 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {hosts.slice(0, 4).map((host) => {
            const isFollowing = followedHostIds.includes(host.id);
            return (
              <div
                key={host.id}
                className="flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-white p-4 transition hover:border-black/[0.16]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/@${host.handle}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#111315] font-display text-[12px] font-bold text-[#C8FF00]"
                    >
                      {host.avatarInitials}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleFollowHost(host.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        isFollowing
                          ? "bg-black/[0.06] text-[#111315]"
                          : "bg-[#111315] text-white hover:text-[#C8FF00]"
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
                      <span className="truncate font-display text-[14px] font-bold text-[#111315] group-hover:underline">
                        {host.name}
                      </span>
                      {host.isVerified && (
                        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[12px] text-[#5C6066]">
                      {host.tagline}
                    </p>
                  </Link>
                </div>

                <p className="mt-3 pt-2.5 border-t border-black/[0.05] font-grotesk text-[11px] text-[#8B9098]">
                  누적 {host.totalSessionsHosted}회 · 출석률 {host.avgAttendanceRate}%
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Clean 1-Line Host ₩0 Banner */}
      <section className="flex flex-col gap-3 border-t border-black/[0.06] py-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-[#474B52]">
          <strong className="font-display font-bold text-[#111315]">
            호스트 · 크루 평생 월 0원
          </strong>{" "}
          — 구글폼·계좌확인·엑셀 대신 링크 하나로 세션을 운영하세요.
        </p>
        <Link
          href="/studio"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#C8FF00] px-4 py-1.5 text-[13px] font-bold text-[#111315] transition hover:brightness-95"
        >
          호스트 스튜디오 시작하기 <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>
    </div>
  );
}
