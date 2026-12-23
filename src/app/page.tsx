"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { useApp } from "@/lib/store";
import { EditorialSessionCard } from "@/components/EditorialSessionCard";
import {
  getSpectrumForCategory,
  WELLNESS_SPECTRUMS,
  WellnessSpectrum,
} from "@/lib/types";
import { getEffectiveSessionStart, isPastSingleSession } from "@/lib/format";

const HERO_MOODS = [
  {
    id: "move",
    label: "움직임",
    poster: "/posters/run-club.jpg",
    alt: "함께 달리는 러닝 커뮤니티",
  },
  {
    id: "restore",
    label: "회복",
    poster: "/posters/wellness.jpg",
    alt: "호흡과 회복의 웰니스 세션",
  },
  {
    id: "nature",
    label: "자연",
    poster: "/posters/hiking.jpg",
    alt: "자연 속 트레일과 하이킹",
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

  const [moodIdx, setMoodIdx] = useState(0);
  const [spectrum, setSpectrum] = useState<"all" | WellnessSpectrum>("all");
  const [nowMs] = useState(() => Date.now());

  const publicExploreSessions = useMemo(() => {
    const visible = sessions.filter(
      (s) =>
        s.status === "open" &&
        s.visibility !== "members_only" &&
        s.isPublicExplore !== false
    );
    const filtered =
      spectrum === "all"
        ? visible
        : visible.filter((s) => getSpectrumForCategory(s.sportCategory) === spectrum);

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
  }, [sessions, spectrum, nowMs]);

  const showFeedSkeleton = !hydrated || (loadingLive && sessions.length === 0);

  return (
    <div className="bg-[#FAF9F7]">
      {/* SECTION 1: FULL-BLEED OBSIDIAN CINEMATIC HERO */}
      <section
        data-testid="obsidian-hero"
        className="relative flex min-h-[68vh] max-h-[820px] flex-col justify-end overflow-hidden bg-[#0B0C0B] sm:min-h-[76vh]"
      >
        {/* Crossfading Full-Bleed Photography */}
        {HERO_MOODS.map((mood, idx) => (
          <img
            key={mood.id}
            src={mood.poster}
            alt={mood.alt}
            aria-hidden={moodIdx !== idx}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              moodIdx === idx ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}

        {/* Cinematic Obsidian Scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(11,12,11,0.92) 0%, rgba(11,12,11,0.42) 55%, rgba(11,12,11,0.38) 100%)",
          }}
        />

        {/* Hero Editorial Content */}
        <div className="relative z-10 mx-auto w-full max-w-[1160px] px-4 pb-10 pt-24 sm:px-6 sm:pb-14 sm:pt-28">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-5">
              <h1 className="font-display text-[34px] font-extrabold leading-[1.08] tracking-[-0.04em] text-white break-keep [text-wrap:balance] sm:text-[52px] lg:text-[62px]">
                본래의 에너지는 함께 움직이고, 숨 쉬고, 회복할 때 깨어난다.
              </h1>

              <p className="text-[14px] font-medium text-white/75 sm:text-[15.5px]">
                전국 웰니스 호스트 OS · 30초 개설 · 수수료 0%
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/new"
                  data-testid="hero-create-session-cta"
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-[8px] bg-white px-6 text-[14.5px] font-bold text-[#0B0C0B] transition-colors hover:bg-[#E8451E] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Plus className="h-4 w-4" />
                  세션 만들기
                </Link>

                <Link
                  href="/explore"
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-[8px] border border-white/25 bg-white/10 px-5 text-[14px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  캘린더 둘러보기
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {isAuthenticated && myHostProfile && (
                <div>
                  <Link
                    href="/my?tab=host"
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-white/70 underline underline-offset-4 transition-colors hover:text-white"
                  >
                    /@{myHostProfile.handle} 관리
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>

            {/* Restrained 3-Word Mood Switcher */}
            <div
              role="group"
              aria-label="웰니스 무드 전환"
              data-testid="hero-mood-switcher"
              className="flex items-center gap-1 self-start rounded-[8px] border border-white/15 bg-white/10 p-1 backdrop-blur-md lg:self-end"
            >
              {HERO_MOODS.map((mood, idx) => {
                const active = moodIdx === idx;
                return (
                  <button
                    key={mood.id}
                    type="button"
                    data-testid={`hero-mood-${mood.id}`}
                    onClick={() => setMoodIdx(idx)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      active
                        ? "bg-white text-[#0B0C0B]"
                        : "text-white/75 hover:text-white"
                    }`}
                  >
                    {active && (
                      <span
                        className="h-[5px] w-[5px] bg-[#E8451E]"
                        aria-hidden="true"
                      />
                    )}
                    {mood.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: DAYLIGHT LOOKBOOK CURATION FEED */}
      <section className="mx-auto max-w-[1160px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-8 flex flex-col gap-4 border-b border-[#E6E3DC] pb-5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <h2 className="font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10] sm:text-[26px]">
              다가오는 세션{" "}
              <span className="font-grotesk text-[16px] font-semibold tabular-nums text-[#8E9298]">
                {showFeedSkeleton ? "" : publicExploreSessions.length}
              </span>
            </h2>

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                data-testid="home-spectrum-all"
                onClick={() => setSpectrum("all")}
                className={`min-h-[36px] shrink-0 rounded-[8px] border px-3 text-[12.5px] font-semibold transition-colors ${
                  spectrum === "all"
                    ? "border-[#0B0C0B] bg-[#0B0C0B] text-white"
                    : "border-[#D8D4CA] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                }`}
              >
                전체
              </button>
              {WELLNESS_SPECTRUMS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  data-testid={`home-spectrum-${sp.id}`}
                  onClick={() => setSpectrum(sp.id)}
                  className={`min-h-[36px] shrink-0 rounded-[8px] border px-3 text-[12.5px] font-semibold transition-colors ${
                    spectrum === sp.id
                      ? "border-[#0B0C0B] bg-[#0B0C0B] text-white"
                      : "border-[#D8D4CA] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>

          <Link
            href="/explore"
            data-testid="home-explore-all-link"
            className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-[#0E0F10] transition-colors hover:text-[#E8451E]"
          >
            전체 캘린더 →
          </Link>
        </div>

        {showFeedSkeleton ? (
          <div
            data-testid="home-sessions-skeleton"
            className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3"
          >
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-3 animate-pulse">
                <div className="aspect-[4/3] w-full rounded-[10px] bg-[#F1EFEA]" />
                <div className="h-3 w-2/3 rounded bg-[#F1EFEA]" />
                <div className="h-5 w-4/5 rounded bg-[#F1EFEA]" />
                <div className="h-3 w-1/2 rounded bg-[#F1EFEA]" />
              </div>
            ))}
          </div>
        ) : publicExploreSessions.length === 0 ? (
          <div className="rounded-[12px] border border-[#E6E3DC] bg-white px-6 py-14 text-center">
            <p className="text-[14.5px] font-bold text-[#0E0F10]">
              예정된 공개 세션이 없습니다.
            </p>
            <Link
              href="/new"
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-[8px] bg-[#0B0C0B] px-5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              <Plus className="h-4 w-4" />
              첫 세션 열기
            </Link>
          </div>
        ) : (
          <div
            data-testid="home-public-sessions-grid"
            className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3"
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
