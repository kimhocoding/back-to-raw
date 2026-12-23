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
        <div className="rounded-[12px] border border-[#E6E3DC] bg-white p-8">
          <h1 className="font-display text-[19px] font-extrabold text-[#0E0F10]">
            /@{decodedHandle} 호스트를 찾을 수 없습니다
          </h1>
          <Link
            href="/explore"
            className="mt-5 inline-flex h-10 items-center rounded-[8px] bg-[#0B0C0B] px-4 text-[13px] font-bold text-white"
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
    <div className="bg-[#FAF9F7] pb-20">
      {/* FULL-WIDTH OBSIDIAN CREATOR HUB BANNER */}
      <header
        data-testid="obsidian-host-hub-banner"
        className="border-b border-white/10 bg-[#0B0C0B] text-white"
      >
        <div className="mx-auto max-w-[1040px] px-4 py-9 sm:px-6 sm:py-12">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
            <div className="flex items-start gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[10px] border border-white/15 bg-[#161716] font-display text-[20px] font-extrabold text-white">
                {host.avatarInitials}
              </span>
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11.5px] font-semibold text-white/60">
                  <span>/@{host.handle}</span>
                  <span>·</span>
                  <span>{HOST_TYPE_LABELS[host.hostType] || "호스트"}</span>
                </div>
                <h1 className="font-display text-[26px] font-extrabold tracking-[-0.035em] text-white sm:text-[34px]">
                  {host.name}
                </h1>
                {host.tagline && (
                  <p className="text-[14px] font-medium text-white/90 break-keep">
                    {host.tagline}
                  </p>
                )}
                {host.bio && (
                  <p className="max-w-xl text-[13px] leading-relaxed text-white/65 break-keep">
                    {host.bio}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1.5 text-[12px] text-white/65">
                  {host.homeRegion && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-white/45" />
                      {host.homeRegion}
                    </span>
                  )}
                  <span className="tabular-nums">
                    구독 <strong className="font-bold text-white">{host.followerCount}</strong>
                  </span>
                  <span className="tabular-nums">
                    세션{" "}
                    <strong className="font-bold text-white">
                      {upcomingSessions.length + pastSessions.length}
                    </strong>
                  </span>
                  {instaClean && (
                    <a
                      href={`https://instagram.com/${encodeURIComponent(instaClean)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-white hover:text-[#E8451E]"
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
                      className="inline-flex h-10 items-center gap-1 rounded-[8px] border border-white/20 bg-white/10 px-3.5 text-[12.5px] font-bold text-white"
                    >
                      <Check className="h-3.5 w-3.5 text-[#E8451E]" />
                      정회원
                    </span>
                  ) : myMembership?.status === "pending" ? (
                    <span
                      data-testid="host-hub-member-pending"
                      className="inline-flex h-10 items-center rounded-[8px] border border-white/15 bg-[#161716] px-3.5 text-[12.5px] font-semibold text-white/70"
                    >
                      승인 대기
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid="host-hub-member-apply-btn"
                      disabled={joiningCrew}
                      onClick={() => void handleCrewApplyClick()}
                      className="inline-flex h-10 items-center gap-1.5 rounded-[8px] border border-white/25 bg-white/10 px-3.5 text-[12.5px] font-bold text-white backdrop-blur-md transition-colors hover:bg-white/20 disabled:opacity-50"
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
                className={`inline-flex h-10 items-center gap-1.5 rounded-[8px] px-4 text-[13px] font-bold transition-colors ${
                  isFollowing
                    ? "border border-white/25 bg-white/10 text-white hover:bg-white/20"
                    : "bg-white text-[#0B0C0B] hover:bg-[#E8451E] hover:text-white"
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
                className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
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
              className="mt-5 flex flex-col gap-2 rounded-[10px] border border-white/15 bg-[#161716] p-3.5 sm:flex-row"
            >
              <input
                type="text"
                required
                value={joinAnswer}
                onChange={(e) => setJoinAnswer(e.target.value)}
                placeholder={host.memberJoinQuestion || "간단한 소개"}
                className="h-9 flex-1 rounded-[8px] border border-white/15 bg-[#0B0C0B] px-3 text-[13px] text-white placeholder:text-white/45 focus:border-white focus:outline-none"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  disabled={joiningCrew}
                  className="h-9 rounded-[8px] bg-white px-4 text-[12.5px] font-bold text-[#0B0C0B] hover:bg-[#E8451E] hover:text-white disabled:opacity-50"
                >
                  신청
                </button>
                <button
                  type="button"
                  onClick={() => setJoinOpen(false)}
                  className="h-9 rounded-[8px] border border-white/20 px-3 text-[12.5px] font-semibold text-white/75"
                >
                  취소
                </button>
              </div>
            </form>
          )}
        </div>
      </header>

      {/* DAYLIGHT CANVAS BODY */}
      <div className="mx-auto max-w-[1040px] px-4 pt-10 sm:px-6 sm:pt-12">
        {/* UPCOMING SESSIONS */}
        <section className="space-y-5">
          <h2 className="font-display text-[20px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
            다가오는 세션{" "}
            <span className="font-grotesk text-[15px] font-semibold tabular-nums text-[#8E9298]">
              {upcomingSessions.length}
            </span>
          </h2>

          {upcomingSessions.length === 0 ? (
            <p className="rounded-[10px] border border-[#E6E3DC] bg-white px-5 py-8 text-center text-[13px] text-[#5A5D62]">
              예정된 세션이 없습니다.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-x-7 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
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
        <section className="mt-12 space-y-4 border-t border-[#E6E3DC] pt-9">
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
                    className="group block aspect-[4/3] overflow-hidden rounded-[10px] border border-[#E6E3DC] bg-[#F1EFEA]"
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
          <section className="mt-12 space-y-4 border-t border-[#E6E3DC] pt-9">
            <h2 className="font-display text-[18px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
              지난 세션{" "}
              <span className="font-grotesk text-[14.5px] font-semibold tabular-nums text-[#8E9298]">
                {pastSessions.length}
              </span>
            </h2>

            <div className="divide-y divide-[#E6E3DC] overflow-hidden rounded-[10px] border border-[#E6E3DC] bg-white">
              {pastSessions.slice(0, 10).map((s) => (
                <Link
                  key={s.id}
                  href={`/s/${encodeURIComponent(s.slug)}`}
                  className="flex flex-col justify-between gap-1 px-4 py-3.5 transition-colors hover:bg-[#FAF9F7] sm:flex-row sm:items-center"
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
        <div className="mt-12 border-t border-[#E6E3DC] pt-5">
          <Link
            href="/new"
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#5A5D62] transition-colors hover:text-[#E8451E]"
          >
            나도 /@handle 캘린더 만들기 →
          </Link>
        </div>
      </div>
    </div>
  );
}
