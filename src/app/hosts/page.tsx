"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Check,
  Plus,
  Copy,
  ArrowUpRight,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { HOST_TYPE_LABELS, HostType, SPORT_META_CONFIG } from "@/lib/types";

const HOST_FILTERS: Array<{ id: "all" | HostType; label: string }> = [
  { id: "all", label: "전체" },
  { id: "influencer", label: "개인 · 크리에이터" },
  { id: "coach", label: "전문 코치" },
  { id: "crew", label: "커뮤니티 크루" },
  { id: "brand", label: "스포츠 브랜드" },
];

export default function HostsDirectoryPage() {
  const { hosts, sessions, followedHostIds, toggleFollowHost, showToast } = useApp();
  const [filter, setFilter] = useState<"all" | HostType>("all");

  const filtered = hosts.filter((h) =>
    filter === "all" ? true : h.hostType === filter
  );

  const copyLink = (handle: string) => {
    const url = `${window.location.origin}/@${handle}`;
    navigator.clipboard?.writeText(url);
    showToast(`/@${handle} 링크가 복사되었습니다.`, "dark");
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-7 pb-24 sm:px-6 md:pb-12 space-y-7">
      {/* Swiss Editorial Masthead */}
      <header className="flex flex-col gap-4 border-b border-[#0E0F10] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[30px] sm:text-[38px] font-extrabold leading-[1.12] tracking-[-0.04em] text-[#0E0F10] break-keep">
            호스트 & 크루
          </h1>
          <p className="mt-2 text-[14px] text-[#5A5D62] break-keep">
            구독해 두면 새 세션이 열릴 때 가장 먼저 알림을 받을 수 있습니다.
          </p>
        </div>

        <Link
          href="/studio"
          className="inline-flex items-center justify-center gap-1.5 self-start rounded-[6px] bg-[#0E0F10] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#E8451E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] sm:self-auto"
        >
          <Plus className="h-4 w-4" /> 호스트 등록
        </Link>
      </header>

      {/* Text Tabs + 2px #0E0F10 Underline */}
      <div className="flex items-center gap-6 overflow-x-auto border-b border-[#E6E5E0] no-scrollbar">
        {HOST_FILTERS.map((f) => {
          const count =
            f.id === "all"
              ? hosts.length
              : hosts.filter((h) => h.hostType === f.id).length;
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`relative shrink-0 pb-3 text-[13.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                active
                  ? "font-bold text-[#0E0F10]"
                  : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
              }`}
            >
              <span>{f.label}</span>
              <span className="ml-1.5 font-grotesk text-[11.5px] font-medium tabular-nums text-[#8E9298]">
                {count}
              </span>
              {active && (
                <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#0E0F10]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Host Cards Grid — Zero Stickers on Photography */}
      <div className="grid gap-5 sm:grid-cols-2">
        {filtered.map((host) => {
          const openCount = sessions.filter(
            (s) => s.hostId === host.id && s.status === "open"
          ).length;
          const isFollowing = followedHostIds.includes(host.id);
          const cleanIg = host.instagramHandle.replace(/^@+/, "");

          return (
            <div
              key={host.id}
              className="group flex flex-col overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white transition-colors hover:border-[#0E0F10]"
            >
              {/* Clean Sticker-Free Cover Banner */}
              <Link
                href={`/@${host.handle}`}
                className="block h-40 w-full shrink-0 overflow-hidden bg-[#EEEDE8]"
              >
                <img
                  src={host.coverUrl}
                  alt={host.name}
                  className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                />
              </Link>

              {/* Card Body */}
              <div className="flex flex-1 flex-col px-5 pb-5">
                {/* Square Initials Badge + Right Actions */}
                <div className="flex items-end justify-between gap-3">
                  <Link
                    href={`/@${host.handle}`}
                    className="-mt-7 relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-[6px] border-[3px] border-white bg-[#0E0F10] font-display text-[15px] font-bold text-white"
                  >
                    {host.avatarInitials}
                  </Link>

                  <div className="flex items-center gap-1.5 pt-3">
                    <button
                      type="button"
                      onClick={() => copyLink(host.handle)}
                      aria-label={`${host.name} 프로필 링크 복사`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                      title="프로필 링크 복사"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFollowHost(host.id)}
                      className={`inline-flex items-center gap-1 rounded-[6px] px-3.5 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                        isFollowing
                          ? "border border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10] hover:border-[#0E0F10]"
                          : "bg-[#0E0F10] text-white hover:bg-[#E8451E]"
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> 구독 중
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" /> 구독
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Editorial Type & Open Session / Recruiting Signal */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#5A5D62]">
                  <span className="font-semibold text-[#5A5D62]">
                    {HOST_TYPE_LABELS[host.hostType]}
                  </span>
                  {host.isRecruitingMembers && (
                    <>
                      <span className="text-[#DCDAD3]" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#0E0F10]">
                        <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                        신입 모집 중
                      </span>
                    </>
                  )}
                  {openCount > 0 && (
                    <>
                      <span className="text-[#DCDAD3]" aria-hidden="true">·</span>
                      <span className="font-grotesk font-bold tabular-nums text-[#E8451E]">
                        세션 {openCount}개 오픈
                      </span>
                    </>
                  )}
                </div>

                {/* Title & Handle */}
                <div className="mt-1">
                  <Link
                    href={`/@${host.handle}`}
                    className="inline-flex items-center gap-1 group/name"
                  >
                    <span className="font-display text-[18px] font-extrabold tracking-[-0.025em] text-[#0E0F10] group-hover/name:underline">
                      {host.name}
                    </span>
                    {host.isVerified && (
                      <BadgeCheck className="h-4 w-4 shrink-0 text-[#0E0F10]" />
                    )}
                  </Link>
                  <p className="font-grotesk text-[12px] text-[#8E9298]">
                    /@{host.handle}
                    {cleanIg ? ` · @${cleanIg}` : ""}
                  </p>
                </div>

                <p className="mt-2.5 text-[13.5px] font-semibold leading-snug text-[#0E0F10] break-keep">
                  {host.tagline}
                </p>
                <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[#5A5D62] break-keep">
                  {host.bio}
                </p>

                {/* Crew Spec Meta Line (Home Region · Regular Schedule · Pace Range) */}
                {(host.homeRegion || host.regularSchedule || host.paceRange) && (
                  <p className="mt-2.5 truncate rounded-[4px] border border-[#E6E5E0] bg-[#F5F4F0] px-2.5 py-1.5 font-grotesk text-[11.5px] tabular-nums text-[#5A5D62]">
                    {[host.homeRegion, host.regularSchedule, host.paceRange]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}

                {/* Primary Sports */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {host.primarySports.map((sp) => (
                    <span
                      key={sp}
                      className="rounded-[4px] bg-[#F5F4F0] px-2 py-0.5 text-[11px] font-medium text-[#5A5D62]"
                    >
                      {SPORT_META_CONFIG[sp].label}
                    </span>
                  ))}
                </div>

                {/* Clean Hairline Footer */}
                <div className="mt-auto pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E5E0] pt-3.5">
                    <div className="flex flex-wrap items-center gap-3 font-grotesk text-[12px] tabular-nums text-[#5A5D62]">
                      <span className="font-semibold text-[#0E0F10]">
                        정회원 {host.memberCount}명
                      </span>
                      <span>세션 {host.totalSessionsHosted}회</span>
                      <span>출석 {host.avgAttendanceRate}%</span>
                      <span>구독 {host.followerCount.toLocaleString("ko-KR")}</span>
                    </div>

                    <Link
                      href={`/@${host.handle}`}
                      className="inline-flex items-center gap-0.5 text-[12px] font-bold text-[#0E0F10] transition-colors hover:text-[#E8451E]"
                    >
                      캘린더 보기 <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
