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
    <div className="mx-auto max-w-[1160px] px-4 sm:px-6 space-y-10 sm:space-y-12">
      {/* ============================================================ */}
      {/* 1. SLIM HIP EDITORIAL HEADER                                 */}
      {/* ============================================================ */}
      <section className="pt-5 sm:pt-7 space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#111315] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <span className="h-2 w-2 rounded-full bg-[#B8F200] animate-pulse ring-2 ring-[#C8FF00]/50" />
          <span>
            지금 <strong className="font-grotesk">{openSessionCount}개</strong> 세션 모집 중 · 서울 핵심 거점
          </span>
        </div>

        <h1 className="font-display text-[26px] sm:text-[36px] font-extrabold leading-[1.16] tracking-[-0.035em] text-[#111315]">
          함께 움직일 때,{" "}
          <span className="volt-highlight">가장 살아있는 에너지</span>
        </h1>
      </section>

      {/* ============================================================ */}
      {/* 2. UNIFIED SINGLE-VIEW EXPLORER (Photo + Date + Map)         */}
      {/* ============================================================ */}
      <UnifiedSessionExplorer />

      {/* ============================================================ */}
      {/* 3. FEATURED HOSTS STRIP (4-Col) + 1-LINE HOST ₩0 BANNER      */}
      {/* ============================================================ */}
      <section className="space-y-4 border-t border-black/[0.06] pt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[19px] font-extrabold tracking-[-0.03em] text-[#111315]">
            추천 호스트 & 크루
          </h2>
          <Link
            href="/hosts"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#5C6066] hover:text-[#111315]"
          >
            전체 보기 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {hosts.slice(0, 4).map((host) => {
            const isFollowing = followedHostIds.includes(host.id);
            return (
              <div
                key={host.id}
                className="flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-white p-4 transition hover:border-black/[0.16]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/@${host.handle}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#111315] font-display text-[12px] font-bold text-[#C8FF00]"
                    >
                      {host.avatarInitials}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleFollowHost(host.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        isFollowing
                          ? "bg-black/[0.06] text-[#111315]"
                          : "bg-[#111315] text-white hover:text-[#C8FF00]"
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <Check className="h-3 w-3" /> 구독 중
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" /> 구독
                        </>
                      )}
                    </button>
                  </div>

                  <Link href={`/@${host.handle}`} className="mt-3 block group">
                    <div className="flex items-center gap-1">
                      <span className="truncate font-display text-[14px] font-bold text-[#111315] group-hover:underline">
                        {host.name}
                      </span>
                      {host.isVerified && (
                        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[12px] text-[#5C6066]">
                      {host.tagline}
                    </p>
                  </Link>
                </div>

                <p className="mt-3 pt-2.5 border-t border-black/[0.05] font-grotesk text-[11px] text-[#8B9098]">
                  누적 {host.totalSessionsHosted}회 · 출석률 {host.avgAttendanceRate}%
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Clean 1-Line Host ₩0 Banner */}
      <section className="flex flex-col gap-3 border-t border-black/[0.06] py-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-[#474B52]">
          <strong className="font-display font-bold text-[#111315]">
            호스트 · 크루 평생 월 0원
          </strong>{" "}
          — 구글폼·계좌확인·엑셀 대신 링크 하나로 세션을 운영하세요.
        </p>
        <Link
          href="/studio"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#C8FF00] px-4 py-1.5 text-[13px] font-bold text-[#111315] transition hover:brightness-95"
        >
          호스트 스튜디오 시작하기 <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>
    </div>
  );
}
