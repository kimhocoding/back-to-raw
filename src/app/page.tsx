"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Sparkles,
  ArrowRight,
  BadgeCheck,
  Zap,
  ShieldCheck,
  Radio,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { SessionCard } from "@/components/SessionCard";
import {
  HOST_TYPE_LABELS,
  SESSION_TYPE_CONFIG,
  SPORT_META_CONFIG,
  SessionType,
  SportCategory,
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

export default function DiscoverPage() {
  const { sessions, hosts, getHostById, getSessionCounts, followedHostIds, toggleFollowHost } =
    useApp();

  const [sportFilter, setSportFilter] = useState<"all" | SportCategory>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | SessionType>("all");
  const [query, setQuery] = useState("");

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions
      .filter((s) => s.status === "open")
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
      })
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }, [sessions, sportFilter, typeFilter, query, getHostById]);

  const spotlight = sessions[0];
  const spotlightHost = spotlight ? getHostById(spotlight.hostId) : undefined;
  const spotlightCounts = spotlight ? getSessionCounts(spotlight.id) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-7 space-y-8">
      {/* Kinetic Minimal Editorial Hero */}
      <section className="btr-kinetic-grid relative overflow-hidden rounded-[28px] border border-black/15 p-6 sm:p-9 text-white shadow-[0_24px_60px_-24px_rgba(12,13,12,0.45)]">
        <div className="grid gap-7 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#CCFF00] shadow-[0_0_10px_#CCFF00]" />
              <span className="font-mono text-[11px] font-semibold tracking-wider text-white/90">
                MOVE TIME OUTSIDE · ACTIVE SPORTS OS
              </span>
            </div>

            <h1 className="text-3xl sm:text-[42px] font-bold leading-[1.12] tracking-[-0.035em]">
              원초적 에너지로
              <br />
              돌아가는 <span className="text-[#CCFF00]">진짜 운동 세션.</span>
            </h1>

            <p className="max-w-xl text-[14px] sm:text-[15px] leading-relaxed text-white/72">
              술·친목 대신 땀과 성장에 집중하는 러닝·트레일·하이킹·HYROX·리커버리 커뮤니티.
              참가자는 앱 설치 없이 5초 신청, 호스트와 크루는 평생 월 0원으로 운영하세요.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="#discover-feed"
                className="inline-flex items-center gap-2 rounded-full bg-[#CCFF00] px-5 py-3 text-[13px] font-bold text-[#0C0D0C] transition hover:bg-[#B8EB00]"
              >
                이번 주 세션 탐색
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/studio/new"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-5 py-3 text-[13px] font-bold text-white transition hover:bg-white/15"
              >
                <Sparkles className="h-4 w-4 text-[#CCFF00]" />
                호스트 페이지 0원 시작
              </Link>
            </div>

            {/* Crisp Trust Stats */}
            <div className="flex flex-wrap items-center gap-5 pt-2 font-mono text-[11px] text-white/60">
              <span>
                <strong className="text-white">{sessions.length}</strong> LIVE SESSIONS
              </span>
              <span>
                <strong className="text-white">{hosts.length}</strong> VERIFIED HOSTS
              </span>
              <span>
                <strong className="text-[#CCFF00]">₩0</strong> HOST MONTHLY FEE
              </span>
            </div>
          </div>

          {/* Right Spotlight Editorial Card */}
          {spotlight && spotlightCounts && (
            <div className="lg:col-span-5">
              <Link
                href={`/s/${spotlight.slug}`}
                className="group block overflow-hidden rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md transition hover:border-[#CCFF00]/60"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={spotlight.posterUrl}
                    alt={spotlight.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00] px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-[#0C0D0C]">
                      <Radio className="h-3 w-3" />
                      SPOTLIGHT
                    </span>
                    <span className="rounded-full bg-black/70 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                      {SESSION_TYPE_CONFIG[spotlight.sessionType].badge}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="font-mono text-[11px] text-[#CCFF00]">
                      {spotlightHost?.name} · {spotlight.region}
                    </p>
                    <h2 className="mt-0.5 line-clamp-2 text-[16px] font-bold leading-snug text-white">
                      {spotlight.title}
                    </h2>
                  </div>
                </div>
                <div className="flex items-center justify-between px-4 py-3 text-[12px]">
                  <span className="font-mono text-white/75">
                    잔여 <strong className="text-[#CCFF00]">{spotlightCounts.spotsLeft}석</strong> /{" "}
                    {spotlight.capacity}명
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-white group-hover:text-[#CCFF00]">
                    5초 신청하기 <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Filter & Discovery Controls */}
      <section id="discover-feed" className="space-y-4">
        {/* Sport Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {SPORT_FILTERS.map((item) => {
            const active = sportFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSportFilter(item.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition-all ${
                  active
                    ? "bg-[#0C0D0C] text-[#CCFF00] shadow-sm"
                    : "border border-black/[0.08] bg-white text-[#5C5F5A] hover:border-black/25 hover:text-[#0C0D0C]"
                }`}
              >
                {item.id !== "all" && (
                  <span className="mr-1.5 font-mono text-[11px] opacity-75">
                    {SPORT_META_CONFIG[item.id].tag}
                  </span>
                )}
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Secondary Row: Session Type Pills + Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold transition ${
                  typeFilter === t.id
                    ? "bg-[#CCFF00] text-[#0C0D0C] ring-1 ring-black/15"
                    : "bg-black/[0.04] text-[#5C5F5A] hover:bg-black/[0.08]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8D86]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="지역, 호스트, 종목 검색..."
              className="w-full rounded-full border border-black/[0.1] bg-white py-2 pl-10 pr-4 text-[13px] outline-none transition focus:border-[#0C0D0C]"
            />
          </div>
        </div>

        {/* Editorial 3-Col Grid */}
        {filteredSessions.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-black/15 bg-white/70 p-12 text-center">
            <p className="text-base font-bold text-[#0C0D0C]">
              조건에 맞는 오픈 세션이 아직 없습니다.
            </p>
            <p className="mt-1 text-[13px] text-[#5C5F5A]">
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
                className="rounded-full border border-black/15 bg-white px-4 py-2 text-[13px] font-semibold"
              >
                필터 초기화
              </button>
              <Link
                href="/studio/new"
                className="rounded-full bg-[#0C0D0C] px-4 py-2 text-[13px] font-bold text-[#CCFF00]"
              >
                + 첫 세션 열기
              </Link>
            </div>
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

      {/* Featured Hosts & Link-in-Bio Showcase */}
      <section className="space-y-4 pt-2">
        <div className="flex items-end justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#5C5F5A]">
              LINK-IN-BIO HOSTS & CREWS
            </p>
            <h2 className="mt-0.5 text-xl font-bold tracking-tight text-[#0C0D0C]">
              지금 가장 뜨거운 액티브 호스트
            </h2>
          </div>
          <Link
            href="/hosts"
            className="inline-flex items-center gap-1 text-[13px] font-bold text-[#0C0D0C] hover:underline"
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
                className="flex flex-col justify-between rounded-[22px] border border-black/[0.08] bg-white p-4 transition hover:border-black/25"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/@${host.handle}`} className="flex items-center gap-2.5 group">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0C0D0C] font-mono text-sm font-bold text-[#CCFF00]">
                        {host.avatarInitials}
                      </span>
                      <div>
                        <div className="flex items-center gap-1">
                          <span className="text-[14px] font-bold text-[#0C0D0C] group-hover:underline">
                            {host.name}
                          </span>
                          {host.isVerified && (
                            <BadgeCheck className="h-4 w-4 text-[#2563EB]" />
                          )}
                        </div>
                        <p className="font-mono text-[11px] text-[#5C5F5A]">
                          /@{host.handle}
                        </p>
                      </div>
                    </Link>
                    <span className="rounded-full bg-[#F4F4F0] px-2 py-0.5 text-[10px] font-bold text-[#5C5F5A]">
                      {HOST_TYPE_LABELS[host.hostType]}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-[12px] leading-relaxed text-[#5C5F5A]">
                    {host.tagline}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between border-t border-black/[0.06] pt-3 font-mono text-[11px] text-[#5C5F5A]">
                    <span>세션 {host.totalSessionsHosted}회</span>
                    <span>출석 {host.avgAttendanceRate}%</span>
                    <span>팔로워 {host.followerCount.toLocaleString()}</span>
                  </div>
                  <div className="flex gap-1.5">
                    <Link
                      href={`/@${host.handle}`}
                      className="flex-1 rounded-xl bg-[#F4F4F0] py-2 text-center text-[12px] font-bold text-[#0C0D0C] transition hover:bg-[#E7E7E0]"
                    >
                      프로필 홈
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleFollowHost(host.id)}
                      className={`rounded-xl px-3 py-2 text-[12px] font-bold transition ${
                        isFollowing
                          ? "bg-[#0C0D0C] text-[#CCFF00]"
                          : "border border-black/15 bg-white text-[#0C0D0C] hover:bg-[#0C0D0C] hover:text-white"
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

      {/* Bottom Host OS Value Strip */}
      <section className="rounded-[26px] border border-black/[0.09] bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-3 py-1 font-mono text-[11px] font-bold text-[#0C0D0C]">
              FOR INFLUENCERS · COACHES · CREWS
            </span>
            <h3 className="mt-3 text-xl sm:text-2xl font-bold tracking-tight text-[#0C0D0C]">
              구글폼 · 계좌 대조 · 엑셀 · 카톡 수작업, 링크 1개로 끝내세요.
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#5C5F5A]">
              인스타그램 프로필에 <code className="rounded bg-[#F4F4F0] px-1.5 py-0.5 font-mono text-[#0C0D0C]">/@내핸들</code> 하나만 걸면 신청 수집, 안전 면책 동의, 입금 1클릭 확정, 대기자 자동 승격, 현장 출석 체크까지 평생 월 0원으로 자동화됩니다.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <div className="rounded-2xl bg-[#F4F4F0] px-4 py-3 text-center">
              <Zap className="mx-auto h-4 w-4 text-[#0C0D0C]" />
              <p className="mt-1 font-mono text-[11px] font-bold">30초 개설</p>
            </div>
            <div className="rounded-2xl bg-[#F4F4F0] px-4 py-3 text-center">
              <ShieldCheck className="mx-auto h-4 w-4 text-[#0C0D0C]" />
              <p className="mt-1 font-mono text-[11px] font-bold">면책·노쇼방어</p>
            </div>
            <Link
              href="/studio"
              className="col-span-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0C0D0C] px-6 py-4 text-[14px] font-bold text-[#CCFF00] transition hover:bg-black/85"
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
