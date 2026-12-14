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
      {/* 1. HYBRID 2 MAIN DASHBOARD: FLOATING DARK KINETIC HERO       */}
      {/* ============================================================ */}
      <section className="relative overflow-hidden rounded-[28px] border border-white/[0.12] bg-[#111211]">
        <img
          src="/posters/hyrox.jpg"
          alt="Back to Raw"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080808] via-[#080808]/85 to-[#080808]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-transparent" />

        <div className="relative grid gap-6 p-6 sm:p-9 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#CCFF00]/30 bg-[#CCFF00]/10 px-3 py-1 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#CCFF00] shadow-[0_0_10px_#CCFF00]" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#CCFF00]">
                MOVE TIME OUTSIDE · {openSessions.length} LIVE SESSIONS
              </span>
            </div>

            <h1 className="text-3xl sm:text-[44px] font-black leading-[1.08] tracking-[-0.035em] text-white">
              원초적 에너지로
              <br />
              돌아가는 <span className="text-[#CCFF00]">시간.</span>
            </h1>

            <p className="max-w-lg text-[14px] sm:text-[15px] leading-relaxed text-[#A0A49E]">
              술·친목 없이 땀과 성장에 몰입하는 러닝·트레일·하이킹·HYROX·리커버리 세션.
              참가자는 설치 없이 5초 신청, 호스트와 크루는 평생 월 0원으로 운영하세요.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="#schedule"
                className="inline-flex items-center gap-2 rounded-full bg-[#CCFF00] px-5 py-3 text-[13px] font-extrabold text-[#080808] transition hover:bg-[#B8EB00]"
              >
                이번 주 타임라인 보기
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/studio/new"
                className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/[0.04] px-5 py-3 text-[13px] font-bold text-white backdrop-blur transition hover:border-white/35 hover:bg-white/10"
              >
                <Sparkles className="h-4 w-4 text-[#CCFF00]" />
                호스트 페이지 0원 시작
              </Link>
            </div>
          </div>

          {/* Right: Next Drop Glass Card */}
          {spotlight && spotlightCounts && (
            <div className="lg:col-span-5">
              <Link
                href={`/s/${spotlight.slug}`}
                className="group block overflow-hidden rounded-2xl border border-white/[0.14] bg-black/65 backdrop-blur-xl transition hover:border-[#CCFF00]/50"
              >
                <div className="relative h-40 w-full overflow-hidden">
                  <img
                    src={spotlight.posterUrl}
                    alt={spotlight.title}
                    className="h-full w-full object-cover opacity-85 transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
                  <div className="absolute left-3 right-3 top-3 flex items-center justify-between">
                    <span className="rounded-full bg-[#CCFF00] px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-[#080808]">
                      NEXT DROP
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#CCFF00]">
                      <Flame className="h-3 w-3" /> 잔여 {spotlightCounts.spotsLeft}석
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="font-mono text-[10px] text-[#CCFF00]">
                      {spotlightHost?.name} · {formatSessionDate(spotlight.startsAt)}
                    </p>
                    <h2 className="mt-0.5 line-clamp-1 text-[16px] font-bold text-white">
                      {spotlight.title}
                    </h2>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-white/[0.08] px-4 py-3 font-mono text-[11px]">
                  <span className="text-[#A0A49E]">
                    {spotlight.locationName}
                  </span>
                  <span className="font-bold text-white group-hover:text-[#CCFF00]">
                    5초 신청 →
                  </span>
                </div>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. FEATURED DROPS + 4-COL DISCIPLINE BENTO GRID              */}
      {/* ============================================================ */}
      <section className="space-y-6">
        {/* Featured 3-Col */}
        <div className="space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#6C706A]">
                CURATED THIS WEEK
              </p>
              <h2 className="mt-0.5 text-lg font-bold tracking-tight text-white">
                지금 주목받는 추천 드롭
              </h2>
            </div>
            <a
              href="#schedule"
              className="font-mono text-[11px] font-bold text-[#CCFF00] hover:underline"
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
                  className="group overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111211] transition hover:border-white/25"
                >
                  <div className="relative h-36 overflow-hidden bg-[#080808]">
                    <img
                      src={s.posterUrl}
                      alt={s.title}
                      className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111211] via-transparent to-black/30" />
                    <div className="absolute left-3 right-3 top-3 flex items-center justify-between">
                      <span className="rounded-full border border-white/15 bg-black/70 px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                        {SPORT_META_CONFIG[s.sportCategory].tag}
                      </span>
                      {counts.spotsLeft <= 4 && counts.spotsLeft > 0 && (
                        <span className="rounded-full bg-[#CCFF00] px-2 py-0.5 font-mono text-[9px] font-extrabold text-[#080808]">
                          잔여 {counts.spotsLeft}석
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-3.5">
                    <p className="font-mono text-[10px] text-[#A0A49E]">
                      {formatSessionDate(s.startsAt)} ·{" "}
                      {formatPriceLabel(s.pricingType, s.priceKrw)}
                    </p>
                    <h3 className="mt-1 line-clamp-1 text-[14px] font-bold text-white group-hover:text-[#CCFF00] transition-colors">
                      {s.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#6C706A]">
                      {host?.name} · {s.region}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* 4-Col Discipline Bento Grid */}
        <div className="space-y-3">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#6C706A]">
            EXPLORE BY DISCIPLINE
          </p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {disciplines.map((d) => (
              <button
                key={d.code}
                type="button"
                onClick={() => selectDiscipline(d.filter)}
                className={`group rounded-2xl border p-4 text-left transition ${
                  sportFilter === d.filter
                    ? "border-[#CCFF00] bg-[#CCFF00]/10"
                    : "border-white/[0.09] bg-[#111211] hover:border-white/25 hover:bg-[#151715]"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#6C706A]">{d.num}</span>
                  <span className="font-bold text-[#CCFF00]">{d.count} OPEN</span>
                </div>
                <p className="mt-3 font-mono text-[10px] text-[#A0A49E]">{d.code}</p>
                <p className="mt-0.5 flex items-center justify-between text-[15px] font-bold text-white">
                  {d.name}
                  <ArrowUpRight className="h-4 w-4 text-[#6C706A] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#CCFF00]" />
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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#6C706A]">
              SEOUL ACTIVE TIMELINE
            </p>
            <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-white">
              이번 주 서울 액티브 세션
            </h2>
          </div>

          {/* View Mode Toggle: Timeline (Luma) vs Poster Grid */}
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full border border-white/[0.1] bg-[#111211] p-1">
              <button
                type="button"
                onClick={() => setViewMode("timeline")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  viewMode === "timeline"
                    ? "bg-white text-[#080808]"
                    : "text-[#A0A49E] hover:text-white"
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" /> 타임라인
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  viewMode === "grid"
                    ? "bg-white text-[#080808]"
                    : "text-[#A0A49E] hover:text-white"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> 포스터
              </button>
            </div>
          </div>
        </div>

        {/* Sport Category Filter Pills (5% Volt on Active) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {SPORT_FILTERS.map((item) => {
            const active = sportFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSportFilter(item.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 font-mono text-[12px] font-bold transition-all ${
                  active
                    ? "bg-[#CCFF00] text-[#080808]"
                    : "border border-white/[0.1] bg-[#111211] text-[#A0A49E] hover:border-white/25 hover:text-white"
                }`}
              >
                {item.tag ? `${item.tag} · ${item.label}` : item.label}
              </button>
            );
          })}
        </div>

        {/* Type Pills + Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold transition ${
                  typeFilter === t.id
                    ? "border border-white/25 bg-white/12 text-white"
                    : "bg-white/[0.03] text-[#A0A49E] hover:bg-white/[0.07] hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C706A]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="지역, 호스트, 종목 검색..."
              className="w-full rounded-full border border-white/[0.1] bg-[#111211] py-2 pl-10 pr-4 text-[13px] text-white placeholder:text-[#6C706A] outline-none transition focus:border-[#CCFF00]"
            />
          </div>
        </div>

        {/* Empty State vs Luma Date Timeline vs Poster Grid */}
        {filteredSessions.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-[#111211] p-12 text-center">
            <p className="text-base font-bold text-white">
              조건에 맞는 오픈 세션이 아직 없습니다.
            </p>
            <p className="mt-1 text-[13px] text-[#A0A49E]">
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
                className="rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-[13px] font-semibold text-white"
              >
                필터 초기화
              </button>
              <Link
                href="/studio/new"
                className="rounded-full bg-[#CCFF00] px-4 py-2 text-[13px] font-extrabold text-[#080808]"
              >
                + 첫 세션 열기
              </Link>
            </div>
          </div>
        ) : viewMode === "timeline" ? (
          /* SIGNATURE LUMA VERTICAL DATE TIMELINE IN OBSIDIAN DARK */
          <div className="space-y-7 pt-1">
            {dateGroups.map((group, groupIdx) => (
              <div key={group.key} className="grid gap-3 md:grid-cols-12 md:gap-5">
                {/* Left Sticky Date Rail */}
                <div className="md:col-span-3">
                  <div className="md:sticky md:top-24">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          groupIdx === 0
                            ? "bg-[#CCFF00] shadow-[0_0_12px_#CCFF00]"
                            : "bg-white/35"
                        }`}
                      />
                      <span className="font-mono text-[14px] font-bold tracking-tight text-white">
                        {group.dateEn}
                      </span>
                      <span className="font-mono text-[11px] font-medium text-[#6C706A]">
                        {group.dayEn}
                      </span>
                    </div>
                    <p className="mt-0.5 pl-5 text-[12px] text-[#A0A49E]">
                      {group.dateKo}
                    </p>
                  </div>
                </div>

                {/* Right Horizontal Luma Session Cards */}
                <div className="md:col-span-9 border-l border-dashed border-white/[0.14] pl-4 sm:pl-6 space-y-3">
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
          /* 3-Col Editorial Poster Grid */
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
      {/* 4. FEATURED HOSTS (LINK-IN-BIO DIRECTORY STRIP)              */}
      {/* ============================================================ */}
      <section className="space-y-4 pt-2">
        <div className="flex items-end justify-between">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#6C706A]">
              LINK-IN-BIO HOSTS & CREWS
            </p>
            <h2 className="mt-0.5 text-xl font-bold tracking-tight text-white">
              지금 가장 뜨거운 액티브 호스트
            </h2>
          </div>
          <Link
            href="/hosts"
            className="inline-flex items-center gap-1 font-mono text-[12px] font-bold text-[#CCFF00] hover:underline"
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
                className="flex flex-col justify-between rounded-[22px] border border-white/[0.09] bg-[#111211] p-4 transition hover:border-white/25"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/@${host.handle}`} className="flex items-center gap-2.5 group">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#080808] font-mono text-xs font-bold text-[#CCFF00]">
                        {host.avatarInitials}
                      </span>
                      <div>
                        <div className="flex items-center gap-1">
                          <span className="text-[14px] font-bold text-white group-hover:text-[#CCFF00] transition-colors">
                            {host.name}
                          </span>
                          {host.isVerified && (
                            <BadgeCheck className="h-3.5 w-3.5 text-[#3B82F6]" />
                          )}
                        </div>
                        <p className="font-mono text-[10px] text-[#6C706A]">
                          /@{host.handle}
                        </p>
                      </div>
                    </Link>
                    <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] font-semibold text-[#A0A49E]">
                      {HOST_TYPE_LABELS[host.hostType]}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-[12px] leading-relaxed text-[#A0A49E]">
                    {host.tagline}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between border-t border-white/[0.07] pt-3 font-mono text-[10px] text-[#6C706A]">
                    <span>세션 {host.totalSessionsHosted}회</span>
                    <span>출석 {host.avgAttendanceRate}%</span>
                    <span>{host.followerCount.toLocaleString()}</span>
                  </div>
                  <div className="flex gap-1.5">
                    <Link
                      href={`/@${host.handle}`}
                      className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-center text-[12px] font-bold text-white transition hover:bg-white/10"
                    >
                      프로필 홈
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleFollowHost(host.id)}
                      className={`rounded-xl px-3 py-2 text-[12px] font-bold transition ${
                        isFollowing
                          ? "bg-[#CCFF00] text-[#080808]"
                          : "border border-white/15 bg-transparent text-white hover:border-[#CCFF00] hover:text-[#CCFF00]"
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
      {/* 5. HOST OS 0-WON VALUE STRIP                                 */}
      {/* ============================================================ */}
      <section className="btr-dark-grid rounded-[26px] border border-white/[0.1] p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/30 bg-[#CCFF00]/10 px-3 py-1 font-mono text-[10px] font-bold text-[#CCFF00]">
              FOR INFLUENCERS · COACHES · CREWS · ₩0/MO
            </span>
            <h3 className="mt-3 text-xl sm:text-2xl font-bold tracking-tight text-white">
              구글폼 · 계좌 대조 · 엑셀 · 카톡 수작업, 링크 1개로 끝내세요.
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#A0A49E]">
              인스타그램 프로필에{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-white">
                /@내핸들
              </code>{" "}
              하나만 걸면 신청 수집, 안전 면책 동의, 입금 1클릭 확정, 대기자 자동 승격, 현장 출석 체크까지 평생 월 0원으로 자동화됩니다.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <div className="rounded-2xl border border-white/[0.08] bg-black/50 px-4 py-3 text-center">
              <Zap className="mx-auto h-4 w-4 text-[#CCFF00]" />
              <p className="mt-1 font-mono text-[11px] font-bold text-white">30초 개설</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-black/50 px-4 py-3 text-center">
              <ShieldCheck className="mx-auto h-4 w-4 text-[#CCFF00]" />
              <p className="mt-1 font-mono text-[11px] font-bold text-white">면책·노쇼방어</p>
            </div>
            <Link
              href="/studio"
              className="col-span-2 inline-flex items-center justify-center gap-2 rounded-full bg-[#CCFF00] px-6 py-3.5 text-[13px] font-extrabold text-[#080808] transition hover:bg-[#B8EB00]"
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
