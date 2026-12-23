"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, Camera, Check, Copy, ExternalLink, MapPin } from "lucide-react";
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
    sessions,
    sessionPhotos,
    followedHostIds,
    getHostByHandle,
    getSessionCounts,
    toggleFollowHost,
    showToast,
  } = useApp();

  const host = getHostByHandle(decodedHandle);
  const [nowMs] = useState(() => Date.now());

  const { upcomingSessions, pastSessions, hostPhotos } = useMemo(() => {
    if (!host) return { upcomingSessions: [], pastSessions: [], hostPhotos: [] };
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

    return { upcomingSessions: upcoming, pastSessions: past, hostPhotos: photos };
  }, [host, sessions, sessionPhotos, nowMs]);

  if (!hydrated || (loadingLive && !host)) {
    return (
      <div className="mx-auto max-w-[1040px] px-4 py-20 text-center text-sm text-[#8E9298]">
        호스트 캘린더를 불러오는 중...
      </div>
    );
  }

  if (!host) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8">
          <h1 className="font-display text-[20px] font-extrabold text-[#0E0F10]">
            /@{decodedHandle} 호스트를 찾을 수 없습니다
          </h1>
          <Link
            href="/explore"
            className="mt-5 inline-flex h-10 items-center rounded-[6px] bg-[#0E0F10] px-4 text-[13px] font-bold text-white"
          >
            전국 웰니스 캘린더 보기
          </Link>
        </div>
      </div>
    );
  }

  const isFollowing = followedHostIds.includes(host.id);
  const instaClean = host.instagramHandle.replace(/^@+/, "").trim();

  const handleCopyHubLink = () => {
    const url = `${window.location.origin}/@${host.handle}`;
    navigator.clipboard?.writeText(url);
    showToast(`/@${host.handle} 캘린더 링크를 복사했습니다!`, "volt");
  };

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8 pb-20 sm:px-6 sm:py-12">
      {/* EDITORIAL HOST PROFILE HEADER (INSTAGRAM BIO LINK OPTIMIZED) */}
      <header className="border-b border-[#0E0F10] pb-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[8px] bg-[#0E0F10] font-display text-[20px] font-extrabold text-white">
              {host.avatarInitials}
            </span>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold text-[#5A5D62]">
                <span>/@{host.handle}</span>
                <span>·</span>
                <span>{HOST_TYPE_LABELS[host.hostType] || "웰니스 호스트"}</span>
              </div>
              <h1 className="font-display text-[26px] font-extrabold tracking-[-0.035em] text-[#0E0F10] sm:text-[32px]">
                {host.name}
              </h1>
              {host.tagline && (
                <p className="text-[14.5px] font-medium text-[#0E0F10] break-keep">
                  {host.tagline}
                </p>
              )}
              {host.bio && (
                <p className="max-w-xl text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
                  {host.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[12px] text-[#5A5D62]">
                {host.homeRegion && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#8E9298]" />
                    {host.homeRegion}
                  </span>
                )}
                <span className="tabular-nums">
                  구독자 <strong className="font-bold text-[#0E0F10]">{host.followerCount}</strong>
                </span>
                <span className="tabular-nums">
                  진행 세션{" "}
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

          <div className="flex items-center gap-2 shrink-0">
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
              aria-label="호스트 캘린더 링크 복사"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white text-[#0E0F10] hover:border-[#0E0F10]"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* SECTION 1: UPCOMING SESSIONS TIMELINE */}
      <section className="mt-10 space-y-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[20px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
            다가오는 세션{" "}
            <span className="font-grotesk text-[16px] font-semibold tabular-nums text-[#8E9298]">
              {upcomingSessions.length}
            </span>
          </h2>
          <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8E9298]">
            UPCOMING CALENDAR
          </span>
        </div>

        {upcomingSessions.length === 0 ? (
          <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-6 py-10 text-center">
            <p className="text-[14px] font-bold text-[#0E0F10]">
              현재 예정된 세션이 없습니다
            </p>
            <p className="mt-1 text-[12.5px] text-[#5A5D62]">
              구독하기를 눌러두시면 새 세션이 열릴 때 가장 먼저 소식을 받아볼 수 있습니다.
            </p>
          </div>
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

      {/* SECTION 2: PHOTO ARCHIVE */}
      <section className="mt-14 space-y-5 border-t border-[#E6E5E0] pt-10">
        <div className="flex items-baseline justify-between">
          <h2 className="inline-flex items-center gap-1.5 font-display text-[20px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
            <Camera className="h-4 w-4 text-[#5A5D62]" />
            대표 포토 아카이브{" "}
            <span className="font-grotesk text-[16px] font-semibold tabular-nums text-[#8E9298]">
              {hostPhotos.length}
            </span>
          </h2>
          <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8E9298]">
            PHOTO ARCHIVE
          </span>
        </div>

        {hostPhotos.length === 0 ? (
          <p className="text-[13px] text-[#8E9298]">
            세션 종료 후 호스트와 참여자가 올린 현장 사진이 이곳에 자동으로 아카이빙됩니다.
          </p>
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

      {/* SECTION 3: PAST SESSIONS ARCHIVE */}
      {pastSessions.length > 0 && (
        <section className="mt-14 space-y-4 border-t border-[#E6E5E0] pt-10">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-[19px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
              지난 세션{" "}
              <span className="font-grotesk text-[15px] font-semibold tabular-nums text-[#8E9298]">
                {pastSessions.length}
              </span>
            </h2>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8E9298]">
              PAST ARCHIVE
            </span>
          </div>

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

      {/* VIRAL HOST CONVERSION FOOTER */}
      <div className="mt-14 flex flex-col items-start justify-between gap-3 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-5 sm:flex-row sm:items-center">
        <div>
          <p className="font-display text-[15px] font-extrabold text-[#0E0F10]">
            나만의 웰니스 캘린더 홈 (/@handle)을 30초 만에 열어보세요
          </p>
          <p className="mt-0.5 text-[12px] text-[#5A5D62]">
            인스타 바이오 링크 하나로 세션 신청 · 알림톡 · 포토 아카이브를 완결하세요.
          </p>
        </div>
        <Link
          href="/new"
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-4 text-[12.5px] font-bold text-white hover:bg-[#E8451E]"
        >
          무료로 시작하기
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
