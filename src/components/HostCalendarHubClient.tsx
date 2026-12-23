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
  UserPlus,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { EditorialSessionCard } from "@/components/EditorialSessionCard";
import {
  formatSessionDate,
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

  const { upcomingSessions, pastSessions, hostPhotos, hasMembersOnlySession } =
    useMemo(() => {
      if (!host) {
        return {
          upcomingSessions: [],
          pastSessions: [],
          hostPhotos: [],
          hasMembersOnlySession: false,
        };
      }
      const mySessions = sessions.filter((s) => s.hostId === host.id);
      const upcoming = mySessions
        .filter((s) => s.status === "open" && !isPastSingleSession(s, nowMs))
        .sort((a, b) =>
          getEffectiveSessionStart(a, nowMs).localeCompare(
            getEffectiveSessionStart(b, nowMs)
          )
        );
      const past = mySessions
        .filter((s) => s.status !== "open" || isPastSingleSession(s, nowMs))
        .sort((a, b) => b.startsAt.localeCompare(a.startsAt));

      const mySessionIds = new Set(mySessions.map((s) => s.id));
      const photos = sessionPhotos
        .filter((p) => mySessionIds.has(p.sessionId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 12);

      const hasMembersOnly = mySessions.some((s) => s.visibility === "members_only");

      return {
        upcomingSessions: upcoming,
        pastSessions: past,
        hostPhotos: photos,
        hasMembersOnlySession: hasMembersOnly,
      };
    }, [host, sessions, sessionPhotos, nowMs]);

  if (!hydrated || (loadingLive && !host)) {
    return (
      <div className="mx-auto max-w-[1040px] px-4 py-20 text-center text-sm text-[#8E9298]">
        불러오는 중...
      </div>
    );
  }

  if (!host) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8">
          <h1 className="font-display text-[19px] font-extrabold text-[#0E0F10]">
            /@{decodedHandle} 호스트를 찾을 수 없습니다
          </h1>
          <Link
            href="/explore"
            className="mt-5 inline-flex h-10 items-center rounded-[6px] bg-[#0E0F10] px-4 text-[13px] font-bold text-white"
          >
            둘러보기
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
    <div className="mx-auto max-w-[1040px] px-4 py-8 pb-20 sm:px-6 sm:py-12">
      {/* EDITORIAL HOST HEADER */}
      <header className="border-b border-[#0E0F10] pb-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <span className="flex h-15 w-15 shrink-0 items-center justify-center rounded-[8px] bg-[#0E0F10] font-display text-[19px] font-extrabold text-white">
              {host.avatarInitials}
            </span>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold text-[#5A5D62]">
                <span>/@{host.handle}</span>
                <span>·</span>
                <span>{HOST_TYPE_LABELS[host.hostType] || "호스트"}</span>
              </div>
              <h1 className="font-display text-[26px] font-extrabold tracking-[-0.035em] text-[#0E0F10] sm:text-[32px]">
                {host.name}
              </h1>
              {host.tagline && (
                <p className="text-[14px] font-medium text-[#0E0F10] break-keep">
                  {host.tagline}
                </p>
              )}
              {host.bio && (
                <p className="max-w-xl text-[13px] leading-relaxed text-[#5A5D62] break-keep">
                  {host.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[12px] text-[#5A5D62]">
                {host.homeRegion && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#8E9298]" />
                    {host.homeRegion}
                  </span>
                )}
                <span className="tabular-nums">
                  구독 <strong className="font-bold text-[#0E0F10]">{host.followerCount}</strong>
                </span>
                <span className="tabular-nums">
                  세션{" "}
                  <strong className="font-bold text-[#0E0F10]">
                    {upcomingSessions.length + pastSessions.length}
                  </strong>
                </span>
                {instaClean && (
                  <a
                    href={`https://instagram.com/${encodeURIComponent(instaClean)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#0E0F10] hover:text-[#E8451E]"
                  >
                    @{instaClean}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* P0: Members-only membership apply button */}
            {hasMembersOnlySession && !isOwner && (
              <>
                {myMembership?.status === "active" ? (
                  <span
                    data-testid="host-hub-member-badge"
                    className="inline-flex h-10 items-center gap-1 rounded-[6px] border border-[#0E0F10] bg-[#F5F4F0] px-3.5 text-[12.5px] font-bold text-[#0E0F10]"
                  >
                    <Check className="h-3.5 w-3.5 text-[#E8451E]" />
                    정회원
                  </span>
                ) : myMembership?.status === "pending" ? (
                  <span
                    data-testid="host-hub-member-pending"
                    className="inline-flex h-10 items-center rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 text-[12.5px] font-semibold text-[#5A5D62]"
                  >
                    승인 대기
                  </span>
                ) : (
                  <button
                    type="button"
                    data-testid="host-hub-member-apply-btn"
                    disabled={joiningCrew}
                    onClick={() => void handleCrewApplyClick()}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[6px] border border-[#0E0F10] bg-white px-3.5 text-[12.5px] font-bold text-[#0E0F10] transition-colors hover:bg-[#F5F4F0] disabled:opacity-50"
                  >
                    {joiningCrew ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UserPlus className="h-3.5 w-3.5" />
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
              className={`inline-flex h-10 items-center gap-1.5 rounded-[6px] px-4 text-[13px] font-bold transition-colors ${
                isFollowing
                  ? "border border-[#0E0F10] bg-white text-[#0E0F10] hover:bg-[#F5F4F0]"
                  : "bg-[#0E0F10] text-white hover:bg-[#E8451E]"
              }`}
            >
              {isFollowing ? (
                <>
                  <Check className="h-3.5 w-3.5" />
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white text-[#0E0F10] hover:border-[#0E0F10]"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Optional inline member join answer form when host configured a question */}
        {joinOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleCrewApplyClick();
            }}
            className="mt-4 flex flex-col gap-2 rounded-[6px] border border-[#0E0F10] bg-[#F5F4F0] p-3.5 sm:flex-row"
          >
            <input
              type="text"
              required
              value={joinAnswer}
              onChange={(e) => setJoinAnswer(e.target.value)}
              placeholder={host.memberJoinQuestion || "간단한 소개"}
              className="h-9 flex-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[13px] text-[#0E0F10]"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="submit"
                disabled={joiningCrew}
                className="h-9 rounded-[6px] bg-[#0E0F10] px-4 text-[12.5px] font-bold text-white hover:bg-[#E8451E] disabled:opacity-50"
              >
                신청
              </button>
              <button
                type="button"
                onClick={() => setJoinOpen(false)}
                className="h-9 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12.5px] font-semibold text-[#5A5D62]"
              >
                취소
              </button>
            </div>
          </form>
        )}
      </header>

      {/* UPCOMING SESSIONS */}
      <section className="mt-9 space-y-5">
        <h2 className="font-display text-[19px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
          다가오는 세션{" "}
          <span className="font-grotesk text-[15px] font-semibold tabular-nums text-[#8E9298]">
            {upcomingSessions.length}
          </span>
        </h2>

        {upcomingSessions.length === 0 ? (
          <p className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-5 py-8 text-center text-[13px] text-[#5A5D62]">
            예정된 세션이 없습니다.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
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
      <section className="mt-12 space-y-4 border-t border-[#E6E5E0] pt-9">
        <h2 className="inline-flex items-center gap-1.5 font-display text-[19px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
          <Camera className="h-4 w-4 text-[#5A5D62]" />
          포토 아카이브{" "}
          <span className="font-grotesk text-[15px] font-semibold tabular-nums text-[#8E9298]">
            {hostPhotos.length}
          </span>
        </h2>

        {hostPhotos.length === 0 ? (
          <p className="text-[13px] text-[#8E9298]">아직 사진이 없습니다.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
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
                  className="group block aspect-[4/3] overflow-hidden rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0]"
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

      {/* PAST SESSIONS */}
      {pastSessions.length > 0 && (
        <section className="mt-12 space-y-4 border-t border-[#E6E5E0] pt-9">
          <h2 className="font-display text-[18px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
            지난 세션{" "}
            <span className="font-grotesk text-[14.5px] font-semibold tabular-nums text-[#8E9298]">
              {pastSessions.length}
            </span>
          </h2>

          <div className="divide-y divide-[#E6E5E0] border-y border-[#E6E5E0]">
            {pastSessions.slice(0, 10).map((s) => (
              <Link
                key={s.id}
                href={`/s/${encodeURIComponent(s.slug)}`}
                className="flex flex-col justify-between gap-1 py-3.5 transition-colors hover:bg-[#F5F4F0]/60 sm:flex-row sm:items-center sm:px-2"
              >
                <div className="min-w-0">
                  <p className="truncate font-display text-[15px] font-bold text-[#0E0F10]">
                    {s.title}
                  </p>
                  <p className="text-[12px] text-[#5A5D62]">
                    {s.locationName}
                    {s.region ? ` (${s.region})` : ""}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[12px] tabular-nums text-[#8E9298]">
                  {formatSessionDate(s.startsAt)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 1-LINE VIRAL HOOK */}
      <div className="mt-12 border-t border-[#E6E5E0] pt-5">
        <Link
          href="/new"
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#5A5D62] transition-colors hover:text-[#E8451E]"
        >
          나도 /@handle 캘린더 만들기 →
        </Link>
      </div>
    </div>
  );
}
