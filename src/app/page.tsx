"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, Plus } from "lucide-react";
import { useApp } from "@/lib/store";
import { UnifiedSessionExplorer } from "@/components/UnifiedSessionExplorer";

export default function DiscoverHomePage() {
  const { sessions, hosts, followedHostIds, toggleFollowHost } = useApp();

  const openSessionCount = useMemo(
    () =>
      sessions.filter(
        (s) => s.status === "open" && s.visibility !== "members_only"
      ).length,
    [sessions]
  );

  return (
    <div className="mx-auto max-w-[1160px] px-4 sm:px-6 space-y-7 sm:space-y-8">
      {/* ============================================================ */}
      {/* 1. FLAGSHIP ATHLETIC EDITORIAL HEADER (Compact Above-Fold)   */}
      {/* ============================================================ */}
      <section className="pt-4 sm:pt-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/90 px-3 py-1 text-[11.5px] font-semibold text-[#111315] shadow-[0_1px_2px_rgba(17,19,21,0.03)]">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#B8F200] motion-safe:animate-pulse ring-2 ring-[#C8FF00]/50"
              />
              <span className="tabular-nums">
                지금 <strong className="font-grotesk font-bold">{openSessionCount}개</strong> 세션 모집 중
              </span>
              <span aria-hidden="true" className="text-black/20">
                ·
              </span>
              <span
                translate="no"
                className="font-grotesk text-[10.5px] font-bold tracking-[0.06em] text-[#555960]"
              >
                SEOUL
              </span>
            </div>

            <h1 className="font-display text-[26px] sm:text-[36px] font-extrabold leading-[1.14] tracking-[-0.035em] text-[#111315] break-keep [text-wrap:balance]">
              함께 움직일 때,{" "}
              <span className="volt-highlight">가장 살아있는 에너지</span>
            </h1>
          </div>

          {/* Right Restrained Editorial Context Bar (Desktop md+) */}
          <div className="hidden md:flex items-center gap-5 border-l border-black/[0.08] pl-5 pb-1">
            <div className="space-y-0.5">
              <p
                translate="no"
                className="font-grotesk text-[11px] font-bold tracking-[0.08em] text-[#111315] tabular-nums"
              >
                4 CORE SPORTS
              </p>
              <p className="text-[11px] font-medium text-[#555960]">
                러닝 · 트레일 · HYROX · 요가
              </p>
            </div>

            <div className="h-7 w-[1px] bg-black/[0.08]" aria-hidden="true" />

            <div className="space-y-0.5">
              <p
                translate="no"
                className="font-grotesk text-[11px] font-bold tracking-[0.08em] text-[#111315] tabular-nums"
              >
                SEOUL HUBS · HOST ₩0
              </p>
              <p className="text-[11px] font-medium text-[#555960]">
                한강 · 성수·남산 · 북한산·청계산
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. UNIFIED SINGLE-VIEW EXPLORER (Editorial Feed + Radar Map) */}
      {/* ============================================================ */}
      <UnifiedSessionExplorer />

      {/* ============================================================ */}
      {/* 3. FEATURED HOSTS STRIP (4-Col Cover Cards) + HOST ₩0 BAR    */}
      {/* ============================================================ */}
      <section className="space-y-4 border-t border-black/[0.07] pt-8">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-[19px] font-extrabold tracking-[-0.03em] text-[#111315] [text-wrap:balance]">
            추천 호스트 & 크루
          </h2>
          <Link
            href="/hosts"
            className="group inline-flex items-center gap-1 rounded-full px-2 py-1 text-[13px] font-semibold text-[#555960] transition-colors hover:text-[#111315] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]"
          >
            전체 보기
            <ArrowRight
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {hosts.slice(0, 4).map((host) => {
            const isFollowing = followedHostIds.includes(host.id);
            return (
              <div
                key={host.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-black/[0.07] bg-white transition-[border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-black/[0.16] hover:shadow-[0_12px_28px_-16px_rgba(17,19,21,0.16)]"
              >
                {/* Thin Editorial Cover Banner Strip */}
                <Link
                  href={`/@${host.handle}`}
                  className="relative block h-14 w-full shrink-0 overflow-hidden bg-[#EAEAE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#111315]"
                >
                  <img
                    src={host.coverUrl}
                    alt={`${host.name} 커버`}
                    width={320}
                    height={56}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent"
                  />
                </Link>

                {/* Card Body */}
                <div className="flex flex-1 flex-col px-4 pb-4">
                  <div className="flex items-end justify-between gap-2">
                    <Link
                      href={`/@${host.handle}`}
                      aria-label={`${host.name} 캘린더로 이동`}
                      className="relative z-10 -mt-5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-[3px] border-white bg-[#111315] font-display text-[12px] font-extrabold text-[#C8FF00] shadow-sm transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]"
                    >
                      {host.avatarInitials}
                    </Link>

                    <button
                      type="button"
                      onClick={() => toggleFollowHost(host.id)}
                      className={`mt-2 inline-flex min-h-[30px] items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-bold transition-[background-color,color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] focus-visible:ring-offset-1 ${
                        isFollowing
                          ? "bg-black/[0.06] text-[#111315] hover:bg-black/[0.1]"
                          : "bg-[#111315] text-white hover:text-[#C8FF00]"
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <Check aria-hidden="true" className="h-3 w-3" /> 구독 중
                        </>
                      ) : (
                        <>
                          <Plus aria-hidden="true" className="h-3 w-3" /> 구독
                        </>
                      )}
                    </button>
                  </div>

                  <Link
                    href={`/@${host.handle}`}
                    className="mt-2.5 block focus-visible:outline-none focus-visible:underline"
                  >
                    <div className="flex items-center gap-1">
                      <span className="truncate font-display text-[14.5px] font-extrabold tracking-[-0.02em] text-[#111315] group-hover:underline">
                        {host.name}
                      </span>
                      {host.isVerified && (
                        <BadgeCheck
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[12px] text-[#555960]">
                      {host.tagline}
                    </p>
                  </Link>

                  <div className="mt-auto pt-3">
                    <p className="border-t border-black/[0.06] pt-2.5 font-grotesk text-[11px] font-semibold tabular-nums text-[#555960]">
                      누적 {host.totalSessionsHosted}회 · 출석률 {host.avgAttendanceRate}%
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Clean 1-Line Host ₩0 Banner */}
      <section className="flex flex-col gap-3 border-t border-black/[0.07] py-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-[#3F4349]">
          <strong className="font-display font-extrabold text-[#111315]">
            호스트 · 크루 평생 월 0원
          </strong>{" "}
          — 구글폼·계좌확인·엑셀 대신 링크 하나로 세션을 운영하세요.
        </p>
        <Link
          href="/studio"
          className="group inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#C8FF00] px-4.5 py-2 text-[13px] font-extrabold text-[#111315] transition-[filter,transform] duration-150 hover:brightness-95 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] focus-visible:ring-offset-2"
        >
          호스트 스튜디오 시작하기
          <ArrowRight
            aria-hidden="true"
            className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5"
          />
        </Link>
      </section>
    </div>
  );
}
