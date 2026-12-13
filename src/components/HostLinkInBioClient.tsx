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
import { SessionCard } from "./SessionCard";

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
        <h1 className="text-xl font-bold">/@{handle} 호스트를 찾을 수 없습니다.</h1>
        <Link
          href="/hosts"
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#0C0D0C] px-5 py-2.5 text-sm font-bold text-[#CCFF00]"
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
      {/* Link-in-Bio Hero Card */}
      <section className="overflow-hidden rounded-[28px] border border-black/[0.1] bg-white shadow-sm">
        <div className="relative h-44 sm:h-56 w-full bg-[#0C0D0C]">
          <img
            src={host.coverUrl}
            alt={host.name}
            className="h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C0D0C] via-[#0C0D0C]/35 to-transparent" />

          <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
            <span className="rounded-full bg-black/70 px-3 py-1 font-mono text-[11px] font-bold text-[#CCFF00] backdrop-blur">
              BACK TO RAW · LINK IN BIO
            </span>
            <div className="flex gap-2">
              {isOwner && (
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00] px-3 py-1 text-[11px] font-bold text-[#0C0D0C]"
                >
                  <SlidersHorizontal className="h-3 w-3" /> 스튜디오 관리
                </Link>
              )}
              <button
                type="button"
                onClick={copyBioLink}
                className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 font-mono text-[11px] font-bold text-[#0C0D0C] hover:bg-white"
              >
                <Copy className="h-3 w-3" /> /@{host.handle}
              </button>
            </div>
          </div>
        </div>

        <div className="relative px-5 pb-6 sm:px-7">
          {/* Avatar overlapping cover */}
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-3.5">
              <div className="flex h-20 w-20 items-center justify-center rounded-[22px] border-4 border-white bg-[#0C0D0C] font-mono text-2xl font-bold text-[#CCFF00] shadow-lg">
                {host.avatarInitials}
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0C0D0C]">
                    {host.name}
                  </h1>
                  {host.isVerified && (
                    <BadgeCheck className="h-5 w-5 text-[#2563EB]" />
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[12px] text-[#5C5F5A]">
                  <span>/@{host.handle}</span>
                  <span>·</span>
                  <span>{HOST_TYPE_LABELS[host.hostType]}</span>
                  {host.instagramHandle && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-[#0C0D0C]">
                        <AtSign className="h-3 w-3" /> {host.instagramHandle}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleFollowHost(host.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[13px] font-bold transition ${
                  isFollowing
                    ? "bg-[#0C0D0C] text-[#CCFF00]"
                    : "bg-[#CCFF00] text-[#0C0D0C] ring-1 ring-black/15 hover:bg-[#B8EB00]"
                }`}
              >
                {isFollowing ? (
                  <>
                    <BellRing className="h-4 w-4" /> 오픈 알림 ON
                  </>
                ) : (
                  <>
                    <Bell className="h-4 w-4" /> 다음 세션 알림 받기
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Bio & Sport Tags */}
          <p className="mt-4 text-[14px] font-semibold text-[#0C0D0C]">
            {host.tagline}
          </p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#5C5F5A]">
            {host.bio}
          </p>

          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {host.isFoundingHost && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0C0D0C] px-2.5 py-1 font-mono text-[10px] font-bold text-[#CCFF00]">
                <Sparkles className="h-3 w-3" /> FOUNDING HOST
              </span>
            )}
            {host.primarySports.map((sp) => (
              <span
                key={sp}
                className="rounded-full bg-[#F4F4F0] px-3 py-1 font-mono text-[11px] font-bold text-[#0C0D0C]"
              >
                {SPORT_META_CONFIG[sp].tag} · {SPORT_META_CONFIG[sp].label}
              </span>
            ))}
          </div>

          {/* 3-Metric Trust Strip */}
          <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-black/[0.07] pt-5">
            <div className="rounded-2xl bg-[#F4F4F0] p-3.5 text-center">
              <p className="font-mono text-xl font-bold text-[#0C0D0C]">
                {host.totalSessionsHosted}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#5C5F5A]">
                누적 진행 세션
              </p>
            </div>
            <div className="rounded-2xl bg-[#F4F4F0] p-3.5 text-center">
              <p className="font-mono text-xl font-bold text-[#0C0D0C]">
                {host.avgAttendanceRate}%
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#5C5F5A]">
                평균 현장 출석률
              </p>
            </div>
            <div className="rounded-2xl bg-[#F4F4F0] p-3.5 text-center">
              <p className="font-mono text-xl font-bold text-[#0C0D0C]">
                {host.followerCount.toLocaleString()}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#5C5F5A]">
                오픈 알림 팔로워
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Open Sessions (with ?ref=host automatic attribution!) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#5C5F5A]">
              OPEN SESSIONS · DIRECT LINK ATTRIBUTION
            </p>
            <h2 className="text-lg font-bold text-[#0C0D0C]">
              현재 모집 중인 세션 ({hostSessions.length})
            </h2>
          </div>
          {isOwner && (
            <Link
              href="/studio/new"
              className="rounded-full bg-[#0C0D0C] px-3.5 py-1.5 text-[12px] font-bold text-[#CCFF00]"
            >
              + 새 세션 열기
            </Link>
          )}
        </div>

        {hostSessions.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-black/15 bg-white p-10 text-center">
            <p className="text-sm font-bold text-[#0C0D0C]">
              현재 열려 있는 세션이 없습니다.
            </p>
            <p className="mt-1 text-[12px] text-[#5C5F5A]">
              상단 <strong>다음 세션 알림 받기</strong>를 켜두면 오픈 즉시 알려드립니다!
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {hostSessions.map((session) => {
              const counts = getSessionCounts(session.id);
              return (
                <SessionCard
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

      {/* Verified Community Reviews */}
      <section className="rounded-[24px] border border-black/[0.08] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#5C5F5A]">
              VERIFIED REVIEWS
            </p>
            <h2 className="text-lg font-bold text-[#0C0D0C]">
              참여자 리얼 후기 ({hostReviews.length})
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F0] px-3 py-1 font-mono text-xs font-bold">
            <Star className="h-3.5 w-3.5 fill-[#0C0D0C] text-[#0C0D0C]" />
            5.0
          </span>
        </div>

        <div className="space-y-3">
          {hostReviews.map((rev) => (
            <div key={rev.id} className="rounded-2xl bg-[#F4F4F0] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold text-[#0C0D0C]">
                  {rev.authorName}
                </span>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3 w-3 fill-[#0C0D0C] text-[#0C0D0C]"
                    />
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#3A3D38]">
                {rev.content}
              </p>
            </div>
          ))}
        </div>

        {/* Quick Add Review */}
        <form
          onSubmit={handleSubmitReview}
          className="border-t border-black/[0.07] pt-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <label className="text-[12px] font-bold text-[#0C0D0C]">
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
                        ? "fill-[#0C0D0C] text-[#0C0D0C]"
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
              className="flex-1 rounded-xl border border-black/15 px-3.5 py-2.5 text-[13px] outline-none focus:border-[#0C0D0C]"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-[#0C0D0C] px-4 py-2.5 text-[13px] font-bold text-[#CCFF00]"
            >
              등록
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
