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
  { id: "influencer", label: "인플루언서" },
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
    <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium text-[#696D73]">
            인증 크리에이터 · 크루 캘린더
          </p>
          <h1 className="mt-0.5 text-[28px] font-semibold tracking-[-0.03em] text-[#131517]">
            호스트 & 크루
          </h1>
          <p className="mt-1 text-[14px] text-[#696D73]">
            구독해 두면 새 세션이 열릴 때 가장 먼저 알림을 받을 수 있습니다.
          </p>
        </div>

        <Link
          href="/studio/new"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#131517] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#2C2F33]"
        >
          <Plus className="h-4 w-4" />내 호스트 캘린더 시작
        </Link>
      </div>

      {/* Clean Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {HOST_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${
              filter === f.id
                ? "bg-[#131517] text-white"
                : "border border-black/[0.07] bg-white text-[#696D73] hover:text-[#131517]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Host Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((host) => {
          const openCount = sessions.filter(
            (s) => s.hostId === host.id && s.status === "open"
          ).length;
          const isFollowing = followedHostIds.includes(host.id);

          return (
            <div
              key={host.id}
              className="overflow-hidden rounded-[20px] border border-black/[0.06] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.025)] transition hover:border-black/[0.14] hover:shadow-[0_10px_28px_-12px_rgba(0,0,0,0.12)]"
            >
              <div className="relative h-28 w-full bg-[#F3F4F6]">
                <img
                  src={host.coverUrl}
                  alt={host.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute left-3.5 right-3.5 top-3 flex items-center justify-between">
                  <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-[#131517] backdrop-blur">
                    {HOST_TYPE_LABELS[host.hostType]}
                  </span>
                  {openCount > 0 && (
                    <span className="rounded-full bg-[#131517] px-2.5 py-0.5 text-[11px] font-medium text-white">
                      모집 중 {openCount}건
                    </span>
                  )}
                </div>
              </div>

              <div className="p-5">
                <div className="-mt-10 flex items-end justify-between gap-3 relative">
                  <div className="flex items-end gap-3">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-white bg-[#131517] text-[15px] font-semibold text-white shadow-sm">
                      {host.avatarInitials}
                    </span>
                    <div className="pb-0.5">
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/@${host.handle}`}
                          className="text-[16px] font-semibold text-[#131517] hover:underline"
                        >
                          {host.name}
                        </Link>
                        {host.isVerified && (
                          <BadgeCheck className="h-4 w-4 text-[#3B82F6]" />
                        )}
                      </div>
                      <p className="text-[12px] text-[#696D73]">/@{host.handle}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyLink(host.handle)}
                    className="rounded-full bg-black/[0.05] p-2 text-[#696D73] hover:bg-black/[0.1] hover:text-[#131517]"
                    title="링크 복사"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="mt-3 text-[13px] font-medium text-[#131517]">{host.tagline}</p>
                <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[#696D73]">
                  {host.bio}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {host.primarySports.map((sp) => (
                    <span
                      key={sp}
                      className="rounded-lg bg-[#F7F8F9] px-2 py-0.5 text-[11px] font-medium text-[#474B52]"
                    >
                      {SPORT_META_CONFIG[sp].label}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-black/[0.05] pt-3.5">
                  <div className="flex gap-3 text-[12px] text-[#696D73]">
                    <span>세션 {host.totalSessionsHosted}회</span>
                    <span>출석 {host.avgAttendanceRate}%</span>
                    <span>구독 {host.followerCount.toLocaleString()}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleFollowHost(host.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
                        isFollowing
                          ? "bg-black/[0.06] text-[#131517]"
                          : "bg-[#131517] text-white hover:bg-[#2C2F33]"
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
                    <Link
                      href={`/@${host.handle}`}
                      className="inline-flex items-center gap-0.5 rounded-full bg-black/[0.05] px-3 py-1.5 text-[12px] font-medium text-[#131517] hover:bg-black/[0.1]"
                    >
                      열기 <ArrowUpRight className="h-3.5 w-3.5" />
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
