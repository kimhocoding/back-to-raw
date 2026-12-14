"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bell,
  BellRing,
  Sparkles,
  ArrowUpRight,
  Copy,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { HOST_TYPE_LABELS, HostType, SPORT_META_CONFIG } from "@/lib/types";

const HOST_FILTERS: Array<{ id: "all" | HostType; label: string }> = [
  { id: "all", label: "ALL HOSTS" },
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
    showToast(`/@${handle} 링크가 복사되었습니다.`, "volt");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#0A0A0A] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
            VERIFIED CREATORS & CREWS
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-[#0A0A0A]">
            호스트 & 크루 디렉토리
          </h1>
          <p className="mt-1 text-[13px] text-[#52544F]">
            팔로우해 두면 인기 호스트가 새 세션을 열자마자 오픈 알림을 받을 수 있습니다.
          </p>
        </div>

        <Link
          href="/studio/new"
          className="inline-flex items-center justify-center gap-1.5 bg-[#0A0A0A] px-5 py-2.5 font-mono text-[12px] font-bold text-white transition hover:bg-[#FF4500]"
        >
          <Sparkles className="h-4 w-4 text-[#FF4500]" />내 호스트 홈 0원 만들기
        </Link>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {HOST_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`shrink-0 border border-[#0A0A0A] px-4 py-1.5 font-mono text-[11px] font-bold transition ${
              filter === f.id
                ? "bg-[#0A0A0A] text-white"
                : "bg-white text-[#0A0A0A] hover:bg-[#ECECE6]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Host Cards Grid */}
      <div className="grid gap-5 sm:grid-cols-2">
        {filtered.map((host) => {
          const openCount = sessions.filter(
            (s) => s.hostId === host.id && s.status === "open"
          ).length;
          const isFollowing = followedHostIds.includes(host.id);

          return (
            <div
              key={host.id}
              className="overflow-hidden border border-[#0A0A0A] bg-white transition hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#0A0A0A]"
            >
              <div className="relative h-32 w-full border-b border-[#0A0A0A] bg-[#0A0A0A]">
                <img
                  src={host.coverUrl}
                  alt={host.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                <div className="absolute left-4 right-4 top-3 flex items-center justify-between">
                  <span className="bg-[#0A0A0A] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {HOST_TYPE_LABELS[host.hostType]}
                  </span>
                  {openCount > 0 && (
                    <span className="bg-[#FF4500] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      모집 중 {openCount}건
                    </span>
                  )}
                </div>
              </div>

              <div className="p-5">
                <div className="-mt-11 flex items-end justify-between gap-3 relative">
                  <div className="flex items-end gap-3">
                    <span className="flex h-14 w-14 items-center justify-center border-2 border-white bg-[#0A0A0A] font-mono text-base font-black text-white shadow">
                      {host.avatarInitials}
                    </span>
                    <div className="pb-0.5">
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/@${host.handle}`}
                          className="text-[16px] font-black text-[#0A0A0A] hover:text-[#FF4500]"
                        >
                          {host.name}
                        </Link>
                        {host.isVerified && (
                          <BadgeCheck className="h-4 w-4 text-[#2563EB]" />
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-[#52544F]">
                        /@{host.handle} · {host.instagramHandle}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyLink(host.handle)}
                    className="border border-[#0A0A0A] bg-[#F6F6F2] p-2 text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
                    title="링크인바이오 복사"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="mt-3 text-[13px] font-bold text-[#0A0A0A]">{host.tagline}</p>
                <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[#52544F]">
                  {host.bio}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {host.primarySports.map((sp) => (
                    <span
                      key={sp}
                      className="border border-[#0A0A0A]/25 bg-[#F6F6F2] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A]"
                    >
                      {SPORT_META_CONFIG[sp].tag}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#0A0A0A]/15 pt-4">
                  <div className="flex gap-4 font-mono text-[11px] text-[#52544F]">
                    <span>
                      세션 <strong className="text-[#0A0A0A]">{host.totalSessionsHosted}</strong>
                    </span>
                    <span>
                      출석 <strong className="text-[#0A0A0A]">{host.avgAttendanceRate}%</strong>
                    </span>
                    <span>
                      팔로워 <strong className="text-[#0A0A0A]">{host.followerCount.toLocaleString()}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFollowHost(host.id)}
                      className={`inline-flex items-center gap-1 px-3.5 py-1.5 font-mono text-[11px] font-bold transition ${
                        isFollowing
                          ? "bg-[#FF4500] text-white"
                          : "border border-[#0A0A0A] bg-white text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <BellRing className="h-3.5 w-3.5" /> 알림 ON
                        </>
                      ) : (
                        <>
                          <Bell className="h-3.5 w-3.5" /> 팔로우
                        </>
                      )}
                    </button>
                    <Link
                      href={`/@${host.handle}`}
                      className="inline-flex items-center gap-1 border border-[#0A0A0A] bg-[#F6F6F2] px-3.5 py-1.5 font-mono text-[11px] font-bold text-[#0A0A0A] hover:bg-[#ECECE6]"
                    >
                      홈 <ArrowUpRight className="h-3.5 w-3.5" />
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
