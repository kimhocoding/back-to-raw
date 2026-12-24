"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useApp } from "@/lib/store";
import { EditorialSessionCard } from "@/components/EditorialSessionCard";
import {
  getPillarForCategory,
  WELLNESS_PILLARS,
  WellnessPillarId,
} from "@/lib/types";
import { getEffectiveSessionStart, isPastSingleSession } from "@/lib/format";

const FLOW_STEPS = [
  { num: "01", label: "생성" },
  { num: "02", label: "공유" },
  { num: "03", label: "참가자 관리" },
  { num: "04", label: "알림톡" },
  { num: "05", label: "현장 출석" },
  { num: "06", label: "사진 공유" },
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

  return (
    <div className="bg-[#FCFCFB]">
      {/* SECTION 1: PHOTO-FREE DAWN MIST CENTERED HERO */}
      <section
        data-testid="dawn-mist-hero"
        className="dawn-mist-bg border-b border-[#141618]/[0.06]"
      >
        <div className="mx-auto max-w-[1160px] px-4 pb-16 pt-20 text-center sm:px-6 sm:pb-24 sm:pt-28">
          {/* Subtle Frosted Pill Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-[#141618]/[0.08] bg-white/75 px-3.5 py-1.5 backdrop-blur-md">
            <span
              className="h-[5px] w-[5px] rounded-full bg-[#3B7A5E]"
              aria-hidden="true"
            />
            <span className="font-jakarta text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5E646B]">
              BACK TO RAW
            </span>
          </div>

          {/* Confirmed Headline */}
          <h1 className="mx-auto mt-6 max-w-3xl font-display text-[34px] font-bold leading-[1.15] tracking-[-0.035em] text-[#141618] break-keep [text-wrap:balance] sm:text-[52px] lg:text-[60px]">
            30초 만에, 첫 세션을 열어보세요.
          </h1>

          {/* Confirmed Subheadline */}
          <p className="mt-4 text-[15px] font-medium text-[#5E646B] sm:text-[17px]">
            30초 생성 · 1초 공유 · 수수료 0원.
          </p>

          {/* 2 Soft Pill CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/new"
              data-testid="hero-create-session-cta"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#141618] px-7 text-[14.5px] font-semibold text-white shadow-[0_8px_24px_-10px_rgba(20,22,24,0.35)] transition-colors hover:bg-[#3B7A5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
            >
              세션 만들기
            </Link>

            <Link
              href="/explore"
              className="inline-flex h-12 items-center justify-center rounded-full border border-[#141618]/[0.1] bg-white/80 px-6 text-[14.5px] font-medium text-[#141618] backdrop-blur-md transition-colors hover:border-[#141618]/30 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
            >
              둘러보기
            </Link>
          </div>

          {isAuthenticated && myHostProfile && (
            <div className="mt-4">
              <Link
                href="/my?tab=host"
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#5E646B] underline underline-offset-4 transition-colors hover:text-[#3B7A5E]"
              >
                /@{myHostProfile.handle} 관리
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* ALL-IN-ONE 6-STEP FLOW BAR */}
          <div className="mt-12 sm:mt-14">
            <div
              data-testid="all-in-one-flow-bar"
              className="mx-auto max-w-[920px] rounded-[20px] border border-[#141618]/[0.08] bg-white/75 px-4 py-3.5 shadow-[0_10px_30px_-14px_rgba(20,22,24,0.08)] backdrop-blur-md sm:rounded-full sm:px-6 sm:py-3"
            >
              {/* Desktop Horizontal Capsule */}
              <ol className="hidden sm:flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2">
                {FLOW_STEPS.map((step, idx) => (
                  <li key={step.num} className="inline-flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="font-grotesk text-[11px] font-bold tabular-nums text-[#3B7A5E]">
                        {step.num}
                      </span>
                      <span className="text-[13px] font-semibold text-[#141618]">
                        {step.label}
                      </span>
                    </span>
                    {idx < FLOW_STEPS.length - 1 && (
                      <span
                        className="text-[12px] text-[#8E949B]"
                        aria-hidden="true"
                      >
                        →
                      </span>
                    )}
                  </li>
                ))}
              </ol>

              {/* Mobile Clean 3x2 Grid */}
              <ol className="grid grid-cols-3 gap-x-2 gap-y-2.5 sm:hidden">
                {FLOW_STEPS.map((step) => (
                  <li
                    key={step.num}
                    className="flex items-center justify-center gap-1.5 rounded-[10px] bg-[#FCFCFB]/80 py-1.5"
                  >
                    <span className="font-grotesk text-[10.5px] font-bold tabular-nums text-[#3B7A5E]">
                      {step.num}
                    </span>
                    <span className="text-[12px] font-semibold text-[#141618]">
                      {step.label}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <p className="mt-3 text-[12.5px] text-[#8E949B]">
              단 한 번의 생성으로 운영·관리·애프터까지 한 번에
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2: 5 WELLNESS PILLARS DISCOVERY + FLOATING FEED */}
      <section className="mx-auto max-w-[1160px] px-4 py-14 sm:px-6 sm:py-20">
        {/* Section Header */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-[22px] font-bold tracking-[-0.03em] text-[#141618] sm:text-[26px]">
              다가오는 세션{" "}
              <span className="font-grotesk text-[16px] font-semibold tabular-nums text-[#8E949B]">
                {showFeedSkeleton ? "" : publicExploreSessions.length}
              </span>
            </h2>

            {selectedPillar !== "all" && (
              <button
                type="button"
                data-testid="home-pillar-reset"
                onClick={() => setSelectedPillar("all")}
                className="rounded-full border border-[#141618]/[0.12] bg-white px-3 py-1 text-[11.5px] font-semibold text-[#5E646B] transition-colors hover:border-[#141618] hover:text-[#141618]"
              >
                전체 보기
              </button>
            )}
          </div>

          <Link
            href="/explore"
            data-testid="home-explore-all-link"
            className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-[#5E646B] transition-colors hover:text-[#3B7A5E]"
          >
            전체 캘린더 →
          </Link>
        </div>

        {/* 5 WELLNESS PILLARS BAR */}
        <div data-testid="five-pillars-bar" className="mb-9">
          {/* Desktop 5-Column Soft Glass Cards */}
          <div className="hidden md:grid md:grid-cols-5 md:gap-3.5">
            {WELLNESS_PILLARS.map((pillar) => {
              const active = selectedPillar === pillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  data-testid={`home-pillar-${pillar.id}`}
                  onClick={() =>
                    setSelectedPillar((prev) =>
                      prev === pillar.id ? "all" : pillar.id
                    )
                  }
                  className={`rounded-[16px] border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618] ${
                    active
                      ? "border-[#141618] bg-white shadow-[0_14px_34px_-14px_rgba(20,22,24,0.14)]"
                      : "border-[#141618]/[0.07] bg-white/85 shadow-[0_10px_28px_-14px_rgba(20,22,24,0.06)] hover:border-[#141618]/25 hover:bg-white"
                  }`}
                >
                  <p
                    className={`font-grotesk text-[11px] font-semibold tabular-nums ${
                      active ? "text-[#3B7A5E]" : "text-[#8E949B]"
                    }`}
                  >
                    {pillar.number}
                  </p>
                  <p className="mt-1.5 font-jakarta text-[16px] font-extrabold tracking-[-0.015em] text-[#141618]">
                    {pillar.en}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#5E646B]">{pillar.ko}</p>
                </button>
              );
            })}
          </div>

          {/* Mobile Horizontal Scroll Compact Chips */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 md:hidden">
            <button
              type="button"
              data-testid="home-pillar-all-mobile"
              onClick={() => setSelectedPillar("all")}
              className={`min-h-[38px] shrink-0 rounded-full border px-4 text-[12.5px] font-semibold transition-colors ${
                selectedPillar === "all"
                  ? "border-[#141618] bg-[#141618] text-white"
                  : "border-[#141618]/[0.1] bg-white text-[#5E646B]"
              }`}
            >
              전체
            </button>
            {WELLNESS_PILLARS.map((pillar) => {
              const active = selectedPillar === pillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() =>
                    setSelectedPillar((prev) =>
                      prev === pillar.id ? "all" : pillar.id
                    )
                  }
                  className={`min-h-[38px] shrink-0 rounded-full border px-3.5 text-[12.5px] font-semibold transition-colors ${
                    active
                      ? "border-[#141618] bg-[#141618] text-white"
                      : "border-[#141618]/[0.1] bg-white text-[#5E646B]"
                  }`}
                >
                  <span
                    className={`mr-1 font-grotesk text-[11px] ${
                      active ? "text-white/75" : "text-[#3B7A5E]"
                    }`}
                  >
                    {pillar.number}
                  </span>
                  <span className="font-jakarta font-bold">{pillar.en}</span>
                </button>
              );
            })}
          </div>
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
                className="space-y-3 rounded-[18px] border border-[#141618]/[0.06] bg-white p-3.5 animate-pulse"
              >
                <div className="aspect-[4/3] w-full rounded-[12px] bg-[#F4F5F4]" />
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
