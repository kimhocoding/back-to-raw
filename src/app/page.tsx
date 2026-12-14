"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Sparkles,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Zap,
  ShieldCheck,
  LayoutList,
  LayoutGrid,
  Flame,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { SessionCard } from "@/components/SessionCard";
import { TimelineSessionRow } from "@/components/TimelineSessionRow";
import {
  HOST_TYPE_LABELS,
  SPORT_META_CONFIG,
  SessionItem,
  SessionType,
  SportCategory,
} from "@/lib/types";
import { formatPriceLabel, formatSessionDate } from "@/lib/format";

const SPORT_FILTERS: Array<{ id: "all" | SportCategory; label: string; tag?: string }> = [
  { id: "all", label: "ALL" },
  { id: "running", label: "러닝", tag: "RUN" },
  { id: "trail", label: "트레일", tag: "TRAIL" },
  { id: "hiking", label: "하이킹", tag: "HIKE" },
  { id: "hyrox", label: "HYROX", tag: "HYROX" },
  { id: "wellness", label: "리커버리", tag: "FLOW" },
  { id: "cycling", label: "사이클", tag: "RIDE" },
  { id: "climbing", label: "클라이밍", tag: "CLIMB" },
];

const TYPE_FILTERS: Array<{ id: "all" | SessionType; label: string }> = [
  { id: "all", label: "전체 유형" },
  { id: "influencer", label: "인플루언서" },
  { id: "crew_regular", label: "크루 정기" },
  { id: "paid_class", label: "유료 클래스" },
  { id: "brand_trial", label: "브랜드 시착" },
];

const MONTHS_EN = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DAYS_EN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const DAYS_KO = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

function groupByDate(list: SessionItem[]) {
  const map = new Map<
    string,
    { key: string; dateEn: string; dayEn: string; dateKo: string; items: SessionItem[] }
  >();
  for (const s of list) {
    const d = new Date(s.startsAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        dateEn: `${MONTHS_EN[d.getMonth()]} ${String(d.getDate()).padStart(2, "0")}`,
        dayEn: DAYS_EN[d.getDay()],
        dateKo: `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAYS_KO[d.getDay()]}`,
        items: [],
      });
    }
    map.get(key)!.items.push(s);
  }
  return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
}

