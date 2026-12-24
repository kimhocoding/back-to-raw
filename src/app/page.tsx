"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useApp } from "@/lib/store";
import { EditorialSessionCard } from "@/components/EditorialSessionCard";
import { HomeOsStage } from "@/components/HomeOsStage";
import {
  getPillarConfig,
  getPillarForCategory,
  WELLNESS_PILLARS,
  WellnessPillarId,
} from "@/lib/types";
import { getEffectiveSessionStart, isPastSingleSession } from "@/lib/format";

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

  const publicExploreSessions = useMemo(() => {
    const visible = sessions.filter(
      (s) =>
        s.status === "open" &&
        s.visibility !== "members_only" &&
        s.isPublicExplore !== false
    );
    const filtered =
      selectedPillar === "all"
        ? visible
        : visible.filter(
            (s) => getPillarForCategory(s.sportCategory) === selectedPillar
          );

    const upcoming = filtered
      .filter((s) => !isPastSingleSession(s, nowMs))
      .sort((a, b) =>
        getEffectiveSessionStart(a, nowMs).localeCompare(
          getEffectiveSessionStart(b, nowMs)
        )
      );
    const recentPast = filtered
      .filter((s) => isPastSingleSession(s, nowMs))
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
    return [...upcoming, ...recentPast];
  }, [sessions, selectedPillar, nowMs]);

  const showFeedSkeleton = !hydrated || (loadingLive && sessions.length === 0);
  const activePillarObj =
    selectedPillar !== "all" ? getPillarConfig(selectedPillar) : null;

  return (
    <div className="dawn-mist-bg relative bg-[#FCFCFB]">
      {/* Center Soft Daylight Sky Accent Orb */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[110px] -z-10 h-[380px] w-[min(620px,82vw)] -translate-x-1/2 rounded-full bg-[#DEECFA]/[0.36] blur-[90px]"
      />

      {/* Ultra-Fine Cotton Paper Grain */}
      <div aria-hidden="true" className="dawn-grain" />

      {/* SECTION 1: HIGH-CONTRAST SCULPTURAL TYPOGRAPHY HERO */}
      <section data-testid="dawn-mist-hero" className="relative z-10">
        <div className="mx-auto max-w-[1120px] px-4 pb-8 pt-12 text-center sm:px-6 sm:pb-12 sm:pt-[76px]">
          <h1 className="mx-auto max-w-3xl font-display text-[36px] font-extrabold leading-[1.11] tracking-[-0.045em] break-keep [text-wrap:balance] sm:text-[56px] lg:text-[64px]">
            <span className="block">
              <span className="bg-gradient-to-r from-[#236147] via-[#3B7A5E] to-[#141618] bg-clip-text text-transparent">
                30초
              </span>{" "}
              <span className="text-[#111315]">만에,</span>
            </span>
            <span className="block text-[#111315]">첫 세션을 열어보세요.</span>
          </h1>

          <p className="mt-4 text-[15px] font-medium tracking-[-0.015em] text-[#3A3F45] sm:mt-5 sm:text-[17.5px]">
            30초 생성 · 1초 공유 · 수수료 0원.
          </p>

          {/* Single Filled Primary CTA + Box-less Secondary Text Link */}
          <div className="mt-7 flex items-center justify-center gap-5 sm:mt-8 sm:gap-6">
            <Link
              href="/new"
              data-testid="hero-create-session-cta"
              className="group inline-flex h-[50px] items-center gap-2 rounded-full bg-[#111315] px-7 text-[15px] font-bold text-white shadow-[0_16px_34px_-12px_rgba(17,19,21,0.42),0_0_0_4px_rgba(59,122,94,0.10)] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-[1px] hover:bg-[#2B6B50] hover:shadow-[0_18px_38px_-12px_rgba(43,107,80,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618] sm:h-[54px] sm:px-8"
            >
              <span>세션 만들기</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>

            <Link
              href="/explore"
              className="group inline-flex h-[50px] items-center gap-1.5 rounded-md text-[15px] font-semibold text-[#2A2E33] transition-colors hover:text-[#111315] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
            >
              <span>둘러보기</span>
              <ArrowRight className="h-4 w-4 text-[#6B7280] transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:text-[#111315]" />
            </Link>
          </div>

          {isAuthenticated && myHostProfile && (
            <div className="mt-3">
              <Link
                href="/my?tab=host"
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#5E646B] underline underline-offset-4 transition-colors hover:text-[#3B7A5E]"
              >
                /@{myHostProfile.handle} 관리
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* SIGNATURE INTERACTIVE ALL-IN-ONE OS STAGE */}
      <HomeOsStage />

      {/* SECTION 2: UNDERLINE-TAB 5-PILLAR FILTER & UPCOMING SESSIONS */}
      <section className="relative z-10 mx-auto mt-14 max-w-[1120px] px-4 pb-20 sm:mt-20 sm:px-6 sm:pb-28">
        {/* 1-Line Header */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-bold tracking-[-0.035em] text-[#111315] sm:text-[25px]">
            다가오는 세션{" "}
            <span className="font-grotesk text-[15.5px] font-semibold tabular-nums text-[#6B7280]">
              {showFeedSkeleton ? "" : publicExploreSessions.length}
            </span>
          </h2>

          <Link
            href="/explore"
            data-testid="home-explore-all-link"
            className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-[#5E646B] transition-colors hover:text-[#3B7A5E]"
          >
            전체 캘린더 →
          </Link>
        </div>

        {/* Box-less Underline Text Tab Rail */}
        <div className="mb-7">
          <div
            data-testid="five-pillars-bar"
            role="tablist"
            aria-label="5대 웰니스 축"
            className="no-scrollbar scroll-fade-x flex items-center gap-5 overflow-x-auto border-b border-[#141618]/[0.08] sm:gap-7"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedPillar === "all"}
              data-testid="home-pillar-all"
              onClick={() => setSelectedPillar("all")}
              className={`relative shrink-0 pb-3 pt-1 text-[13.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618] ${
                selectedPillar === "all"
                  ? "font-bold text-[#111315]"
                  : "font-semibold text-[#6B7280] hover:text-[#111315]"
              }`}
            >
              전체
              {selectedPillar === "all" && (
                <span
                  className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#111315]"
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
                  className={`relative shrink-0 pb-3 pt-1 text-[13.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618] ${
                    active
                      ? "font-bold text-[#111315]"
                      : "font-semibold text-[#6B7280] hover:text-[#111315]"
                  }`}
                >
                  <span className="mr-1 font-grotesk text-[11px] font-bold tabular-nums text-[#3B7A5E]">
                    {pillar.number}
                  </span>
                  <span className="font-jakarta">{pillar.en}</span>
                  {active && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#111315]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {activePillarObj && (
            <p className="mt-3 text-[12.5px] font-medium text-[#3B7A5E]">
              {activePillarObj.number} {activePillarObj.en} · {activePillarObj.ko}
            </p>
          )}
        </div>

        {/* FLOATING SESSION CARD GRID */}
        {showFeedSkeleton ? (
          <div
            data-testid="home-sessions-skeleton"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="space-y-3 rounded-[20px] border border-[#141618]/[0.06] bg-white p-3.5 animate-pulse"
              >
                <div className="aspect-[4/3] w-full rounded-[13px] bg-[#F4F5F4]" />
                <div className="h-3 w-2/3 rounded bg-[#F4F5F4]" />
                <div className="h-5 w-4/5 rounded bg-[#F4F5F4]" />
                <div className="h-3 w-1/2 rounded bg-[#F4F5F4]" />
              </div>
            ))}
          </div>
        ) : publicExploreSessions.length === 0 ? (
          <div className="soft-card rounded-[20px] px-6 py-14 text-center">
            <p className="text-[14.5px] font-semibold text-[#141618]">
              해당 축에 예정된 공개 세션이 없습니다.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2.5">
              {selectedPillar !== "all" && (
                <button
                  type="button"
                  onClick={() => setSelectedPillar("all")}
                  className="inline-flex h-10 items-center rounded-full border border-[#141618]/[0.12] bg-white px-5 text-[13px] font-semibold text-[#141618]"
                >
                  전체 보기
                </button>
              )}
              <Link
                href="/new"
                className="inline-flex h-10 items-center rounded-full bg-[#141618] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#3B7A5E]"
              >
                첫 세션 열기
              </Link>
            </div>
          </div>
        ) : (
          <div
            data-testid="home-public-sessions-grid"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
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
      </section>
    </div>
  );
}
