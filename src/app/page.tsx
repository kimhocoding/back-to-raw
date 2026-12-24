"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronRight,
  MessageCircle,
  PlusCircle,
  Share2,
  Users,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { EditorialSessionCard } from "@/components/EditorialSessionCard";
import {
  getPillarConfig,
  getPillarForCategory,
  WELLNESS_PILLARS,
  WellnessPillarId,
} from "@/lib/types";
import { getEffectiveSessionStart, isPastSingleSession } from "@/lib/format";

const DEFAULT_FLOW_CAPTION =
  "단 한 번의 생성으로 운영·관리·애프터까지 한 번에";

const FLOW_STEPS = [
  {
    id: "create",
    label: "생성",
    icon: PlusCircle,
    detail: "필수 5항목으로 30초 만에 초대장 완성",
  },
  {
    id: "share",
    label: "공유",
    icon: Share2,
    detail: "초대 링크 · 9:16 인스타 포스터 · 단톡 요약 1초 복사",
  },
  {
    id: "manage",
    label: "참가자 관리",
    icon: Users,
    detail: "0% 계좌·송금 링크 확인과 대기자 자동 승격",
  },
  {
    id: "alimtalk",
    label: "알림톡",
    icon: MessageCircle,
    detail: "확정 · 리마인더 · 현장 공지 카카오 알림톡 발송",
  },
  {
    id: "checkin",
    label: "현장 출석",
    icon: CheckCircle2,
    detail: "스마트폰 한 손 원터치 출석 · QR 체크인",
  },
  {
    id: "photos",
    label: "사진 공유",
    icon: Camera,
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
  const [activeFlowIdx, setActiveFlowIdx] = useState<number | null>(null);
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
  const activeFlowStep = activeFlowIdx !== null ? FLOW_STEPS[activeFlowIdx] : null;

  return (
    <div className="dawn-mist-bg relative bg-[#FCFCFB]">
      {/* Center Soft Daylight Sky Accent Orb */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[110px] -z-10 h-[380px] w-[min(620px,82vw)] -translate-x-1/2 rounded-full bg-[#DEECFA]/[0.36] blur-[90px]"
      />

      {/* Ultra-Fine Cotton Paper Grain */}
      <div aria-hidden="true" className="dawn-grain" />

      {/* SECTION 1: PHOTO-FREE CONTINUOUS DAWN MIST HERO */}
      <section data-testid="dawn-mist-hero" className="relative z-10">
        <div className="mx-auto max-w-[1160px] px-4 pb-8 pt-14 text-center sm:px-6 sm:pb-10 sm:pt-20">
          {/* Apple/Linear-Grade 2-Line Sculptural Typography */}
          <h1 className="mx-auto max-w-3xl font-display text-[36px] font-bold leading-[1.12] tracking-[-0.04em] break-keep [text-wrap:balance] sm:text-[54px] lg:text-[62px]">
            <span className="block text-[#525860]">30초 만에,</span>
            <span className="block text-[#141618]">첫 세션을 열어보세요.</span>
          </h1>

          {/* Confirmed Subheadline */}
          <p className="mt-4 text-[15px] font-medium tracking-[-0.015em] text-[#5E646B] sm:text-[17px]">
            30초 생성 · 1초 공유 · 수수료 0원.
          </p>

          {/* 2 Tactile Soft Pill CTAs */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/new"
              data-testid="hero-create-session-cta"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#141618] px-7 text-[14.5px] font-semibold text-white shadow-[0_10px_28px_-10px_rgba(20,22,24,0.42)] transition-[background-color,transform] duration-200 hover:-translate-y-[1px] hover:bg-[#3B7A5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
            >
              세션 만들기
            </Link>

            <Link
              href="/explore"
              className="inline-flex h-12 items-center justify-center rounded-full border border-[#141618]/[0.11] bg-white/85 px-6 text-[14.5px] font-medium text-[#141618] shadow-[0_4px_16px_-8px_rgba(20,22,24,0.08)] backdrop-blur-md transition-colors hover:border-[#141618]/30 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
            >
              둘러보기
            </Link>
          </div>

          {isAuthenticated && myHostProfile && (
            <div className="mt-3.5">
              <Link
                href="/my?tab=host"
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#5E646B] underline underline-offset-4 transition-colors hover:text-[#3B7A5E]"
              >
                /@{myHostProfile.handle} 관리
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* COMPACT INTERACTIVE FROSTED FLOW DOCK */}
          <div className="mt-9 sm:mt-11">
            {/* Desktop Fit-Content Frosted Pill Dock */}
            <div
              data-testid="all-in-one-flow-bar"
              onMouseLeave={() => setActiveFlowIdx(null)}
              className="hidden sm:inline-flex w-fit max-w-full items-center gap-0.5 rounded-full border border-[#141618]/[0.08] bg-white/82 px-2.5 py-2 shadow-[0_14px_38px_-16px_rgba(20,22,24,0.10),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl"
            >
              {FLOW_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isActive = activeFlowIdx === idx;
                return (
                  <React.Fragment key={step.id}>
                    <button
                      type="button"
                      data-testid={`flow-step-${step.id}`}
                      onMouseEnter={() => setActiveFlowIdx(idx)}
                      onFocus={() => setActiveFlowIdx(idx)}
                      onBlur={() => setActiveFlowIdx(null)}
                      onClick={() =>
                        setActiveFlowIdx((prev) => (prev === idx ? null : idx))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618] ${
                        isActive
                          ? "bg-[#141618]/[0.05] text-[#141618]"
                          : "text-[#3F444B] hover:text-[#141618]"
                      }`}
                    >
                      <Icon
                        className={`h-[14px] w-[14px] transition-colors ${
                          isActive ? "text-[#3B7A5E]" : "text-[#7A8189]"
                        }`}
                        strokeWidth={1.9}
                      />
                      <span>{step.label}</span>
                    </button>
                    {idx < FLOW_STEPS.length - 1 && (
                      <ChevronRight
                        className="h-3.5 w-3.5 shrink-0 text-[#C2C7CD]"
                        aria-hidden="true"
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Mobile Compact 3x2 Frosted Glass Grid */}
            <div
              data-testid="all-in-one-flow-bar-mobile"
              className="grid grid-cols-3 gap-1.5 rounded-[20px] border border-[#141618]/[0.08] bg-white/82 p-2 shadow-[0_14px_38px_-16px_rgba(20,22,24,0.10),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl sm:hidden"
            >
              {FLOW_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isActive = activeFlowIdx === idx;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() =>
                      setActiveFlowIdx((prev) => (prev === idx ? null : idx))
                    }
                    className={`flex items-center justify-center gap-1.5 rounded-[12px] py-2 text-[12px] font-semibold transition-colors ${
                      isActive
                        ? "bg-[#141618]/[0.06] text-[#141618]"
                        : "bg-[#FCFCFB]/70 text-[#3F444B]"
                    }`}
                  >
                    <Icon
                      className={`h-[13.5px] w-[13.5px] shrink-0 transition-colors ${
                        isActive ? "text-[#3B7A5E]" : "text-[#7A8189]"
                      }`}
                      strokeWidth={1.9}
                    />
                    <span>{step.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Reactive Micro-Interaction Caption */}
            <p
              data-testid="flow-dock-caption"
              className={`mt-3 min-h-[20px] text-[12.5px] font-medium transition-colors ${
                activeFlowStep ? "text-[#3B7A5E]" : "text-[#8E949B]"
              }`}
            >
              {activeFlowStep ? activeFlowStep.detail : DEFAULT_FLOW_CAPTION}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2: SLIM 5-PILLAR PILL RAIL + ABOVE-THE-FOLD FLOATING FEED */}
      <section className="relative z-10 mx-auto max-w-[1160px] px-4 pb-16 pt-4 sm:px-6 sm:pb-24 sm:pt-6">
        {/* 1-Line Header */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-display text-[21px] font-bold tracking-[-0.03em] text-[#141618] sm:text-[24px]">
              다가오는 세션{" "}
              <span className="font-grotesk text-[15.5px] font-semibold tabular-nums text-[#8E949B]">
                {showFeedSkeleton ? "" : publicExploreSessions.length}
              </span>
            </h2>
            {activePillarObj && (
              <span className="text-[12.5px] font-semibold text-[#3B7A5E]">
                {activePillarObj.number} {activePillarObj.en} · {activePillarObj.ko}
              </span>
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

        {/* SLIM FROSTED 5-PILLAR PILL RAIL */}
        <div
          data-testid="five-pillars-bar"
          className="no-scrollbar mb-7 flex items-center gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            data-testid="home-pillar-all"
            onClick={() => setSelectedPillar("all")}
            className={`min-h-[38px] shrink-0 rounded-full px-4 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618] ${
              selectedPillar === "all"
                ? "bg-[#141618] text-white shadow-[0_6px_16px_-8px_rgba(20,22,24,0.35)]"
                : "border border-[#141618]/[0.09] bg-white/85 text-[#5E646B] hover:border-[#141618]/25 hover:text-[#141618]"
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
                data-testid={`home-pillar-${pillar.id}`}
                title={`${pillar.en} · ${pillar.ko}`}
                onClick={() =>
                  setSelectedPillar((prev) => (prev === pillar.id ? "all" : pillar.id))
                }
                className={`min-h-[38px] shrink-0 rounded-full px-4 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618] ${
                  active
                    ? "bg-[#141618] text-white shadow-[0_6px_16px_-8px_rgba(20,22,24,0.35)]"
                    : "border border-[#141618]/[0.09] bg-white/85 text-[#5E646B] hover:border-[#141618]/25 hover:text-[#141618]"
                }`}
              >
                <span
                  className={`mr-1.5 font-grotesk text-[11px] font-semibold tabular-nums ${
                    active ? "text-[#7CD1AA]" : "text-[#3B7A5E]"
                  }`}
                >
                  {pillar.number}
                </span>
                <span className="font-jakarta font-bold">{pillar.en}</span>
              </button>
            );
          })}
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
