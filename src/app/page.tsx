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
  label: string;
  mobileLabel: string;
  shortSub: string;
  detail: string;
  tags: readonly string[];
}

const ALL_IN_ONE_STEPS: readonly AllInOneStep[] = [
  {
    id: "create",
    number: "01",
    label: "30초 생성",
    mobileLabel: "30초 생성",
    shortSub: "5대 축 · 양각 커버 10종",
    detail: "5대 웰니스 축과 양각 코튼 커버 10종으로 30초 만에 초대장을 완성해요",
    tags: ["5대 웰니스 축", "양각 코튼 커버 10종", "실시간 미리보기"],
  },
  {
    id: "share",
    number: "02",
    label: "1초 공유",
    mobileLabel: "1초 공유",
    shortSub: "9:16 코튼 스토리 포스터",
    detail: "초대 링크, 인스타 9:16 코튼 포스터, 초대 문구를 1초 만에 복사·저장해요",
    tags: ["초대 링크 복사", "9:16 코튼 포스터", "초대 문구 복사"],
  },
  {
    id: "manage",
    number: "03",
    label: "참가자 · 운영진",
    mobileLabel: "참가자·운영",
    shortSub: "수수료 0% · 역할 분리",
    detail: "수수료 0% 계좌 입금 확인, 대기자 자동 승격, 매니저·스태프 공동 운영까지 지원해요",
    tags: ["결제 수수료 0%", "대기자 자동 승격", "공동 운영진 초대"],
  },
  {
    id: "alimtalk",
    number: "04",
    label: "카카오 알림톡",
    mobileLabel: "알림톡",
    shortSub: "자동 확정 · 예약 공지",
    detail: "예약 확정·승인 자동 알림과 원하는 시간대 현장 공지 예약 발송을 지원해요",
    tags: ["자동 확정 알림", "시작 전 리마인더", "현장 공지 예약 발송"],
  },
  {
    id: "checkin",
    number: "05",
    label: "바코드 출석",
    mobileLabel: "바코드 출석",
    shortSub: "카메라 스캔 · 원터치",
    detail: "참가자 바코드 패스를 스마트폰 카메라로 스캔해 1초 만에 현장 출석 처리해요",
    tags: ["바코드 패스 자동 발급", "카메라 스캔 체크인", "원터치 노쇼 관리"],
  },
  {
    id: "photos",
    number: "06",
    label: "애프터 · 리포트",
    mobileLabel: "리포트·포토",
    shortSub: "포토 · 후기 · 결과 CSV",
    detail: "세션 종료 후 공유 포토 앨범, 10초 후기, 출석·성별·연령 결과 리포트까지 정리해요",
    tags: ["공유 포토 앨범", "10초 한줄 후기", "결과 리포트 CSV/PDF"],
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

      {/* SECTION 2: 6-STEP PINE DUOTONE ALL-IN-ONE CARDS */}
      <section className="mx-auto mt-6 max-w-[1140px] px-4 sm:mt-8 sm:px-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#EEF4F0] px-2.5 py-0.5 font-jakarta text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#1B4332]">
              ALL-IN-ONE
            </span>
            <h2 className="text-[13.5px] font-bold tracking-[-0.02em] text-[#121F18] sm:text-[14px]">
              단 한 번의 생성으로 모집·알림·출석·리포트까지 한 번에
            </h2>
          </div>

          <span className="hidden text-[12px] font-medium text-[#7C8C83] sm:inline">
            각 단계를 눌러 기능을 확인해 보세요
          </span>
        </div>

        <div
          data-testid="all-in-one-flow-bar"
          onMouseEnter={() => setFlowPaused(true)}
          onMouseLeave={() => setFlowPaused(false)}
          className="grid grid-cols-3 gap-2 sm:gap-2.5 lg:grid-cols-6"
        >
          {ALL_IN_ONE_STEPS.map((step, idx) => {
            const isActive = idx === activeFlowIdx;
            return (
              <motion.button
                key={step.id}
                type="button"
                data-testid={`flow-step-${step.id}`}
                aria-pressed={isActive}
                whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                transition={{ type: "spring", stiffness: 420, damping: 26 }}
                onClick={() => {
                  setActiveFlowIdx(idx);
                  setFlowLocked(true);
                }}
                onMouseEnter={() => {
                  if (!flowLocked) setActiveFlowIdx(idx);
                }}
                className={`group flex flex-col justify-between rounded-[16px] p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] sm:p-3.5 ${
                  isActive
                    ? "border-[1.5px] border-[#1B4332] bg-white shadow-[0_12px_26px_-14px_rgba(27,67,50,0.22)]"
                    : "border border-[#121F18]/[0.08] bg-white/90 hover:border-[#1B4332]/30"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] transition-colors ${
                      isActive ? "bg-[#1B4332]" : "bg-[#EEF4F0]"
                    }`}
                  >
                    <FlowStepIcon step={step.id} active={isActive} size={17} />
                  </span>
                  <span
                    className={`font-grotesk text-[11px] font-bold tabular-nums transition-colors ${
                      isActive ? "text-[#121F18]" : "text-[#8B9B92]"
                    }`}
                  >
                    {step.number}
                  </span>
                </div>

                <div className="mt-3">
                  <span className="block text-[13px] font-bold tracking-[-0.02em] text-[#121F18] sm:hidden">
                    {step.mobileLabel}
                  </span>
                  <span className="hidden text-[14px] font-bold tracking-[-0.02em] text-[#121F18] sm:block">
                    {step.label}
                  </span>
                  <span className="mt-0.5 hidden text-[11.5px] leading-snug text-[#53635A] break-keep sm:block">
                    {step.shortSub}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Bottom Interactive Live Summary Strip (Always visible on Desktop & Mobile) */}
        <div
          data-testid="flow-dock-caption"
          className="mt-3 rounded-[16px] border border-[#1B4332]/15 bg-white px-4 py-3 shadow-[0_10px_24px_-18px_rgba(27,67,50,0.22)]"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeFlowStep.id}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#1B4332] px-2.5 py-0.5 font-grotesk text-[11px] font-bold tabular-nums text-[#FAFBF9]">
                  <span>{activeFlowStep.number}</span>
                  <span>{activeFlowStep.label}</span>
                </span>
                <p className="text-[12.5px] font-semibold leading-snug text-[#121F18] break-keep sm:text-[13px]">
                  {activeFlowStep.detail}
                </p>
                <div className="hidden items-center gap-1.5 xl:flex">
                  {activeFlowStep.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex shrink-0 items-center rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <Link
                href="/new"
                className="hidden shrink-0 items-center gap-1 text-[12.5px] font-bold text-[#1B4332] transition-opacity hover:opacity-75 sm:inline-flex"
              >
                <span>세션 만들어보기 →</span>
              </Link>
            </motion.div>
          </AnimatePresence>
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
