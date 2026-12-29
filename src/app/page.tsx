"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useApp } from "@/lib/store";
import { EditorialSessionCard } from "@/components/EditorialSessionCard";
import {
  FlowStepIcon,
  FlowStepIconId,
  PillarIcon,
} from "@/components/PineIcons";
import {
  RawPebbleCharacter,
  RawPebbleVariant,
} from "@/components/RawPebbleCharacter";
import {
  getPillarConfig,
  getPillarForCategory,
  WELLNESS_PILLARS,
  WellnessPillarId,
} from "@/lib/types";
import { getEffectiveSessionStart, isPastSingleSession } from "@/lib/format";

interface AllInOneStep {
  id: FlowStepIconId;
  number: string;
  nodeLabel: string;
  mobileLabel: string;
  title: string;
  pitch: string;
}

const ALL_IN_ONE_STEPS: readonly AllInOneStep[] = [
  {
    id: "create",
    number: "01",
    nodeLabel: "01 생성",
    mobileLabel: "생성",
    title: "30초 생성",
    pitch: "제목·일정·장소만 입력하면 30초 만에 완성, 가장 쉽고 빠른 세션 생성",
  },
  {
    id: "share",
    number: "02",
    nodeLabel: "02 공유",
    mobileLabel: "공유",
    title: "1초 공유",
    pitch: "초대 링크부터 인스타 9:16 스토리 포스터·초대 문구까지 한 번에 자동 제작",
  },
  {
    id: "manage",
    number: "03",
    nodeLabel: "03 관리",
    mobileLabel: "관리",
    title: "참가자 · 운영진",
    pitch: "참가비 수수료 0% 직접 정산 · 대기자 자동 승격 · 스태프 초대까지 한 화면에서",
  },
  {
    id: "alimtalk",
    number: "04",
    nodeLabel: "04 알림톡",
    mobileLabel: "알림",
    title: "카카오 알림톡",
    pitch: "단톡방 도배 없이 확정·리마인더 자동 발송, 현장 공지도 원하는 시간에 예약",
  },
  {
    id: "checkin",
    number: "05",
    nodeLabel: "05 바코드 출석",
    mobileLabel: "출석",
    title: "바코드 출석",
    pitch: "엑셀 명단 대조 없이 참가자 바코드 스캔 한 번으로 1초 만에 현장 출석 처리",
  },
  {
    id: "photos",
    number: "06",
    nodeLabel: "06 리포트",
    mobileLabel: "리포트",
    title: "애프터 · 리포트",
    pitch: "종료 후 공유 포토 앨범 · 10초 후기 · 출석/성별/연령 결과 리포트(CSV) 자동 정리",
  },
] as const;

