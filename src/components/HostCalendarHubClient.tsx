"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquareQuote,
  Star,
  UserPlus,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { EditorialSessionCard } from "@/components/EditorialSessionCard";
import {
  getEffectiveSessionStart,
  isPastSingleSession,
  safeDecodeSlug,
} from "@/lib/format";
import { HOST_TYPE_LABELS } from "@/lib/types";

interface HostCalendarHubClientProps {
  handle: string;
}

export function HostCalendarHubClient({ handle }: HostCalendarHubClientProps) {
  const decodedHandle = safeDecodeSlug(handle);
  const {
    hydrated,
    loadingLive,
    isAuthenticated,
    currentUser,
    sessions,
    reviews,
    sessionPhotos,
    followedHostIds,
    crewMembers,
    getHostByHandle,
    getSessionCounts,
    toggleFollowHost,
    applyToCrew,
    openAuthModal,
    showToast,
  } = useApp();

  const host = getHostByHandle(decodedHandle);
  const [nowMs] = useState(() => Date.now());
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinAnswer, setJoinAnswer] = useState("");
  const [joiningCrew, setJoiningCrew] = useState(false);

  const {
    upcomingSessions,
    totalSessionCount,
    hostPhotos,
    hostReviews,
    hasMembersOnlySession,
  } = useMemo(() => {
    if (!host) {
      return {
        upcomingSessions: [],
        totalSessionCount: 0,
        hostPhotos: [],
        hostReviews: [],
        hasMembersOnlySession: false,
      };
    }
    const mySessions = sessions.filter((s) => s.hostId === host.id);
    const publicSessions = mySessions.filter(
      (s) =>
        String(s.visibility) !== "link_only" &&
        String(s.visibility) !== "unlisted" &&
        s.isPublicExplore !== false
    );
    const upcoming = publicSessions
      .filter((s) => s.status === "open" && !isPastSingleSession(s, nowMs))
      .sort((a, b) =>
        getEffectiveSessionStart(a, nowMs).localeCompare(
          getEffectiveSessionStart(b, nowMs)
        )
      );

    const mySessionIds = new Set(mySessions.map((s) => s.id));
    const photos = sessionPhotos
      .filter((p) => mySessionIds.has(p.sessionId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 12);

    const recentReviews = reviews
      .filter((r) => r.hostId === host.id || mySessionIds.has(r.sessionId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6);

    const hasMembersOnly = mySessions.some((s) => s.visibility === "members_only");

    return {
      upcomingSessions: upcoming,
      totalSessionCount: publicSessions.length,
      hostPhotos: photos,
      hostReviews: recentReviews,
      hasMembersOnlySession: hasMembersOnly,
    };
  }, [host, sessions, reviews, sessionPhotos, nowMs]);

  if (!hydrated || (loadingLive && !host)) {
    return (
      <div className="mx-auto max-w-[1040px] px-4 py-20 text-center text-sm text-[#8E949B]">
        불러오는 중...
      </div>
    );
  }

  if (!host) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="soft-card rounded-[20px] p-8">
          <h1 className="font-display text-[19px] font-bold text-[#141618]">
            /@{decodedHandle} 호스트를 찾을 수 없습니다
          </h1>
          <Link
            href="/explore"
            className="mt-5 inline-flex h-10 items-center rounded-full bg-[#141618] px-5 text-[13px] font-semibold text-white"
          >
            캘린더
          </Link>
        </div>
      </div>
    );
  }

  const isFollowing = followedHostIds.includes(host.id);
  const isOwner = isAuthenticated && host.ownerId === currentUser.id;
  const myMembership = isAuthenticated
    ? crewMembers.find((m) => m.hostId === host.id && m.userId === currentUser.id)
    : undefined;
  const instaClean = host.instagramHandle.replace(/^@+/, "").trim();

  // Deduplicate generic default tagline/bio into 1 clean line
  const GENERIC_DEFAULTS = new Set([
    "Back to Raw 웰니스 호스트",
    "Back to Raw 웰니스 멤버",
    "Back to Raw 액티브 멤버",
  ]);
  const rawTagline = host.tagline.trim();
  const rawBio = host.bio.trim();
  const isGenericTagline = GENERIC_DEFAULTS.has(rawTagline);
  const isGenericBio = GENERIC_DEFAULTS.has(rawBio);
  const primaryIntro =
    !isGenericTagline && rawTagline
      ? rawTagline
      : !isGenericBio && rawBio
        ? rawBio
        : rawTagline || rawBio || "함께 움직이고 회복하는 웰니스 호스트";
  const secondaryIntro =
    !isGenericTagline &&
    !isGenericBio &&
    rawBio &&
    rawBio !== primaryIntro
      ? rawBio
      : "";

  const handleCopyHubLink = () => {
    const url = `${window.location.origin}/@${host.handle}`;
    navigator.clipboard?.writeText(url);
    showToast("링크 복사 완료", "volt");
  };

  const handleCrewApplyClick = async () => {
    if (!isAuthenticated) {
      openAuthModal("정회원 신청을 위해 로그인해 주세요.", `/@${host.handle}`);
      return;
    }
    if (host.memberJoinQuestion && !joinOpen) {
      setJoinOpen(true);
      return;
    }
    setJoiningCrew(true);
    try {
      const res = await applyToCrew(
        host.id,
        joinAnswer.trim(),
        currentUser.emergencyContact
      );
      if (res.ok) {
        setJoinOpen(false);
        setJoinAnswer("");
      }
    } finally {
      setJoiningCrew(false);
    }
  };

  return (
    <div className="bg-[#FCFCFB] pb-20">
      {/* DAWN MIST CREATOR HEADER */}
      <header
        data-testid="dawn-host-hub-header"
        className="dawn-mist-bg border-b border-[#141618]/[0.07]"
      >
        <div className="mx-auto max-w-[1040px] px-4 py-9 sm:px-6 sm:py-12">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
            <div className="flex items-start gap-4">
              {host.avatarUrl ? (
                <img
                  src={host.avatarUrl}
                  alt={host.name}
                  data-testid="host-hub-avatar-img"
                  className="h-16 w-16 shrink-0 rounded-[18px] border border-[#121F18]/[0.10] object-cover shadow-[0_10px_24px_-12px_rgba(18,31,24,0.22)]"
                />
              ) : (
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] bg-[#1B4332] font-jakarta text-[20px] font-extrabold text-[#FAFBF9] shadow-[0_10px_24px_-10px_rgba(27,67,50,0.35)]">
                  {host.avatarInitials}
                </span>
              )}
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11.5px] font-semibold text-[#53635A]">
                  <span className="text-[#1B4332]">/@{host.handle}</span>
                  <span>·</span>
                  <span>{HOST_TYPE_LABELS[host.hostType] || "호스트"}</span>
                </div>
                <h1 className="font-display text-[26px] font-bold tracking-[-0.035em] text-[#121F18] sm:text-[34px]">
                  {host.name}
                </h1>
                {primaryIntro && (
                  <p className="max-w-xl text-[14px] font-medium leading-relaxed text-[#24332B] break-keep">
                    {primaryIntro}
                  </p>
                )}
                {secondaryIntro && (
                  <p className="max-w-xl text-[13px] leading-relaxed text-[#53635A] break-keep">
                    {secondaryIntro}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1.5 text-[12px] text-[#53635A]">
                  {host.homeRegion && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#1B4332]" />
                      {host.homeRegion}
                    </span>
                  )}
                  <span className="tabular-nums">
                    구독 <strong className="font-bold text-[#121F18]">{host.followerCount}</strong>
                  </span>
                  <span className="tabular-nums">
                    세션{" "}
                    <strong className="font-bold text-[#121F18]">
                      {totalSessionCount}
                    </strong>
                  </span>
                  {instaClean && (
                    <a
                      href={`https://instagram.com/${encodeURIComponent(instaClean)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="host-hub-insta-btn"
                      className="inline-flex h-7 items-center gap-1 rounded-full border border-[#1B4332]/25 bg-white px-3 text-[12px] font-bold text-[#1B4332] transition-colors hover:border-[#1B4332] hover:bg-[#EEF4F0]"
                    >
                      <span>@{instaClean}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Permanent Crew Membership Apply Button (for members_only sessions or recruiting hosts) */}
              {(hasMembersOnlySession || host.isRecruitingMembers) && !isOwner && (
                <>
                  {myMembership?.status === "active" ? (
                    <span
                      data-testid="host-hub-member-badge"
                      className="inline-flex h-10 items-center gap-1 rounded-full border border-[#3B7A5E]/30 bg-white px-4 text-[12.5px] font-bold text-[#3B7A5E]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      정회원
                    </span>
                  ) : myMembership?.status === "pending" ? (
                    <span
                      data-testid="host-hub-member-pending"
                      className="inline-flex h-10 items-center rounded-full border border-[#141618]/[0.1] bg-white/80 px-4 text-[12.5px] font-semibold text-[#5E646B]"
                    >
                      승인 대기
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid="host-hub-member-apply-btn"
                      disabled={joiningCrew}
                      onClick={() => void handleCrewApplyClick()}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#141618]/[0.14] bg-white/85 px-4 text-[12.5px] font-semibold text-[#141618] backdrop-blur-md transition-colors hover:border-[#141618] hover:bg-white disabled:opacity-50"
                    >
                      {joiningCrew ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <UserPlus className="h-3.5 w-3.5 text-[#3B7A5E]" />
                      )}
                      정회원 신청
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                data-testid="host-hub-subscribe-btn"
                onClick={() => void toggleFollowHost(host.id)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13px] font-semibold transition-colors ${
                  isFollowing
                    ? "border border-[#141618]/[0.14] bg-white text-[#141618] hover:border-[#141618]"
                    : "bg-[#141618] text-white hover:bg-[#3B7A5E]"
                }`}
              >
                {isFollowing ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#3B7A5E]" />
                    구독 중
                  </>
                ) : (
                  <>
                    <Bell className="h-3.5 w-3.5" />
                    구독하기
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyHubLink}
                aria-label="링크 복사"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#141618]/[0.12] bg-white/85 text-[#141618] transition-colors hover:border-[#141618] hover:bg-white"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Optional inline member join answer form */}
          {joinOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleCrewApplyClick();
              }}
              className="soft-card mt-5 flex flex-col gap-2 rounded-[14px] p-3.5 sm:flex-row"
            >
              <input
                type="text"
                required
                value={joinAnswer}
                onChange={(e) => setJoinAnswer(e.target.value)}
                placeholder={host.memberJoinQuestion || "간단한 소개"}
                className="h-9 flex-1 rounded-[10px] border border-[#141618]/[0.12] bg-[#FCFCFB] px-3 text-[13px] text-[#141618] placeholder:text-[#8E949B] focus:border-[#141618] focus:bg-white focus:outline-none"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  disabled={joiningCrew}
                  className="h-9 rounded-full bg-[#141618] px-4 text-[12.5px] font-semibold text-white hover:bg-[#3B7A5E] disabled:opacity-50"
                >
                  신청
                </button>
                <button
                  type="button"
                  onClick={() => setJoinOpen(false)}
                  className="h-9 rounded-full border border-[#141618]/[0.12] bg-white px-3 text-[12.5px] font-semibold text-[#5E646B]"
                >
                  취소
                </button>
              </div>
            </form>
          )}
        </div>
      </header>

      {/* PORCELAIN BODY */}
      <div className="mx-auto max-w-[1040px] px-4 pt-10 sm:px-6 sm:pt-12">
        {/* UPCOMING SESSIONS */}
        <section className="space-y-5">
          <h2 className="font-display text-[20px] font-bold tracking-[-0.025em] text-[#141618]">
            다가오는 세션{" "}
            <span className="font-grotesk text-[15px] font-semibold tabular-nums text-[#8E949B]">
              {upcomingSessions.length}
            </span>
          </h2>

          {upcomingSessions.length === 0 ? (
            <p className="soft-card rounded-[16px] px-5 py-8 text-center text-[13px] text-[#5E646B]">
              예정된 세션이 없습니다.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingSessions.map((session) => {
                const counts = getSessionCounts(session.id);
                return (
                  <EditorialSessionCard
                    key={session.id}
                    session={session}
                    host={host}
                    confirmedCount={counts.confirmed}
                    spotsLeft={counts.spotsLeft}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* PHOTO ARCHIVE */}
        <section className="mt-12 space-y-4 border-t border-[#141618]/[0.07] pt-9">
          <h2 className="inline-flex items-center gap-1.5 font-display text-[19px] font-bold tracking-[-0.025em] text-[#141618]">
            <Camera className="h-4 w-4 text-[#5E646B]" />
            포토 아카이브{" "}
            <span className="font-grotesk text-[15px] font-semibold tabular-nums text-[#8E949B]">
              {hostPhotos.length}
            </span>
          </h2>

          {hostPhotos.length === 0 ? (
            <p className="text-[13px] text-[#8E949B]">아직 사진이 없습니다.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {hostPhotos.map((photo) => {
                const parentSession = sessions.find((s) => s.id === photo.sessionId);
                return (
                  <Link
                    key={photo.id}
                    href={
                      parentSession
                        ? `/s/${encodeURIComponent(parentSession.slug)}#photos`
                        : "#"
                    }
                    className="group block aspect-[4/3] overflow-hidden rounded-[14px] border border-[#141618]/[0.07] bg-[#F4F5F4]"
                  >
                    <img
                      src={photo.publicUrl}
                      alt={photo.caption || host.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* PARTICIPANT REVIEWS ARCHIVE (Max 6, rendered only when reviews exist) */}
        {hostReviews.length > 0 && (
          <section
            data-testid="host-hub-reviews-section"
            className="mt-12 space-y-4 border-t border-[#121F18]/[0.07] pt-9"
          >
            <h2 className="inline-flex items-center gap-1.5 font-display text-[19px] font-bold tracking-[-0.025em] text-[#121F18]">
              <MessageSquareQuote className="h-4 w-4 text-[#1B4332]" />
              참여자 한줄평{" "}
              <span className="font-grotesk text-[15px] font-semibold tabular-nums text-[#7C8C83]">
                {hostReviews.length}
              </span>
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {hostReviews.map((review) => {
                const sess = sessions.find((s) => s.id === review.sessionId);
                return (
                  <article
                    key={review.id}
                    className="flex flex-col justify-between gap-3 rounded-[16px] border border-[#121F18]/[0.08] bg-white p-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-0.5 text-[#1B4332]">
                          {Array.from({ length: Math.max(1, Math.min(5, review.rating)) }).map(
                            (_, idx) => (
                              <Star
                                key={idx}
                                className="h-3.5 w-3.5 fill-[#1B4332] text-[#1B4332]"
                              />
                            )
                          )}
                        </span>
                        <span className="text-[11px] font-medium text-[#7C8C83]">
                          {review.authorName}
                        </span>
                      </div>
                      <p className="text-[13px] leading-relaxed text-[#24332B] break-keep">
                        {review.content}
                      </p>
                    </div>
                    {sess && (
                      <Link
                        href={`/s/${encodeURIComponent(sess.slug)}`}
                        className="truncate border-t border-[#121F18]/[0.06] pt-2 text-[11.5px] font-semibold text-[#53635A] transition-colors hover:text-[#1B4332]"
                      >
                        {sess.title}
                      </Link>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* 1-LINE VIRAL HOOK */}
        <div className="mt-12 border-t border-[#141618]/[0.07] pt-5">
          <Link
            href="/new"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5E646B] transition-colors hover:text-[#3B7A5E]"
          >
            나도 /@handle 캘린더 만들기 →
          </Link>
        </div>
      </div>
    </div>
  );
}
