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
        <h1 className="text-xl font-semibold">/@{handle} 호스트를 찾을 수 없습니다.</h1>
        <Link
          href="/hosts"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-5 py-2.5 text-sm font-medium text-white"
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
    <div className="mx-auto max-w-4xl px-4 pt-6 sm:px-6 space-y-8">
      {/* EXACT LUMA CALENDAR / HOST PAGE HEADER */}
      <section className="overflow-hidden rounded-[24px] border border-black/[0.07] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
        <div className="relative aspect-[3/1] min-h-[144px] max-h-[260px] w-full bg-[#F3F4F6]">
          <img
            src={host.coverUrl}
            alt={host.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute right-4 top-4 flex items-center gap-2">
            {isOwner && (
              <Link
                href="/studio"
                className="inline-flex items-center gap-1 rounded-full bg-white/92 px-3 py-1.5 text-[12px] font-medium text-[#131517] shadow-sm backdrop-blur hover:bg-white"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> 캘린더 관리
              </Link>
            )}
            <button
              type="button"
              onClick={copyBioLink}
              className="inline-flex items-center gap-1 rounded-full bg-white/92 px-3 py-1.5 font-mono text-[11px] font-medium text-[#131517] shadow-sm backdrop-blur hover:bg-white"
            >
              <Copy className="h-3 w-3" /> /@{host.handle}
            </button>
          </div>
        </div>

        <div className="relative px-6 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-[#131517] text-[22px] font-semibold text-white shadow-md">
              {host.avatarInitials}
            </div>

            <button
              type="button"
              onClick={() => toggleFollowHost(host.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[13px] font-medium transition ${
                isFollowing
                  ? "bg-black/[0.06] text-[#131517]"
                  : "bg-[#131517] text-white hover:bg-[#2C2F33]"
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
              <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[#131517]">
                {host.name}
              </h1>
              {host.isVerified && <BadgeCheck className="h-5 w-5 text-[#3B82F6]" />}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-[#696D73]">
              <span>{HOST_TYPE_LABELS[host.hostType]}</span>
              <span>·</span>
              <span>누적 세션 {host.totalSessionsHosted}회</span>
              <span>·</span>
              <span>출석률 {host.avgAttendanceRate}%</span>
              <span>·</span>
              <span>구독자 {host.followerCount.toLocaleString()}명</span>
              {cleanIg && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 text-[#131517]">
                    <AtSign className="h-3.5 w-3.5 text-[#959AA1]" />
                    {cleanIg}
                  </span>
                </>
              )}
            </div>

            <p className="mt-3 text-[15px] font-medium text-[#131517]">
              {host.tagline}
            </p>
            <p className="mt-1 text-[14px] leading-relaxed text-[#696D73]">
              {host.bio}
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {host.primarySports.map((sp) => (
                <span
                  key={sp}
                  className="rounded-full bg-black/[0.05] px-3 py-1 text-[12px] font-medium text-[#474B52]"
                >
                  {SPORT_META_CONFIG[sp].label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Open Sessions Timeline (?ref=host direct attribution) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#131517]">
            예정된 세션 ({hostSessions.length})
          </h2>
          {isOwner && (
            <Link
              href="/studio/new"
              className="rounded-full bg-[#131517] px-4 py-1.5 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
            >
              + 새 세션 만들기
            </Link>
          )}
        </div>

        {hostSessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center">
            <p className="text-[14px] font-semibold text-[#131517]">
              현재 예정된 세션이 없습니다.
            </p>
            <p className="mt-1 text-[13px] text-[#696D73]">
              상단 <strong>구독하기</strong>를 눌러두면 새 세션 오픈 시 바로 알려드립니다.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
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
      <section className="rounded-[22px] border border-black/[0.06] bg-white p-6 space-y-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-semibold text-[#131517]">
            참여자 후기 ({hostReviews.length})
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-[12px] font-semibold text-amber-700">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            {avgRating ?? "신규"}
          </span>
        </div>

        <div className="space-y-3">
          {hostReviews.map((rev) => (
            <div key={rev.id} className="rounded-2xl bg-[#F7F8F9] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#131517]">
                  {rev.authorName}
                </span>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3 w-3 fill-amber-400 text-amber-400"
                    />
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#474B52]">
                {rev.content}
              </p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmitReview}
          className="border-t border-black/[0.06] pt-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <label className="text-[12px] font-medium text-[#696D73]">
              후기 남기기 ({currentUser.displayName})
            </label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  className="p-0.5"
                >
                  <Star
                    className={`h-4 w-4 ${
                      n <= reviewRating
                        ? "fill-amber-400 text-amber-400"
                        : "text-black/15"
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
              className="flex-1 rounded-xl border border-black/[0.09] bg-[#FAFAFA] px-3.5 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-[#131517] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#2C2F33]"
            >
              등록
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
