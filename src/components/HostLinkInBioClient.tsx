"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bell,
  BellRing,
  Copy,
  AtSign,
  Star,
  ArrowLeft,
  SlidersHorizontal,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { HOST_TYPE_LABELS, SPORT_META_CONFIG } from "@/lib/types";
import { TimelineSessionRow } from "./TimelineSessionRow";

export function HostLinkInBioClient({ handle }: { handle: string }) {
  const {
    currentUser,
    sessions,
    reviews,
    followedHostIds,
    getHostByHandle,
    getSessionCounts,
    toggleFollowHost,
    addReview,
    showToast,
  } = useApp();

  const host = getHostByHandle(handle);
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);

  if (!host) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-xl font-bold text-[#0E0F10]">
          /@{handle} 호스트를 찾을 수 없습니다.
        </h1>
        <Link
          href="/hosts"
          className="mt-4 inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E8451E]"
        >
          <ArrowLeft className="h-4 w-4" /> 호스트 목록으로 이동
        </Link>
      </div>
    );
  }

  const hostSessions = sessions
    .filter((s) => s.hostId === host.id && s.status === "open")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const hostReviews = reviews.filter((r) => r.hostId === host.id);
  const avgRating =
    hostReviews.length > 0
      ? (
          hostReviews.reduce((acc, r) => acc + r.rating, 0) / hostReviews.length
        ).toFixed(1)
      : null;
  const cleanIg = host.instagramHandle.replace(/^@+/, "");
  const isFollowing = followedHostIds.includes(host.id);
  const isOwner = host.ownerId === currentUser.id;

  const copyBioLink = () => {
    const url = `${window.location.origin}/@${host.handle}`;
    navigator.clipboard?.writeText(url);
    showToast(`인스타 프로필용 캘린더 링크 복사 완료: /@${host.handle}`, "dark");
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    const targetSessionId =
      hostSessions[0]?.id ?? sessions.find((s) => s.hostId === host.id)?.id;
    if (!targetSessionId) {
      showToast("후기를 남길 오픈·종료 세션이 아직 없습니다.", "dark");
      return;
    }
    void addReview(targetSessionId, host.id, reviewRating, reviewText);
    setReviewText("");
  };

  return (
    <div className="mx-auto max-w-[960px] px-4 pt-6 pb-24 sm:px-6 md:pb-12 space-y-10">
      {/* SWISS TRACK EDITORIAL HOST PROFILE HEADER */}
      <section className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white">
        <div className="relative aspect-[3/1] min-h-[144px] max-h-[260px] w-full bg-[#EEEDE8]">
          <img
            src={host.coverUrl}
            alt={host.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute right-3.5 top-3.5 flex items-center gap-2">
            {isOwner && (
              <Link
                href="/studio"
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] backdrop-blur-sm transition-colors hover:border-[#0E0F10] hover:bg-white"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> 캘린더 관리
              </Link>
            )}
            <button
              type="button"
              onClick={copyBioLink}
              className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white/95 px-3 py-1.5 font-mono text-[11.5px] font-semibold text-[#0E0F10] backdrop-blur-sm transition-colors hover:border-[#0E0F10] hover:bg-white"
            >
              <Copy className="h-3 w-3" /> /@{host.handle}
            </button>
          </div>
        </div>

        <div className="relative px-5 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-[6px] border-4 border-white bg-[#0E0F10] font-display text-[22px] font-extrabold text-white">
              {host.avatarInitials}
            </div>

            <button
              type="button"
              onClick={() => toggleFollowHost(host.id)}
              className={`inline-flex items-center gap-1.5 rounded-[6px] px-5 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                isFollowing
                  ? "border border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10] hover:border-[#0E0F10]"
                  : "bg-[#0E0F10] text-white hover:bg-[#E8451E]"
              }`}
            >
              {isFollowing ? (
                <>
                  <BellRing className="h-4 w-4" /> 오픈 알림 구독 중
                </>
              ) : (
                <>
                  <Bell className="h-4 w-4" /> 구독하기
                </>
              )}
            </button>
          </div>

          <div className="mt-4">
            <div className="flex items-center gap-1.5">
              <h1 className="font-display text-[26px] sm:text-[30px] font-extrabold tracking-[-0.03em] text-[#0E0F10]">
                {host.name}
              </h1>
              {host.isVerified && <BadgeCheck className="h-5 w-5 text-[#0E0F10]" />}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-grotesk text-[12.5px] tabular-nums text-[#5A5D62]">
              <span className="font-semibold text-[#0E0F10]">
                {HOST_TYPE_LABELS[host.hostType]}
              </span>
              <span className="text-[#DCDAD3]" aria-hidden="true">·</span>
              <span>누적 세션 {host.totalSessionsHosted}회</span>
              <span className="text-[#DCDAD3]" aria-hidden="true">·</span>
              <span>출석률 {host.avgAttendanceRate}%</span>
              <span className="text-[#DCDAD3]" aria-hidden="true">·</span>
              <span>구독자 {host.followerCount.toLocaleString("ko-KR")}명</span>
              {cleanIg && (
                <>
                  <span className="text-[#DCDAD3]" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 text-[#0E0F10]">
                    <AtSign className="h-3.5 w-3.5 text-[#8E9298]" />
                    {cleanIg}
                  </span>
                </>
              )}
            </div>

            <p className="mt-3.5 text-[15px] font-semibold text-[#0E0F10] break-keep">
              {host.tagline}
            </p>
            <p className="mt-1 text-[14px] leading-relaxed text-[#5A5D62] break-keep">
              {host.bio}
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {host.primarySports.map((sp) => (
                <span
                  key={sp}
                  className="rounded-[4px] border border-[#E6E5E0] bg-[#F5F4F0] px-2.5 py-0.5 text-[11.5px] font-medium text-[#5A5D62]"
                >
                  {SPORT_META_CONFIG[sp].label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Open Sessions Timeline (?ref=host direct attribution) */}
      <section className="space-y-2">
        <div className="flex items-center justify-between border-b border-[#0E0F10] pb-3">
          <h2 className="font-display text-[20px] font-extrabold tracking-[-0.025em] tabular-nums text-[#0E0F10]">
            예정된 세션 ({hostSessions.length})
          </h2>
          {isOwner && (
            <Link
              href="/studio/new"
              className="rounded-[6px] bg-[#0E0F10] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
            >
              + 새 세션 만들기
            </Link>
          )}
        </div>

        {hostSessions.length === 0 ? (
          <div className="mt-4 rounded-[8px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/50 p-10 text-center">
            <p className="text-[14px] font-bold text-[#0E0F10]">
              현재 예정된 세션이 없습니다.
            </p>
            <p className="mt-1 text-[13px] text-[#5A5D62]">
              상단 <strong className="text-[#0E0F10]">구독하기</strong>를 눌러두면 새 세션 오픈 시 바로 알려드립니다.
            </p>
          </div>
        ) : (
          <div>
            {hostSessions.map((session) => {
              const counts = getSessionCounts(session.id);
              return (
                <TimelineSessionRow
                  key={session.id}
                  session={session}
                  host={host}
                  confirmedCount={counts.confirmed}
                  pendingCount={counts.pending}
                  spotsLeft={counts.spotsLeft}
                  hrefSuffix="?ref=host"
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Verified Reviews */}
      <section className="rounded-[8px] border border-[#E6E5E0] bg-white p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E6E5E0] pb-3.5">
          <h2 className="font-display text-[18px] font-extrabold tracking-[-0.02em] tabular-nums text-[#0E0F10]">
            참여자 후기 ({hostReviews.length})
          </h2>
          <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2.5 py-1 font-grotesk text-[12px] font-bold tabular-nums text-[#0E0F10]">
            <Star className="h-3.5 w-3.5 fill-[#E8451E] text-[#E8451E]" />
            {avgRating ?? "신규"}
          </span>
        </div>

        <div className="space-y-3">
          {hostReviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0]/60 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold text-[#0E0F10]">
                  {rev.authorName}
                </span>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3 w-3 fill-[#E8451E] text-[#E8451E]"
                    />
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#5A5D62] break-keep">
                {rev.content}
              </p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmitReview}
          className="border-t border-[#E6E5E0] pt-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <label className="text-[12px] font-semibold text-[#5A5D62]">
              후기 남기기 ({currentUser.displayName})
            </label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  aria-label={`별점 ${n}점`}
                  className="p-0.5"
                >
                  <Star
                    className={`h-4 w-4 ${
                      n <= reviewRating
                        ? "fill-[#E8451E] text-[#E8451E]"
                        : "text-[#DCDAD3]"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="세션 분위기와 배운 점을 짧게 남겨주세요..."
              className="flex-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
            />
            <button
              type="submit"
              className="shrink-0 rounded-[6px] bg-[#0E0F10] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#E8451E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
            >
              등록
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
