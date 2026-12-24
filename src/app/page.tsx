"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useApp } from "@/lib/store";
import { EditorialSessionCard } from "@/components/EditorialSessionCard";
import {
  getPillarConfig,
  getPillarForCategory,
  WELLNESS_PILLARS,
  WellnessPillarId,
} from "@/lib/types";
import { getEffectiveSessionStart, isPastSingleSession } from "@/lib/format";

const ARCHITECTURAL_FLOW_STEPS = [
  {
    id: "create",
    number: "01",
    label: "생성",
    detail: "필수 5항목으로 30초 만에 초대장 완성",
  },
  {
    id: "share",
    number: "02",
    label: "공유",
    detail: "초대 링크 · 9:16 인스타 포스터 · 단톡 공지 1초 복사",
  },
  {
    id: "manage",
    number: "03",
    label: "참가자 관리",
    detail: "수수료 0% 계좌·송금 링크 확인과 대기자 자동 승격",
  },
  {
    id: "alimtalk",
    number: "04",
    label: "알림톡",
    detail: "확정 · 리마인더 · 현장 공지 카카오 알림톡 발송",
  },
  {
    id: "checkin",
    number: "05",
    label: "현장 출석",
    detail: "스마트폰 한 손 원터치 출석과 QR 체크인",
  },
  {
    id: "photos",
    number: "06",
    label: "사진 공유",
    detail: "세션 종료 후 단체사진 공유 포토 앨범",
  },
] as const;

