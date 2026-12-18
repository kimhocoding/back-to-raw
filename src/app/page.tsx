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
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6 space-y-8 sm:space-y-10">
      {/* ============================================================ */}
      {/* 1. SWISS TRACK EDITORIAL MASTHEAD (Zero AI Pill/Highlighter) */}
      {/* ============================================================ */}
      <section className="flex flex-col gap-3 border-b border-[#0E0F10] pt-6 pb-5 sm:pt-7 sm:pb-6 md:flex-row md:items-end md:justify-between">
        <h1 className="font-display text-[30px] sm:text-[42px] font-extrabold leading-[1.12] tracking-[-0.04em] text-[#0E0F10] break-keep [text-wrap:balance]">
          서울에서 지금, 함께 움직이는 시간.
        </h1>

        <p className="inline-flex items-center gap-2 font-grotesk text-[13px] tabular-nums text-[#5A5D62] shrink-0">
          <span
            aria-hidden="true"
            className="inline-block h-[6px] w-[6px] bg-[#E8451E]"
          />
          <span>
            서울 오픈 세션{" "}
            <strong className="font-bold text-[#0E0F10]">{openSessionCount}</strong>
          </span>
          <span aria-hidden="true" className="text-[#DCDAD3]">
            ·
          </span>
          <span>호스트 평생 0원</span>
        </p>
      </section>

      {/* ============================================================ */}
      {/* 2. UNIFIED EDITORIAL EXPLORER (4:3 Feed + Positron Map)      */}
      {/* ============================================================ */}
      <UnifiedSessionExplorer />

      {/* ============================================================ */}
      {/* 3. FEATURED HOSTS & CREWS (4-Col Swiss Gallery Cards)        */}
      {/* ============================================================ */}
      <section className="space-y-5 border-t border-[#E6E5E0] pt-9">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-[20px] font-bold tracking-[-0.03em] text-[#0E0F10]">
            추천 호스트 & 크루
          </h2>
          <Link
            href="/hosts"
            className="group inline-flex items-center gap-1 text-[13px] font-semibold text-[#5A5D62] transition-colors hover:text-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] rounded-[4px]"
          >
            <span>전체 보기</span>
            <ArrowRight
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {hosts.slice(0, 4).map((host) => {
            const isFollowing = followedHostIds.includes(host.id);
            return (
              <div
                key={host.id}
                className="group flex flex-col overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white transition-colors duration-200 hover:border-[#0E0F10]"
              >
                {/* Clean 16:9 Cover Photography (Zero Overlays) */}
                <Link
                  href={`/@${host.handle}`}
                  className="block aspect-[16/9] w-full shrink-0 overflow-hidden bg-[#EEEDE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0E0F10]"
                >
                  <img
                    src={host.coverUrl}
                    alt={`${host.name} 커버`}
                    width={320}
                    height={180}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </Link>

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/@${host.handle}`}
                      aria-label={`${host.name} 캘린더로 이동`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-[#0E0F10] font-display text-[11px] font-bold text-white transition-colors hover:bg-[#E8451E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                    >
                      {host.avatarInitials}
                    </Link>

                    <button
                      type="button"
                      onClick={() => toggleFollowHost(host.id)}
                      className={`inline-flex h-8 items-center gap-1 rounded-[6px] px-3 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                        isFollowing
                          ? "border border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10] hover:border-[#0E0F10]"
                          : "bg-[#0E0F10] text-white hover:bg-[#E8451E]"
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
                    className="mt-3 block focus-visible:outline-none focus-visible:underline"
                  >
                    <div className="flex items-center gap-1">
                      <span className="truncate font-display text-[15px] font-bold tracking-[-0.02em] text-[#0E0F10] group-hover:underline">
                        {host.name}
                      </span>
                      {host.isVerified && (
                        <BadgeCheck
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-[#0E0F10]"
                        />
                      )}
                    </div>
                    <p className="mt-1 line-clamp-1 text-[12.5px] text-[#5A5D62]">
                      {host.tagline}
                    </p>
                  </Link>

                  <div className="mt-auto pt-3.5">
                    <p className="border-t border-[#E6E5E0] pt-2.5 font-grotesk text-[11.5px] font-medium tabular-nums text-[#8E9298]">
                      세션 {host.totalSessionsHosted}회 · 출석률 {host.avgAttendanceRate}%
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 4. MATTE LIMESTONE HOST ₩0 STRIP                             */}
      {/* ============================================================ */}
      <section className="flex flex-col gap-4 rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <p className="font-display text-[15px] font-bold text-[#0E0F10]">
            호스트 · 크루 평생 월 0원
          </p>
          <p className="text-[13px] text-[#5A5D62]">
            구글폼·계좌확인·엑셀 명단 대신 링크 하나로 신청부터 출석까지 운영하세요.
          </p>
        </div>
        <Link
          href="/studio"
          className="group inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[#E8451E] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] focus-visible:ring-offset-2"
        >
          <span>호스트 스튜디오 시작</span>
          <ArrowRight
            aria-hidden="true"
            className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5"
          />
        </Link>
      </section>
    </div>
  );
}
