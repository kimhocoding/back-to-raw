"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bell,
  BellRing,
  Copy,
  AtSign,
  Sparkles,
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
        <h1 className="text-xl font-black">/@{handle} 호스트를 찾을 수 없습니다.</h1>
        <Link
          href="/hosts"
          className="mt-4 inline-flex items-center gap-1.5 bg-[#0A0A0A] px-5 py-2.5 font-mono text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> 호스트 디렉토리로 이동
        </Link>
      </div>
    );
  }

  const hostSessions = sessions
    .filter((s) => s.hostId === host.id && s.status === "open")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const hostReviews = reviews.filter((r) => r.hostId === host.id);
  const isFollowing = followedHostIds.includes(host.id);
  const isOwner = host.ownerId === currentUser.id;

  const copyBioLink = () => {
    const url = `${window.location.origin}/@${host.handle}`;
    navigator.clipboard?.writeText(url);
    showToast(`인스타 프로필용 링크 복사 완료: /@${host.handle}`, "volt");
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    const targetSessionId = hostSessions[0]?.id ?? "general";
    addReview(targetSessionId, host.id, reviewRating, reviewText);
    setReviewText("");
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pt-5 sm:px-6 space-y-6">
      {/* Iconic Bento 1px Architectural Link-in-Bio Card */}
      <section className="overflow-hidden border border-[#0A0A0A] bg-white shadow-[6px_6px_0px_#0A0A0A]">
        {/* Top Utility Strip */}
        <div className="flex items-center justify-between border-b border-[#0A0A0A] bg-[#F6F6F2] px-4 py-2">
          <span className="font-mono text-[10px] font-bold text-[#0A0A0A]">
            LINK IN BIO // BACK TO RAW
          </span>
          <div className="flex items-center gap-2">
            {isOwner && (
              <Link
                href="/studio"
                className="inline-flex items-center gap-1 bg-[#FF4500] px-2.5 py-1 font-mono text-[10px] font-bold text-white"
              >
                <SlidersHorizontal className="h-3 w-3" /> 스튜디오 관리
              </Link>
            )}
            <button
              type="button"
              onClick={copyBioLink}
              className="inline-flex items-center gap-1 border border-[#0A0A0A] bg-white px-2.5 py-1 font-mono text-[10px] font-bold text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
            >
              <Copy className="h-3 w-3" /> /@{host.handle}
            </button>
          </div>
        </div>

        {/* Cover Strip */}
        <div className="relative h-40 sm:h-48 w-full border-b border-[#0A0A0A] bg-[#0A0A0A]">
          <img
            src={host.coverUrl}
            alt={host.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
        </div>

        {/* Architectural Bento Header Row */}
        <div className="grid border-b border-[#0A0A0A] sm:grid-cols-12">
          <div className="flex items-center justify-center border-b border-[#0A0A0A] bg-[#0A0A0A] p-5 sm:col-span-3 sm:border-b-0 sm:border-r">
            <span className="font-mono text-3xl font-black tracking-tight text-white">
              {host.avatarInitials}
            </span>
          </div>
          <div className="p-5 sm:col-span-9">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <h1 className="text-2xl font-black tracking-tight text-[#0A0A0A]">
                    {host.name}
                  </h1>
                  {host.isVerified && <BadgeCheck className="h-5 w-5 text-[#2563EB]" />}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold text-[#52544F]">
                  <span>/@{host.handle}</span>
                  <span>//</span>
                  <span>{HOST_TYPE_LABELS[host.hostType]}</span>
                  {host.instagramHandle && (
                    <>
                      <span>//</span>
                      <span className="inline-flex items-center gap-0.5 text-[#0A0A0A]">
                        <AtSign className="h-3 w-3 text-[#FF4500]" />
                        {host.instagramHandle}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {host.isFoundingHost && (
                  <span className="inline-flex items-center gap-1 bg-[#0A0A0A] px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                    <Sparkles className="h-3 w-3 text-[#FF4500]" /> FOUNDING
                  </span>
                )}
                {host.primarySports.map((sp) => (
                  <span
                    key={sp}
                    className="border border-[#0A0A0A] bg-[#F6F6F2] px-2.5 py-1 font-mono text-[10px] font-bold text-[#0A0A0A]"
                  >
                    {SPORT_META_CONFIG[sp].tag}
                  </span>
                ))}
              </div>
            </div>

            <p className="mt-3 text-[14px] font-bold text-[#0A0A0A]">{host.tagline}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[#52544F]">{host.bio}</p>
          </div>
        </div>

        {/* 3-Column Bento Metrics Strip */}
        <div className="grid grid-cols-3 border-b border-[#0A0A0A] bg-[#F6F6F2] text-center font-mono">
          <div className="border-r border-[#0A0A0A] py-3.5">
            <p className="text-xl font-black text-[#0A0A0A]">{host.totalSessionsHosted}</p>
            <p className="text-[10px] font-bold text-[#52544F]">SESSIONS</p>
          </div>
          <div className="border-r border-[#0A0A0A] py-3.5">
            <p className="text-xl font-black text-[#0A0A0A]">{host.avgAttendanceRate}%</p>
            <p className="text-[10px] font-bold text-[#52544F]">ATTENDANCE</p>
          </div>
          <div className="py-3.5">
            <p className="text-xl font-black text-[#0A0A0A]">
              {host.followerCount.toLocaleString()}
            </p>
            <p className="text-[10px] font-bold text-[#52544F]">FOLLOWERS</p>
          </div>
        </div>

        {/* Full-Width Alert CTA Bar */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => toggleFollowHost(host.id)}
            className={`flex w-full items-center justify-center gap-2 py-3 font-mono text-[13px] font-bold transition ${
              isFollowing
                ? "bg-[#FF4500] text-white"
                : "bg-[#0A0A0A] text-white hover:bg-[#FF4500]"
            }`}
          >
            {isFollowing ? (
              <>
                <BellRing className="h-4 w-4" /> 오픈 알림 ON (새 세션 열리면 즉시 알림)
              </>
            ) : (
              <>
                <span className="h-2 w-2 rounded-full bg-[#FF4500]" />
                <Bell className="h-4 w-4" /> 다음 세션 오픈 알림 받기 (팔로우)
              </>
            )}
          </button>
        </div>
      </section>

      {/* Open Sessions Timeline (?ref=host direct attribution) */}
      <section className="space-y-3.5">
        <div className="flex items-end justify-between border-b border-[#0A0A0A] pb-2.5">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
              OPEN TIMELINE // DIRECT LINK ATTRIBUTION
            </p>
            <h2 className="text-lg font-black text-[#0A0A0A]">
              현재 모집 중인 세션 ({hostSessions.length})
            </h2>
          </div>
          {isOwner && (
            <Link
              href="/studio/new"
              className="bg-[#0A0A0A] px-3.5 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-[#FF4500]"
            >
              + 새 세션 열기
            </Link>
          )}
        </div>

        {hostSessions.length === 0 ? (
          <div className="border border-dashed border-[#0A0A0A] bg-white p-10 text-center">
            <p className="text-sm font-black">현재 열려 있는 세션이 없습니다.</p>
            <p className="mt-1 text-[12px] text-[#52544F]">
              상단 <strong>다음 세션 오픈 알림 받기</strong>를 켜두면 오픈 즉시 알려드립니다!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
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
      <section className="border border-[#0A0A0A] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#0A0A0A]/15 pb-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
              VERIFIED REVIEWS
            </p>
            <h2 className="text-lg font-black text-[#0A0A0A]">
              참여자 리얼 후기 ({hostReviews.length})
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 border border-[#0A0A0A] bg-[#F6F6F2] px-3 py-1 font-mono text-xs font-black">
            <Star className="h-3.5 w-3.5 fill-[#FF4500] text-[#FF4500]" />
            5.0
          </span>
        </div>

        <div className="space-y-3">
          {hostReviews.map((rev) => (
            <div key={rev.id} className="border border-[#0A0A0A]/20 bg-[#F6F6F2] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-black text-[#0A0A0A]">
                  {rev.authorName}
                </span>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3 w-3 fill-[#0A0A0A] text-[#0A0A0A]"
                    />
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#52544F]">
                {rev.content}
              </p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmitReview}
          className="border-t border-[#0A0A0A]/15 pt-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <label className="text-[12px] font-black text-[#0A0A0A]">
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
                        ? "fill-[#FF4500] text-[#FF4500]"
                        : "text-black/20"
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
              className="flex-1 border border-[#0A0A0A] bg-[#F6F6F2] px-3.5 py-2.5 text-[13px] outline-none focus:bg-white"
            />
            <button
              type="submit"
              className="shrink-0 bg-[#0A0A0A] px-5 py-2.5 font-mono text-[12px] font-bold text-white hover:bg-[#FF4500]"
            >
              등록
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