export default function ProductHomePage() {
  const {
    hydrated,
    loadingLive,
    sessions,
    myHostProfile,
    isAuthenticated,
    getHostById,
    getSessionCounts,
  } = useApp();

  const [selectedPillar, setSelectedPillar] = useState<"all" | WellnessPillarId>("all");
  const [nowMs] = useState(() => Date.now());

  const allPublicSessions = useMemo(() => {
    const visible = sessions.filter(
      (s) =>
        s.status === "open" &&
        s.visibility !== "members_only" &&
        s.isPublicExplore !== false
    );

    const upcoming = visible
      .filter((s) => !isPastSingleSession(s, nowMs))
      .sort((a, b) =>
        getEffectiveSessionStart(a, nowMs).localeCompare(
          getEffectiveSessionStart(b, nowMs)
        )
      );
    const recentPast = visible
      .filter((s) => isPastSingleSession(s, nowMs))
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));

    return [...upcoming, ...recentPast];
  }, [sessions, nowMs]);

  const publicExploreSessions = useMemo(() => {
    if (selectedPillar === "all") return allPublicSessions;
    return allPublicSessions.filter(
      (s) => getPillarForCategory(s.sportCategory) === selectedPillar
    );
  }, [allPublicSessions, selectedPillar]);

  const showFeedSkeleton = !hydrated || (loadingLive && sessions.length === 0);
  const activePillarObj =
    selectedPillar !== "all" ? getPillarConfig(selectedPillar) : null;

  const featuredSession = allPublicSessions[0] ?? null;
  const featuredPillar = featuredSession
    ? getPillarConfig(getPillarForCategory(featuredSession.sportCategory))
    : getPillarConfig("move");
  const featuredPoster = featuredSession?.posterUrl || "/posters/run-club.jpg";
  const featuredTitle = featuredSession?.title || "한강 선라이즈 5K";
  const featuredRegion = featuredSession ? featuredSession.region : "서울 반포";
  const featuredHref = featuredSession
    ? `/s/${encodeURIComponent(featuredSession.slug)}`
    : "/explore";

  return (
    <div className="bg-[#F6F4EF] text-[#161614]">
      {/* SECTION 1: CENTRAL TYPOGRAPHY SANCTUARY + SINGLE UNADORNED EDITORIAL PHOTO PLATE */}
      <section
        data-testid="dawn-mist-hero"
        className="mx-auto max-w-[1200px] px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-24"
      >
        <div className="mx-auto max-w-[740px] text-center">
          <p className="font-jakarta text-[11px] font-semibold uppercase tracking-[0.18em] text-[#64615B]">
            WELLNESS COMMUNITY OS
          </p>

          <h1 className="mt-5 text-[34px] font-semibold leading-[1.14] tracking-[-0.038em] text-[#161614] break-keep [text-wrap:balance] sm:text-[52px] lg:text-[60px]">
            <span className="block">30초 만에,</span>
            <span className="block">첫 세션을 열어보세요.</span>
          </h1>

          <p className="mt-5 text-[15px] font-normal tracking-[-0.015em] text-[#64615B] sm:text-[16.5px]">
            30초 생성 · 1초 공유 · 수수료 0원.
          </p>

          <div className="mt-9 flex items-center justify-center gap-7 sm:gap-9">
            <Link
              href="/new"
              data-testid="hero-create-session-cta"
              className="inline-flex h-[48px] items-center justify-center rounded-[2px] bg-[#161614] px-8 text-[14px] font-semibold tracking-[-0.01em] text-[#FDFCF9] transition-colors duration-200 hover:bg-[#2D3B32] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#161614] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F4EF]"
            >
              세션 만들기
            </Link>

            <Link
              href="/explore"
              className="group inline-flex items-center gap-1.5 border-b border-[#161614]/35 pb-1 text-[14px] font-medium text-[#161614] transition-colors hover:border-[#161614] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#161614] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F4EF]"
            >
              <span>둘러보기</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
            </Link>
          </div>

          {isAuthenticated && myHostProfile && (
            <div className="mt-5">
              <Link
                href="/my?tab=host"
                className="inline-flex items-center gap-1 border-b border-[#64615B]/35 pb-0.5 text-[12.5px] font-medium text-[#64615B] transition-colors hover:border-[#161614] hover:text-[#161614]"
              >
                /@{myHostProfile.handle} 관리 →
              </Link>
            </div>
          )}
        </div>

        {/* Single Unadorned Editorial Photograph Plate */}
        <div className="mt-14 sm:mt-20">
          <Link
            href={featuredHref}
            data-testid="hero-editorial-plate"
            className="group block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#161614] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F4EF]"
          >
            <div className="aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-[#EDEAE2] sm:aspect-[21/9]">
              <img
                src={featuredPoster}
                alt={featuredTitle}
                className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.018]"
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-4 border-t border-[#161614]/[0.10] pt-3 text-[12px] text-[#64615B]">
              <span className="truncate">
                <span className="mr-1.5 font-grotesk font-semibold text-[#2D3B32]">
                  {featuredPillar.number} {featuredPillar.en}
                </span>
                — {featuredTitle}
                {featuredRegion ? ` · ${featuredRegion}` : ""}
              </span>
              <span className="shrink-0 font-jakarta text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161614]">
                INVITE ↗
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* SECTION 2: ARCHITECTURAL 6-STEP SPECIFICATION INDEX */}
      <section className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="border-t border-[#161614]/[0.12] py-16 sm:py-24">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <p className="font-jakarta text-[11px] font-semibold uppercase tracking-[0.16em] text-[#64615B]">
                ALL-IN-ONE FLOW
              </p>
              <h2
                data-testid="flow-dock-caption"
                className="mt-4 text-[22px] font-semibold leading-[1.28] tracking-[-0.03em] text-[#161614] break-keep sm:text-[26px]"
              >
                단 한 번의 생성으로
                <br className="hidden sm:block" /> 운영·관리·애프터까지 한 번에.
              </h2>
            </div>

            <div className="lg:col-span-8">
              <div
                data-testid="all-in-one-flow-bar"
                className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3"
              >
                {ARCHITECTURAL_FLOW_STEPS.map((step) => (
                  <div
                    key={step.id}
                    data-testid={`flow-step-${step.id}`}
                    className="group border-t border-[#161614]/[0.14] pt-4 transition-colors duration-200 hover:border-[#161614]"
                  >
                    <span className="font-grotesk text-[11.5px] font-semibold tabular-nums text-[#2D3B32]">
                      {step.number}
                    </span>
                    <h3 className="mt-2 text-[16px] font-semibold tracking-[-0.02em] text-[#161614]">
                      {step.label}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[#64615B] break-keep">
                      {step.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: FRAMELESS GALLERY CATALOGUE — UPCOMING SESSIONS */}
      <section className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="border-t border-[#161614]/[0.12] pb-24 pt-16 sm:pb-32 sm:pt-24">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[24px] font-semibold tracking-[-0.03em] text-[#161614] sm:text-[28px]">
              다가오는 세션
              <span className="ml-1.5 font-grotesk text-[16px] font-medium tabular-nums text-[#8A867E]">
                {showFeedSkeleton ? "" : publicExploreSessions.length}
              </span>
            </h2>

            <Link
              href="/explore"
              data-testid="home-explore-all-link"
              className="inline-flex shrink-0 items-center gap-1 border-b border-[#161614]/30 pb-0.5 text-[13px] font-medium text-[#161614] transition-colors hover:border-[#161614]"
            >
              전체 캘린더 →
            </Link>
          </div>

          {/* Hairline 5-Pillar Filter Tabs (Zero Pills, Zero Boxes) */}
          <div
            data-testid="five-pillars-bar"
            role="tablist"
            aria-label="5대 웰니스 축"
            className="no-scrollbar scroll-fade-x mt-8 flex items-center gap-6 overflow-x-auto border-b border-[#161614]/[0.12] sm:gap-8"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedPillar === "all"}
              data-testid="home-pillar-all"
              onClick={() => setSelectedPillar("all")}
              className={`relative shrink-0 pb-3.5 text-[13px] tracking-[0.02em] transition-colors focus-visible:outline-none ${
                selectedPillar === "all"
                  ? "font-semibold text-[#161614]"
                  : "font-medium text-[#64615B] hover:text-[#161614]"
              }`}
            >
              전체
              {selectedPillar === "all" && (
                <span
                  className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#161614]"
                  aria-hidden="true"
                />
              )}
            </button>

            {WELLNESS_PILLARS.map((pillar) => {
              const active = selectedPillar === pillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`home-pillar-${pillar.id}`}
                  title={`${pillar.en} · ${pillar.ko}`}
                  onClick={() =>
                    setSelectedPillar((prev) =>
                      prev === pillar.id ? "all" : pillar.id
                    )
                  }
                  className={`relative shrink-0 pb-3.5 text-[13px] tracking-[0.02em] transition-colors focus-visible:outline-none ${
                    active
                      ? "font-semibold text-[#161614]"
                      : "font-medium text-[#64615B] hover:text-[#161614]"
                  }`}
                >
                  <span className="mr-1.5 font-grotesk text-[11px] font-semibold tabular-nums text-[#2D3B32]">
                    {pillar.number}
                  </span>
                  <span className="font-jakarta uppercase tracking-[0.06em]">
                    {pillar.en}
                  </span>
                  {active && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#161614]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {activePillarObj && (
            <p className="mt-4 text-[13px] text-[#64615B]">
              {activePillarObj.number} {activePillarObj.en} — {activePillarObj.ko}
            </p>
          )}

          {/* Frameless Gallery Catalogue Grid */}
          <div className="mt-10">
            {showFeedSkeleton ? (
              <div
                data-testid="home-sessions-skeleton"
                className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
              >
                {[0, 1, 2].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-[4/3] w-full rounded-[2px] bg-[#EDEAE2]" />
                    <div className="mt-4 h-3 w-1/2 rounded-[2px] bg-[#EDEAE2]" />
                    <div className="mt-2.5 h-5 w-4/5 rounded-[2px] bg-[#EDEAE2]" />
                    <div className="mt-3.5 border-t border-[#161614]/[0.10] pt-3">
                      <div className="h-3 w-2/3 rounded-[2px] bg-[#EDEAE2]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : publicExploreSessions.length === 0 ? (
              <div className="border-b border-t border-[#161614]/[0.12] py-16 text-center">
                <p className="text-[14.5px] font-medium text-[#161614]">
                  해당 축에 예정된 공개 세션이 없습니다.
                </p>
                <div className="mt-5 flex items-center justify-center gap-3">
                  {selectedPillar !== "all" && (
                    <button
                      type="button"
                      onClick={() => setSelectedPillar("all")}
                      className="inline-flex h-10 items-center rounded-[2px] border border-[#161614]/25 bg-[#FDFCF9] px-5 text-[13px] font-semibold text-[#161614] transition-colors hover:border-[#161614]"
                    >
                      전체 보기
                    </button>
                  )}
                  <Link
                    href="/new"
                    className="inline-flex h-10 items-center rounded-[2px] bg-[#161614] px-5 text-[13px] font-semibold text-[#FDFCF9] transition-colors hover:bg-[#2D3B32]"
                  >
                    첫 세션 열기
                  </Link>
                </div>
              </div>
            ) : (
              <div
                data-testid="home-public-sessions-grid"
                className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
              >
                {publicExploreSessions.map((session) => {
                  const host = getHostById(session.hostId);
                  const counts = getSessionCounts(session.id);
                  return (
                    <EditorialSessionCard
                      key={session.id}
                      session={session}
                      host={host}
                      confirmedCount={counts.confirmed}
                      spotsLeft={counts.spotsLeft}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