export default function DiscoverPage() {
  const {
    sessions,
    hosts,
    getHostById,
    getSessionCounts,
    followedHostIds,
    toggleFollowHost,
  } = useApp();

  const [sportFilter, setSportFilter] = useState<"all" | SportCategory>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | SessionType>("all");
  const [viewMode, setViewMode] = useState<"timeline" | "grid">("timeline");
  const [query, setQuery] = useState("");

  const openSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.status === "open")
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return openSessions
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
  }, [openSessions, sportFilter, typeFilter, query, getHostById]);

  const dateGroups = useMemo(() => groupByDate(filteredSessions), [filteredSessions]);

  const spotlight = openSessions[0];
  const spotlightHost = spotlight ? getHostById(spotlight.hostId) : undefined;
  const spotlightCounts = spotlight ? getSessionCounts(spotlight.id) : null;

  const featuredDrops = openSessions.slice(0, 3);

  const disciplines: Array<{
    num: string;
    code: string;
    name: string;
    filter: SportCategory;
    count: number;
  }> = [
    {
      num: "01",
      code: "RUN",
      name: "러닝 · 트랙",
      filter: "running",
      count: openSessions.filter((s) => s.sportCategory === "running").length,
    },
    {
      num: "02",
      code: "TRAIL & HIKE",
      name: "트레일 · 하이킹",
      filter: "trail",
      count: openSessions.filter(
        (s) => s.sportCategory === "trail" || s.sportCategory === "hiking"
      ).length,
    },
    {
      num: "03",
      code: "HYROX",
      name: "HYROX · 피트니스",
      filter: "hyrox",
      count: openSessions.filter((s) => s.sportCategory === "hyrox").length,
    },
    {
      num: "04",
      code: "FLOW",
      name: "요가 · 리커버리",
      filter: "wellness",
      count: openSessions.filter((s) => s.sportCategory === "wellness").length,
    },
  ];

  const selectDiscipline = (cat: SportCategory) => {
    setSportFilter(cat);
    const el = document.getElementById("schedule");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-7 space-y-10">
      {/* ============================================================ */}
      {/* 1. HYBRID 1 MAIN DASHBOARD: NYC STREET SPLIT HERO            */}
      {/* ============================================================ */}
      <section className="overflow-hidden border border-[#0A0A0A] bg-white shadow-[6px_6px_0px_#0A0A0A]">
        {/* Top Micro Telemetry Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0A0A0A] bg-[#F6F6F2] px-4 py-2 font-mono text-[10px] font-bold">
          <span className="inline-flex items-center gap-1.5 text-[#0A0A0A]">
            <span className="h-2 w-2 rounded-full bg-[#FF4500] animate-pulse" />
            LIVE: SEOUL // {openSessions.length} ACTIVE SESSIONS OPEN THIS WEEK
          </span>
          <span className="text-[#52544F]">
            HOST FEE: <strong className="text-[#0A0A0A]">₩0/MO</strong> · 5-SEC RSVP
          </span>
        </div>

        <div className="grid lg:grid-cols-12">
          {/* Left Editorial Typo Block */}
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 lg:border-r lg:border-[#0A0A0A]">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF4500]">
                BACK TO RAW // ACTIVE SPORTS OS
              </p>
              <h1 className="mt-2.5 text-[38px] sm:text-[50px] font-black leading-[0.95] tracking-[-0.045em] text-[#0A0A0A]">
                MOVE TIME
                <br />
                OUTSIDE.
              </h1>
              <p className="mt-4 max-w-md text-[14px] leading-relaxed text-[#52544F]">
                술·친목 대신 <strong className="text-[#0A0A0A]">원초적 에너지와 성장</strong>에 몰입하는 러닝·트레일·하이킹·HYROX·리커버리 세션.
                설치 없이 5초 신청, 호스트와 크루는 평생 월 0원.
              </p>
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="#schedule"
                  className="inline-flex items-center gap-2 bg-[#0A0A0A] px-5 py-3 font-mono text-[12px] font-bold text-white transition hover:bg-[#FF4500]"
                >
                  이번 주 타임라인 보기
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/studio/new"
                  className="inline-flex items-center gap-1.5 border border-[#0A0A0A] bg-white px-4 py-3 font-mono text-[12px] font-bold text-[#0A0A0A] transition hover:bg-[#F6F6F2]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#FF4500]" />
                  호스트 0원 시작
                </Link>
              </div>
              <p className="font-mono text-[10px] font-semibold text-[#7C7F78]">
                BACK TO RAW // COMMUNITY TRAINING PLATFORM // SEOUL
              </p>
            </div>
          </div>

          {/* Right Candid 35mm Editorial Hero Photo + Spotlight Drop */}
          {spotlight && spotlightCounts && (
            <Link
              href={`/s/${spotlight.slug}`}
              className="group relative flex min-h-[270px] flex-col justify-end overflow-hidden border-t border-[#0A0A0A] bg-[#0A0A0A] lg:col-span-6 lg:border-t-0"
            >
              <img
                src="/posters/run-club.jpg"
                alt={spotlight.title}
                className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15" />

              <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
                <span className="bg-[#FF4500] px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                  NEXT FEATURED DROP
                </span>
                <span className="inline-flex items-center gap-1 bg-black/75 px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                  <Flame className="h-3 w-3 text-[#FF4500]" /> 잔여 {spotlightCounts.spotsLeft}석
                </span>
              </div>

              <div className="relative p-5 text-white">
                <p className="font-mono text-[11px] text-white/80">
                  {spotlightHost?.name} · {formatSessionDate(spotlight.startsAt)}
                </p>
                <h2 className="mt-1 text-lg sm:text-xl font-black leading-snug tracking-tight group-hover:underline">
                  {spotlight.title}
                </h2>
                <div className="mt-2.5 flex items-center justify-between border-t border-white/20 pt-2.5 font-mono text-[11px]">
                  <span className="text-white/75">{spotlight.locationName}</span>
                  <span className="font-bold text-white group-hover:text-[#FF4500]">
                    5초 신청 →
                  </span>
                </div>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. FEATURED DROPS + 4-COL DISCIPLINE BENTO GRID              */}
      {/* ============================================================ */}
      <section className="space-y-6">
        {/* Featured 3-Col */}
        <div className="space-y-3">
          <div className="flex items-end justify-between border-b border-[#0A0A0A] pb-2.5">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
                CURATED THIS WEEK
              </p>
              <h2 className="text-lg font-black tracking-tight text-[#0A0A0A]">
                지금 주목받는 추천 드롭
              </h2>
            </div>
            <a
              href="#schedule"
              className="font-mono text-[11px] font-bold text-[#0A0A0A] hover:text-[#FF4500]"
            >
              전체 타임라인 →
            </a>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {featuredDrops.map((s) => {
              const host = getHostById(s.hostId);
              const counts = getSessionCounts(s.id);
              return (
                <Link
                  key={s.id}
                  href={`/s/${s.slug}`}
                  className="group overflow-hidden border border-[#0A0A0A] bg-white transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#0A0A0A]"
                >
                  <div className="relative h-36 overflow-hidden border-b border-[#0A0A0A] bg-[#0A0A0A]">
                    <img
                      src={s.posterUrl}
                      alt={s.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute left-2.5 right-2.5 top-2.5 flex items-center justify-between">
                      <span className="bg-[#0A0A0A] px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                        {SPORT_META_CONFIG[s.sportCategory].tag}
                      </span>
                      {counts.spotsLeft <= 4 && counts.spotsLeft > 0 && (
                        <span className="bg-[#FF4500] px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                          잔여 {counts.spotsLeft}석
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-3.5">
                    <p className="font-mono text-[10px] font-semibold text-[#52544F]">
                      {formatSessionDate(s.startsAt)} ·{" "}
                      {formatPriceLabel(s.pricingType, s.priceKrw)}
                    </p>
                    <h3 className="mt-1 line-clamp-1 text-[14px] font-black tracking-tight text-[#0A0A0A] group-hover:text-[#FF4500] transition-colors">
                      {s.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#52544F]">
                      {host?.name} · {s.region}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* 4-Col Architectural Discipline Bento Grid */}
        <div className="space-y-3">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
            EXPLORE BY DISCIPLINE
          </p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {disciplines.map((d) => (
              <button
                key={d.code}
                type="button"
                onClick={() => selectDiscipline(d.filter)}
                className={`group border border-[#0A0A0A] p-4 text-left transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#0A0A0A] ${
                  sportFilter === d.filter
                    ? "bg-[#0A0A0A] text-white"
                    : "bg-white text-[#0A0A0A]"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className={sportFilter === d.filter ? "text-white/55" : "text-[#7C7F78]"}>
                    {d.num}
                  </span>
                  <span className="font-bold text-[#FF4500]">{d.count} OPEN</span>
                </div>
                <p
                  className={`mt-3 font-mono text-[10px] font-bold ${
                    sportFilter === d.filter ? "text-white/65" : "text-[#52544F]"
                  }`}
                >
                  {d.code}
                </p>
                <p className="mt-0.5 flex items-center justify-between text-[15px] font-black tracking-tight">
                  {d.name}
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. SIGNATURE LUMA DATE TIMELINE (WITH VIEW TOGGLE)           */}
      {/* ============================================================ */}
      <section id="schedule" className="scroll-mt-20 space-y-5">
        <div className="flex flex-col gap-4 border-b border-[#0A0A0A] pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
              SEOUL ACTIVE SCHEDULE // LUMA TIMELINE
            </p>
            <h2 className="mt-0.5 text-2xl font-black tracking-[-0.03em] text-[#0A0A0A]">
              이번 주 서울 액티브 세션
            </h2>
          </div>

          <div className="inline-flex border border-[#0A0A0A] bg-white p-0.5 self-start">
            <button
              type="button"
              onClick={() => setViewMode("timeline")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                viewMode === "timeline"
                  ? "bg-[#0A0A0A] text-white"
                  : "text-[#52544F] hover:text-[#0A0A0A]"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" /> 타임라인
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                viewMode === "grid"
                  ? "bg-[#0A0A0A] text-white"
                  : "text-[#52544F] hover:text-[#0A0A0A]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> 포스터
            </button>
          </div>
        </div>

        {/* Square Architectural Sport Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {SPORT_FILTERS.map((item) => {
            const active = sportFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSportFilter(item.id)}
                className={`shrink-0 border border-[#0A0A0A] px-3.5 py-1.5 font-mono text-[11px] font-bold transition ${
                  active
                    ? "bg-[#0A0A0A] text-white"
                    : "bg-white text-[#0A0A0A] hover:bg-[#ECECE6]"
                }`}
              >
                {item.tag ? `${item.tag} · ${item.label}` : item.label}
              </button>
            );
          })}
        </div>

        {/* Secondary Type Filter + Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`shrink-0 px-3 py-1.5 text-[12px] font-bold transition ${
                  typeFilter === t.id
                    ? "bg-[#FF4500] text-white"
                    : "border border-[#0A0A0A]/20 bg-white text-[#52544F] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C7F78]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="지역, 호스트, 종목 검색..."
              className="w-full border border-[#0A0A0A] bg-white py-2 pl-10 pr-4 text-[13px] outline-none placeholder:text-[#7C7F78] focus:ring-1 focus:ring-[#0A0A0A]"
            />
          </div>
        </div>

        {/* Empty State vs Luma Date Timeline vs Poster Grid */}
        {filteredSessions.length === 0 ? (
          <div className="border border-dashed border-[#0A0A0A] bg-white p-12 text-center">
            <p className="text-base font-black text-[#0A0A0A]">
              조건에 맞는 오픈 세션이 아직 없습니다.
            </p>
            <p className="mt-1 text-[13px] text-[#52544F]">
              필터를 초기화하거나, 이 종목의 첫 번째 호스트로 세션을 열어보세요!
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSportFilter("all");
                  setTypeFilter("all");
                  setQuery("");
                }}
                className="border border-[#0A0A0A] bg-white px-4 py-2 font-mono text-[12px] font-bold"
              >
                필터 초기화
              </button>
              <Link
                href="/studio/new"
                className="bg-[#0A0A0A] px-4 py-2 font-mono text-[12px] font-bold text-white hover:bg-[#FF4500]"
              >
                + 첫 세션 열기
              </Link>
            </div>
          </div>
        ) : viewMode === "timeline" ? (
          /* SIGNATURE LUMA VERTICAL DATE TIMELINE IN HYBRID 1 STREET GRID */
          <div className="space-y-7 pt-1">
            {dateGroups.map((group, groupIdx) => (
              <div key={group.key} className="grid gap-3 md:grid-cols-12 md:gap-5">
                {/* Left Sticky Date Rail */}
                <div className="md:col-span-3">
                  <div className="md:sticky md:top-22">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          groupIdx === 0 ? "bg-[#FF4500]" : "bg-[#0A0A0A]"
                        }`}
                      />
                      <span className="font-mono text-[14px] font-black tracking-tight text-[#0A0A0A]">
                        {group.dateEn}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#7C7F78]">
                        {group.dayEn}
                      </span>
                    </div>
                    <p className="mt-0.5 pl-5 text-[12px] font-medium text-[#52544F]">
                      {group.dateKo}
                    </p>
                  </div>
                </div>

                {/* Right Horizontal Luma Session Rows */}
                <div className="md:col-span-9 border-l border-dashed border-[#0A0A0A]/35 pl-4 sm:pl-6 space-y-3">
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
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSessions.map((session) => {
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
      </section>

      {/* ============================================================ */}
      {/* 4. FEATURED HOSTS (BENTO LINK-IN-BIO STRIP)                  */}
      {/* ============================================================ */}
      <section className="space-y-4 pt-2">
        <div className="flex items-end justify-between border-b border-[#0A0A0A] pb-2.5">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
              LINK-IN-BIO HOSTS & CREWS
            </p>
            <h2 className="mt-0.5 text-xl font-black tracking-tight text-[#0A0A0A]">
              지금 가장 뜨거운 액티브 호스트
            </h2>
          </div>
          <Link
            href="/hosts"
            className="inline-flex items-center gap-1 font-mono text-[12px] font-bold text-[#0A0A0A] hover:text-[#FF4500]"
          >
            전체 호스트 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {hosts.map((host) => {
            const isFollowing = followedHostIds.includes(host.id);
            return (
              <div
                key={host.id}
                className="flex flex-col justify-between border border-[#0A0A0A] bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#0A0A0A]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/@${host.handle}`} className="flex items-center gap-2.5 group">
                      <span className="flex h-10 w-10 items-center justify-center bg-[#0A0A0A] font-mono text-xs font-black text-white">
                        {host.avatarInitials}
                      </span>
                      <div>
                        <div className="flex items-center gap-1">
                          <span className="text-[14px] font-black text-[#0A0A0A] group-hover:text-[#FF4500]">
                            {host.name}
                          </span>
                          {host.isVerified && (
                            <BadgeCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                          )}
                        </div>
                        <p className="font-mono text-[10px] text-[#52544F]">
                          /@{host.handle}
                        </p>
                      </div>
                    </Link>
                    <span className="border border-[#0A0A0A]/25 bg-[#F6F6F2] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0A0A0A]">
                      {HOST_TYPE_LABELS[host.hostType]}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-[12px] leading-relaxed text-[#52544F]">
                    {host.tagline}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between border-t border-[#0A0A0A]/15 pt-3 font-mono text-[10px] font-semibold text-[#52544F]">
                    <span>세션 {host.totalSessionsHosted}회</span>
                    <span>출석 {host.avgAttendanceRate}%</span>
                    <span>{host.followerCount.toLocaleString()}</span>
                  </div>
                  <div className="flex gap-1.5">
                    <Link
                      href={`/@${host.handle}`}
                      className="flex-1 border border-[#0A0A0A] bg-[#F6F6F2] py-2 text-center font-mono text-[11px] font-bold text-[#0A0A0A] hover:bg-[#ECECE6]"
                    >
                      프로필 홈
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleFollowHost(host.id)}
                      className={`px-3 py-2 font-mono text-[11px] font-bold transition ${
                        isFollowing
                          ? "bg-[#FF4500] text-white"
                          : "bg-[#0A0A0A] text-white hover:bg-[#FF4500]"
                      }`}
                    >
                      {isFollowing ? "알림 ON" : "팔로우"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 5. HOST OS 0-WON ARCHITECTURAL BANNER                        */}
      {/* ============================================================ */}
      <section className="btr-paper-grid border border-[#0A0A0A] p-6 sm:p-8 shadow-[6px_6px_0px_#0A0A0A]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-3 py-1 font-mono text-[10px] font-bold text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4500]" />
              FOR INFLUENCERS · COACHES · CREWS · ₩0/MO
            </span>
            <h3 className="mt-3 text-xl sm:text-2xl font-black tracking-tight text-[#0A0A0A]">
              구글폼 · 계좌 대조 · 엑셀 · 카톡 수작업, 링크 1개로 끝내세요.
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#52544F]">
              인스타그램 프로필에{" "}
              <code className="border border-[#0A0A0A]/25 bg-white px-1.5 py-0.5 font-mono font-bold text-[#0A0A0A]">
                /@내핸들
              </code>{" "}
              하나만 걸면 신청 수집, 안전 면책 동의, 입금 1클릭 확정, 대기자 자동 승격, 현장 출석 체크까지 평생 월 0원으로 자동화됩니다.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <div className="border border-[#0A0A0A] bg-white px-4 py-3 text-center">
              <Zap className="mx-auto h-4 w-4 text-[#FF4500]" />
              <p className="mt-1 font-mono text-[11px] font-bold">30초 개설</p>
            </div>
            <div className="border border-[#0A0A0A] bg-white px-4 py-3 text-center">
              <ShieldCheck className="mx-auto h-4 w-4 text-[#FF4500]" />
              <p className="mt-1 font-mono text-[11px] font-bold">면책·노쇼방어</p>
            </div>
            <Link
              href="/studio"
              className="col-span-2 inline-flex items-center justify-center gap-2 bg-[#0A0A0A] px-6 py-4 font-mono text-[13px] font-bold text-white transition hover:bg-[#FF4500]"
            >
              호스트 스튜디오 열기
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