function StepMicroPreview({
  stepId,
  compact = false,
}: {
  stepId: FlowStepIconId;
  compact?: boolean;
}) {
  return (
    <span
      data-testid={`step-micro-preview-${stepId}`}
      className={`inline-flex shrink-0 items-center rounded-[12px] border border-[#1B4332]/14 ${
        compact
          ? "gap-1.5 bg-[#FAFBF9] px-2.5 py-1 text-[10.5px]"
          : "gap-2 bg-white/80 px-3 py-1.5 text-[11.5px]"
      }`}
    >
      {stepId === "create" && (
        <>
          <span
            aria-hidden="true"
            className="inline-flex h-5 w-6 items-center justify-center rounded-[4px] border border-[#D4CEC0] bg-[#ECE7DC]"
          >
            <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
              <path
                d="M2 7.5C4.5 2.5 9.5 2.5 12 7.5"
                stroke="#1B4332"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <path
                d="M3.5 8.5H10.5"
                stroke="#1B4332"
                strokeOpacity="0.45"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="text-[11.5px] font-bold text-[#1B4332]">30초 완성</span>
        </>
      )}

      {stepId === "share" && (
        <>
          <span
            aria-hidden="true"
            className="inline-flex h-5 w-3.5 flex-col items-center justify-center gap-[2px] rounded-[3px] border border-[#1B4332]/25 bg-[#ECE7DC] px-[2px]"
          >
            <span className="h-[5px] w-full rounded-[1.5px] bg-[#1B4332]/20" />
            <span className="h-[1.5px] w-2 rounded-full bg-[#1B4332]/55" />
          </span>
          <span className="text-[11.5px] font-bold text-[#1B4332]">
            9:16 자동 제작
          </span>
        </>
      )}

      {stepId === "manage" && (
        <>
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-[#1B4332]"
          />
          <span className="text-[11.5px] font-bold text-[#1B4332]">
            수수료 0% · 자동 승격
          </span>
        </>
      )}

      {stepId === "alimtalk" && (
        <>
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-[#FEE500] ring-1 ring-[#191919]/15"
          />
          <span className="text-[11.5px] font-bold text-[#1B4332]">
            알림톡 자동 · 예약
          </span>
        </>
      )}

      {stepId === "checkin" && (
        <>
          <span
            aria-hidden="true"
            className="flex h-[16px] items-center gap-[1.5px]"
          >
            <span className="h-full w-[2px] rounded-[0.5px] bg-[#121F18]" />
            <span className="h-full w-[1px] rounded-[0.5px] bg-[#121F18]" />
            <span className="h-full w-[2.5px] rounded-[0.5px] bg-[#121F18]" />
            <span className="h-full w-[1px] rounded-[0.5px] bg-[#121F18]" />
            <span className="h-full w-[1.5px] rounded-[0.5px] bg-[#121F18]" />
            <span className="h-full w-[2.5px] rounded-[0.5px] bg-[#121F18]" />
            <span className="h-full w-[1.5px] rounded-[0.5px] bg-[#121F18]" />
          </span>
          <span className="font-grotesk text-[11px] font-bold text-[#1B4332]">
            출석 완료 ✓
          </span>
        </>
      )}

      {stepId === "photos" && (
        <>
          <span
            aria-hidden="true"
            className="flex h-[14px] items-end gap-[2px]"
          >
            <span className="h-[55%] w-[3px] rounded-t-[1.5px] bg-[#1B4332]/45" />
            <span className="h-full w-[3px] rounded-t-[1.5px] bg-[#1B4332]" />
            <span className="h-[75%] w-[3px] rounded-t-[1.5px] bg-[#2D6A4F]" />
          </span>
          <span className="text-[11.5px] font-bold text-[#1B4332]">
            포토 · CSV 리포트
          </span>
        </>
      )}
    </span>
  );
}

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

  const shouldReduceMotion = useReducedMotion();
  const [selectedPillar, setSelectedPillar] = useState<"all" | WellnessPillarId>(
    "all"
  );
  const [ctaHovered, setCtaHovered] = useState(false);
  const [activeFlowIdx, setActiveFlowIdx] = useState(0);
  const [flowPaused, setFlowPaused] = useState(false);
  const [flowLocked, setFlowLocked] = useState(false);
  const [nowMs] = useState(() => Date.now());

  useEffect(() => {
    if (flowPaused || flowLocked || shouldReduceMotion) return;
    const timer = window.setInterval(() => {
      setActiveFlowIdx((prev) => (prev + 1) % ALL_IN_ONE_STEPS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [flowPaused, flowLocked, shouldReduceMotion]);

  const publicExploreSessions = useMemo(() => {
    const visible = sessions.filter(
      (s) => s.status === "open" && s.isPublicExplore !== false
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
    return upcoming;
  }, [sessions, selectedPillar, nowMs]);

  const showFeedSkeleton = !hydrated || (loadingLive && sessions.length === 0);
  const activePillarObj =
    selectedPillar !== "all" ? getPillarConfig(selectedPillar) : null;
  const activeFlowStep = ALL_IN_ONE_STEPS[activeFlowIdx];

  const pebbleVariant: RawPebbleVariant =
    selectedPillar === "all" ? "default" : selectedPillar;

  const pebbleWhisper = ctaHovered
    ? "30초면 충분해요"
    : activePillarObj
      ? activePillarObj.ko
      : "좋은 사람들과 좋은 에너지를!";

  return (
    <div className="pine-mist-backdrop bg-[#FAFBF9] text-[#121F18]">
      {/* SECTION 1: DEEP PINE × RAW PEBBLE HERO */}
      <section
        data-testid="dawn-mist-hero"
        className="mx-auto max-w-[800px] px-4 pb-6 pt-5 text-center sm:px-6 sm:pb-8 sm:pt-9"
      >
        <div className="flex justify-center">
          <RawPebbleCharacter
            variant={pebbleVariant}
            mood={ctaHovered ? "curious" : "idle"}
            boxClassName="h-[78px] w-[78px] sm:h-[92px] sm:w-[92px]"
            whisper={pebbleWhisper}
            interactive
          />
        </div>

        <h1 className="mt-3 text-[32px] font-bold leading-[1.16] tracking-[-0.04em] text-[#121F18] break-keep [text-wrap:balance] sm:mt-4 sm:text-[48px] lg:text-[54px]">
          <span className="block">
            <span className="text-[#1B4332]">30초</span> 만에,
          </span>
          <span className="block">첫 세션을 열어보세요.</span>
        </h1>

        <p className="mt-3 text-[14px] font-medium tracking-[-0.015em] text-[#53635A] sm:text-[16.5px]">
          30초 생성 · 1초 공유 · 수수료 0원.
        </p>

        {/* Pillowy Pine Primary + Crisp Soft White Secondary */}
        <div className="mt-5 flex items-center justify-center gap-3 sm:mt-7">
          <motion.div
            whileHover={shouldReduceMotion ? undefined : { scale: 1.025 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.965 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            onMouseEnter={() => setCtaHovered(true)}
            onMouseLeave={() => setCtaHovered(false)}
          >
            <Link
              href="/new"
              data-testid="hero-create-session-cta"
              onFocus={() => setCtaHovered(true)}
              onBlur={() => setCtaHovered(false)}
              className="btn-pine-primary inline-flex h-[46px] items-center gap-2 rounded-full px-6 text-[14.5px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAFBF9] sm:h-[50px] sm:px-7 sm:text-[15px]"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M8 3.2V12.8M3.2 8H12.8"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
              <span>세션 만들기</span>
            </Link>
          </motion.div>

          <motion.div
            whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
          >
            <Link
              href="/explore"
              className="btn-pine-soft group inline-flex h-[46px] items-center gap-1.5 rounded-full px-5 text-[14px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAFBF9] sm:h-[50px] sm:px-6 sm:text-[14.5px]"
            >
              <span>둘러보기</span>
              <ArrowRight
                className="h-3.5 w-3.5 text-[#53635A] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#1B4332]"
                strokeWidth={2}
              />
            </Link>
          </motion.div>
        </div>

        {isAuthenticated && myHostProfile && (
          <div className="mt-3">
            <Link
              href="/my?tab=host"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1B4332] underline decoration-[#1B4332]/40 underline-offset-4 transition-opacity hover:opacity-75"
            >
              /@{myHostProfile.handle} 관리 →
            </Link>
          </div>
        )}
      </section>

      {/* SECTION 2: CONNECTED ONE-STOP TIMELINE RAIL (BORDERLESS EDITORIAL) */}
      <section className="mx-auto mt-5 max-w-[1140px] px-4 sm:mt-7 sm:px-7">
        <div
          data-testid="all-in-one-flow-bar"
          onMouseEnter={() => setFlowPaused(true)}
          onMouseLeave={() => setFlowPaused(false)}
          className="border-y border-[#121F18]/[0.07] py-5 sm:py-6"
        >
          {/* Row 1: Host Pain-Point Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#EEF4F0] px-2.5 py-0.5 font-jakarta text-[10px] font-extrabold uppercase tracking-[0.07em] text-[#1B4332]">
                ALL-IN-ONE
              </span>
              <h2 className="text-[13.5px] font-bold tracking-[-0.02em] text-[#121F18] break-keep sm:text-[14.5px]">
                구글폼·엑셀·단톡 공지 없이, 한 번의 생성으로 끝
              </h2>
            </div>

            <span className="hidden text-[11.5px] font-semibold text-[#6F7F76] sm:inline">
              수수료 0% · 클릭해 살펴보기
            </span>
          </div>

          {/* Row 2A: Desktop Connected 6-Step Timeline Rail */}
          <div className="mt-5 hidden sm:block">
            <div className="relative grid grid-cols-6 gap-1">
              {/* Background Track Line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[19px] left-[calc(100%/12)] right-[calc(100%/12)] h-[2px] rounded-full bg-[#DCE6E0]"
              />
              {/* Active Deep Pine Progress Line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[19px] left-[calc(100%/12)] right-[calc(100%/12)] h-[2px]"
              >
                <motion.div
                  data-testid="flow-rail-progress"
                  className="h-full rounded-full bg-[#1B4332]"
                  initial={false}
                  animate={{
                    width: `${(activeFlowIdx / (ALL_IN_ONE_STEPS.length - 1)) * 100}%`,
                  }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 320, damping: 32 }
                  }
                />
              </div>

              {ALL_IN_ONE_STEPS.map((step, idx) => {
                const isActive = idx === activeFlowIdx;
                const isDone = idx < activeFlowIdx;
                return (
                  <button
                    key={step.id}
                    type="button"
                    data-testid={`flow-step-${step.id}`}
                    aria-pressed={isActive}
                    onClick={() => {
                      setActiveFlowIdx(idx);
                      setFlowLocked(true);
                    }}
                    onMouseEnter={() => {
                      if (!flowLocked) setActiveFlowIdx(idx);
                    }}
                    className="group relative z-10 flex flex-col items-center focus-visible:outline-none"
                  >
                    <span
                      className={`flex h-[40px] w-[40px] items-center justify-center rounded-full transition-all group-focus-visible:ring-2 group-focus-visible:ring-[#1B4332] group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[#FAFBF9] ${
                        isActive
                          ? "border-[1.5px] border-[#1B4332] bg-[#1B4332] text-[#FAFBF9] ring-[5px] ring-[#1B4332]/12"
                          : isDone
                            ? "border-[1.5px] border-[#1B4332] bg-[#EEF4F0] text-[#1B4332]"
                            : "border-[1.5px] border-[#CFDCD4] bg-[#FAFBF9] text-[#7C8C83] group-hover:border-[#1B4332]/45"
                      }`}
                    >
                      <FlowStepIcon
                        step={step.id}
                        active={isActive}
                        size={17}
                        className={
                          !isActive && !isDone
                            ? "opacity-65 transition-opacity group-hover:opacity-100"
                            : undefined
                        }
                      />
                    </span>
                    <span
                      className={`mt-2.5 text-[12.5px] tracking-[-0.02em] transition-colors ${
                        isActive
                          ? "font-extrabold text-[#1B4332]"
                          : isDone
                            ? "font-bold text-[#24332B]"
                            : "font-semibold text-[#6F7F76] group-hover:text-[#24332B]"
                      }`}
                    >
                      {step.nodeLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2B: Mobile 6-Node Connected Timeline Rail (Zero Horizontal Scroll) */}
          <div className="mt-4 sm:hidden">
            <div className="relative grid grid-cols-6">
              {/* Background Track Line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[15px] left-[calc(100%/12)] right-[calc(100%/12)] h-[2px] rounded-full bg-[#DCE6E0]"
              />
              {/* Active Deep Pine Progress Line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[15px] left-[calc(100%/12)] right-[calc(100%/12)] h-[2px]"
              >
                <motion.div
                  data-testid="flow-rail-progress-mobile"
                  className="h-full rounded-full bg-[#1B4332]"
                  initial={false}
                  animate={{
                    width: `${(activeFlowIdx / (ALL_IN_ONE_STEPS.length - 1)) * 100}%`,
                  }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 320, damping: 32 }
                  }
                />
              </div>

              {ALL_IN_ONE_STEPS.map((step, idx) => {
                const isActive = idx === activeFlowIdx;
                const isDone = idx < activeFlowIdx;
                return (
                  <button
                    key={step.id}
                    type="button"
                    data-testid={`flow-step-mobile-${step.id}`}
                    aria-pressed={isActive}
                    onClick={() => {
                      setActiveFlowIdx(idx);
                      setFlowLocked(true);
                    }}
                    className="group relative z-10 flex flex-col items-center focus-visible:outline-none"
                  >
                    <span
                      className={`flex h-[30px] w-[30px] items-center justify-center rounded-full transition-all group-focus-visible:ring-2 group-focus-visible:ring-[#1B4332] group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[#FAFBF9] ${
                        isActive
                          ? "border-[1.5px] border-[#1B4332] bg-[#1B4332] text-[#FAFBF9] ring-[4px] ring-[#1B4332]/14"
                          : isDone
                            ? "border-[1.5px] border-[#1B4332] bg-[#EEF4F0] text-[#1B4332]"
                            : "border-[1.5px] border-[#CFDCD4] bg-white text-[#7C8C83]"
                      }`}
                    >
                      <FlowStepIcon
                        step={step.id}
                        active={isActive}
                        size={14}
                        className={
                          !isActive && !isDone ? "opacity-65" : undefined
                        }
                      />
                    </span>
                    <span
                      className={`mt-1.5 text-[10.5px] tracking-[-0.02em] transition-colors ${
                        isActive
                          ? "font-extrabold text-[#1B4332]"
                          : isDone
                            ? "font-bold text-[#24332B]"
                            : "font-semibold text-[#6F7F76]"
                      }`}
                    >
                      {step.mobileLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subtle Divider (Desktop Only) */}
          <div className="my-4 hidden border-t border-[#121F18]/[0.05] sm:block" />

          {/* Row 3: 1-Line Spotlight Pitch + Real-Object Micro Preview Chip */}
          <div data-testid="flow-dock-caption">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeFlowStep.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                {/* Desktop 1-Line Layout */}
                <div className="hidden items-center justify-between gap-4 sm:flex">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="shrink-0 text-[14.5px] font-extrabold tracking-[-0.02em] text-[#1B4332]">
                      {activeFlowStep.title}
                    </span>
                    <p className="min-w-0 text-[13px] font-medium text-[#53635A] break-keep">
                      {activeFlowStep.pitch}
                    </p>
                  </div>

                  <StepMicroPreview stepId={activeFlowStep.id} />
                </div>

                {/* Mobile Single Spotlight Card */}
                <div className="mt-3.5 rounded-[18px] border border-[#121F18]/[0.08] bg-white px-4 py-3.5 shadow-[0_12px_28px_-22px_rgba(18,31,24,0.18)] sm:hidden">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-extrabold tracking-[-0.02em] text-[#121F18]">
                      {activeFlowStep.title}
                    </span>
                    <StepMicroPreview stepId={activeFlowStep.id} compact />
                  </div>
                  <p className="mt-1.5 text-[12.5px] font-medium leading-relaxed text-[#53635A] break-keep">
                    {activeFlowStep.pitch}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* SECTION 3: UNIFIED DEEP PINE 5-PILLAR FILTER & UPCOMING SESSIONS */}
      <section className="mx-auto mt-7 max-w-[1140px] px-4 pb-20 sm:mt-10 sm:px-7 sm:pb-28">
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 className="text-[20px] font-bold tracking-[-0.03em] text-[#121F18] sm:text-[22px]">
              다가오는 세션
              <span className="ml-1.5 font-grotesk text-[15px] font-bold tabular-nums text-[#2D6A4F]">
                {showFeedSkeleton ? "" : publicExploreSessions.length}
              </span>
            </h2>
            {activePillarObj && (
              <span className="text-[12.5px] font-semibold text-[#2D6A4F]">
                {activePillarObj.number} {activePillarObj.en} ·{" "}
                {activePillarObj.ko}
              </span>
            )}
          </div>

          <Link
            href="/explore"
            data-testid="home-explore-all-link"
            className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-[#53635A] transition-colors hover:text-[#1B4332]"
          >
            전체 캘린더 →
          </Link>
        </div>

        {/* Unified Deep Pine 5-Pillar Filter Bar */}
        <div
          data-testid="five-pillars-bar"
          role="tablist"
          aria-label="5대 웰니스 축"
          className="no-scrollbar scroll-fade-x mt-3.5 flex items-center gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedPillar === "all"}
            data-testid="home-pillar-all"
            onClick={() => setSelectedPillar("all")}
            className={`inline-flex h-[36px] shrink-0 items-center rounded-full px-4 text-[12.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] ${
              selectedPillar === "all"
                ? "bg-[#1B4332] text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.45)]"
                : "border border-[#121F18]/[0.09] bg-white text-[#53635A] hover:border-[#1B4332]/30 hover:text-[#121F18]"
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
                role="tab"
                aria-selected={active}
                data-testid={`home-pillar-${pillar.id}`}
                title={`${pillar.en} · ${pillar.ko}`}
                onClick={() =>
                  setSelectedPillar((prev) =>
                    prev === pillar.id ? "all" : pillar.id
                  )
                }
                className={`inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] ${
                  active
                    ? "bg-[#1B4332] text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.45)]"
                    : "border border-[#121F18]/[0.09] bg-white text-[#53635A] hover:border-[#1B4332]/30 hover:text-[#121F18]"
                }`}
              >
                <PillarIcon pillar={pillar.id} active={active} size={14} />
                <span
                  className={`font-grotesk text-[11px] font-bold tabular-nums ${
                    active ? "text-[#C9DFD2]" : "text-[#2D6A4F]"
                  }`}
                >
                  {pillar.number}
                </span>
                <span className="font-jakarta font-bold">{pillar.en}</span>
              </button>
            );
          })}
        </div>

        {/* Session Card Grid */}
        <div className="mt-5">
          {showFeedSkeleton ? (
            <div
              data-testid="home-sessions-skeleton"
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="space-y-3 rounded-[20px] border border-[#121F18]/[0.07] bg-white p-2.5 animate-pulse"
                >
                  <div className="aspect-[4/3] w-full rounded-[13px] bg-[#EEF2EF]" />
                  <div className="h-3 w-1/2 rounded bg-[#EEF2EF]" />
                  <div className="h-5 w-4/5 rounded bg-[#EEF2EF]" />
                  <div className="h-3 w-2/3 rounded bg-[#EEF2EF]" />
                </div>
              ))}
            </div>
          ) : publicExploreSessions.length === 0 ? (
            <div className="soft-card flex flex-col items-center px-6 py-14 text-center">
              <RawPebbleCharacter variant={pebbleVariant} size={68} />
              <p className="mt-4 text-[14.5px] font-semibold text-[#121F18]">
                해당 축에 예정된 공개 세션이 없습니다.
              </p>
              <div className="mt-4 flex items-center justify-center gap-2.5">
                {selectedPillar !== "all" && (
                  <button
                    type="button"
                    onClick={() => setSelectedPillar("all")}
                    className="btn-pine-soft inline-flex h-10 items-center rounded-full px-5 text-[13px] font-semibold"
                  >
                    전체 보기
                  </button>
                )}
                <Link
                  href="/new"
                  className="btn-pine-primary inline-flex h-10 items-center rounded-full px-5 text-[13px] font-bold"
                >
                  첫 세션 열기
                </Link>
              </div>
            </div>
          ) : (
            <div
              data-testid="home-public-sessions-grid"
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {publicExploreSessions.map((session, idx) => {
                const host = getHostById(session.hostId);
                const counts = getSessionCounts(session.id);
                return (
                  <motion.div
                    key={session.id}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.35,
                      delay: Math.min(idx * 0.04, 0.2),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <EditorialSessionCard
                      session={session}
                      host={host}
                      confirmedCount={counts.confirmed}
                      spotsLeft={counts.spotsLeft}
                    />
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
