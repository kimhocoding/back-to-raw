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
  Users,
  UserPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  Share2,
  MapPin,
  Calendar,
  Activity,
  Image as ImageIcon,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  CREW_ROLE_LABELS,
  HOST_TYPE_LABELS,
  SPORT_META_CONFIG,
} from "@/lib/types";
import { TimelineSessionRow } from "./TimelineSessionRow";
import { StoryPosterModal } from "./StoryPosterModal";

export function HostLinkInBioClient({ handle }: { handle: string }) {
  const {
    isLiveMode,
    isAuthenticated,
    openAuthModal,
    currentUser,
    sessions,
    reviews,
    followedHostIds,
    crewMembers,
    crewChatUrls,
    getHostByHandle,
    getSessionCounts,
    getCrewMemberStats,
    toggleFollowHost,
    applyToCrew,
    leaveCrew,
    addReview,
    showToast,
  } = useApp();

  const host = getHostByHandle(handle);
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [joinFormOpen, setJoinFormOpen] = useState(false);
  const [joinAnswer, setJoinAnswer] = useState("");
  const [joinContactDraft, setJoinContactDraft] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [storyModalOpen, setStoryModalOpen] = useState(false);

  const joinContact = joinContactDraft ?? currentUser.emergencyContact;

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
  const isOwner = Boolean(host.ownerId && host.ownerId === currentUser.id);

  const myMembership = crewMembers.find(
    (m) => m.hostId === host.id && m.userId === currentUser.id
  );
  const isActiveMember = myMembership?.status === "active";
  const isPendingMember = myMembership?.status === "pending";
  const canSeeMemberPass = isOwner || isActiveMember;
  const crewChatUrl = crewChatUrls[host.id] ?? "";
  const myStats = canSeeMemberPass
    ? getCrewMemberStats(host.id, currentUser.id)
    : null;

  const hasCrewSpecs = Boolean(
    host.homeRegion ||
      host.regularSchedule ||
      host.paceRange ||
      host.memberCount > 0 ||
      host.isRecruitingMembers
  );

  const copyBioLink = () => {
    const url = `${window.location.origin}/@${host.handle}`;
    navigator.clipboard?.writeText(url);
    showToast(`인스타 프로필용 캘린더 링크 복사 완료: /@${host.handle}`, "dark");
  };

  const copyPromoText = () => {
    const url = `https://backtoraw.kr/@${host.handle}`;
    const lines = [
      `[${host.name}] 함께 움직일 크루원을 모집합니다.`,
      ...(host.homeRegion ? [`📍 거점: ${host.homeRegion}`] : []),
      ...(host.regularSchedule ? [`🗓️ 정기: ${host.regularSchedule}`] : []),
      ...(host.paceRange ? [`⚡ 페이스/레벨: ${host.paceRange}`] : []),
      `👉 일정 확인 & 크루 가입: ${url}`,
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    showToast("크루 홍보 문구가 복사되었습니다. 카톡·인스타에 바로 붙여넣으세요.", "volt");
  };

  const handleOpenJoinForm = () => {
    if (isLiveMode && !isAuthenticated) {
      openAuthModal("크루 정회원 가입을 신청하려면 5초 로그인해 주세요.");
      return;
    }
    setJoinFormOpen((v) => !v);
  };

  const handleSubmitJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLiveMode && !isAuthenticated) {
      openAuthModal("크루 정회원 가입을 신청하려면 5초 로그인해 주세요.");
      return;
    }
    setJoining(true);
    try {
      const res = await applyToCrew(host.id, joinAnswer, joinContact);
      if (res.ok) {
        setJoinFormOpen(false);
        setJoinAnswer("");
      }
    } finally {
      setJoining(false);
    }
  };

  const handleLeaveCrew = async () => {
    const ok = window.confirm(
      `${host.name} 크루 정회원에서 탈퇴할까요?\n탈퇴 후에는 정회원 전용 세션 및 오픈채팅 접근이 해제됩니다.`
    );
    if (!ok) return;
    await leaveCrew(host.id);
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
      {/* SWISS TRACK EDITORIAL CREW / HOST PROFILE HEADER */}
      <section className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white">
        <div className="aspect-[3/1] min-h-[144px] max-h-[260px] w-full bg-[#EEEDE8]">
          <img
            src={host.coverUrl}
            alt={host.name}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="relative px-5 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-3">
            <div className="flex h-20 w-20 items-center justify-center rounded-[6px] border-4 border-white bg-[#0E0F10] font-display text-[22px] font-extrabold text-white">
              {host.avatarInitials}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3">
              {isOwner && (
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" /> 스튜디오 관리
                </Link>
              )}

              <button
                type="button"
                data-testid="host-story-poster-btn"
                onClick={() => setStoryModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[#5A5D62]" /> 인스타 스토리 카드
              </button>

              <button
                type="button"
                onClick={copyPromoText}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
              >
                <Share2 className="h-3.5 w-3.5 text-[#5A5D62]" /> 크루 홍보 문구 복사
              </button>

              <button
                type="button"
                onClick={() => toggleFollowHost(host.id)}
                className={`inline-flex items-center gap-1.5 rounded-[6px] px-4 py-2 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                  isFollowing
                    ? "border border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10] hover:border-[#0E0F10]"
                    : "border border-[#0E0F10] bg-white text-[#0E0F10] hover:bg-[#F5F4F0]"
                }`}
              >
                {isFollowing ? (
                  <>
                    <BellRing className="h-3.5 w-3.5" /> 오픈 알림 구독 중
                  </>
                ) : (
                  <>
                    <Bell className="h-3.5 w-3.5" /> 구독하기
                  </>
                )}
              </button>

              {!isOwner &&
                (isActiveMember ? (
                  <span
                    data-testid="crew-active-badge"
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#0E0F10] bg-[#0E0F10] px-4 py-2 text-[12.5px] font-bold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#E8451E]" /> 크루 정회원
                  </span>
                ) : isPendingMember ? (
                  <span
                    data-testid="crew-pending-badge"
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-4 py-2 text-[12.5px] font-semibold text-[#5A5D62]"
                  >
                    <Clock className="h-3.5 w-3.5" /> 가입 승인 대기 중
                  </span>
                ) : host.isRecruitingMembers ? (
                  <button
                    type="button"
                    data-testid="crew-join-cta"
                    onClick={handleOpenJoinForm}
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-[#E8451E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                  >
                    <UserPlus className="h-3.5 w-3.5" /> 크루 가입 신청
                  </button>
                ) : null)}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <h1 className="font-display text-[26px] sm:text-[30px] font-extrabold tracking-[-0.03em] text-[#0E0F10]">
                  {host.name}
                </h1>
                {host.isVerified && <BadgeCheck className="h-5 w-5 text-[#0E0F10]" />}
              </div>
              <button
                type="button"
                onClick={copyBioLink}
                className="inline-flex items-center gap-1 rounded-[4px] border border-[#E6E5E0] bg-[#F5F4F0] px-2.5 py-1 font-mono text-[11.5px] font-semibold text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
              >
                <Copy className="h-3 w-3" /> backtoraw.kr/@{host.handle}
              </button>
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

            {/* Crew Spec Strip (Swiss Track Editorial) */}
            {hasCrewSpecs && (
              <div
                data-testid="crew-spec-strip"
                className="mt-5 grid gap-3 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                {host.homeRegion && (
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#8E9298]">
                      <MapPin className="h-3 w-3" /> 주 거점
                    </p>
                    <p className="mt-1 text-[13px] font-bold text-[#0E0F10] break-keep">
                      {host.homeRegion}
                    </p>
                  </div>
                )}
                {host.regularSchedule && (
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#8E9298]">
                      <Calendar className="h-3 w-3" /> 정기 일정
                    </p>
                    <p className="mt-1 text-[13px] font-bold tabular-nums text-[#0E0F10] break-keep">
                      {host.regularSchedule}
                    </p>
                  </div>
                )}
                {host.paceRange && (
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#8E9298]">
                      <Activity className="h-3 w-3" /> 페이스 · 레벨
                    </p>
                    <p className="mt-1 text-[13px] font-bold tabular-nums text-[#0E0F10] break-keep">
                      {host.paceRange}
                    </p>
                  </div>
                )}
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#8E9298]">
                    <Users className="h-3 w-3" /> 크루 정회원
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="font-display text-[13.5px] font-extrabold tabular-nums text-[#0E0F10]">
                      정회원 {host.memberCount}명
                    </span>
                    {host.isRecruitingMembers ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#0E0F10]">
                        <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                        신입 모집 중
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] font-medium text-[#8E9298]">
                        모집 마감
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Inline 5-Second Crew Join Application Form */}
            {joinFormOpen && !isOwner && !isActiveMember && !isPendingMember && (
              <form
                onSubmit={handleSubmitJoin}
                data-testid="crew-join-form"
                className="mt-5 rounded-[8px] border border-[#0E0F10] bg-white p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-[#E6E5E0] pb-3">
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
                      <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                      CREW MEMBERSHIP APPLICATION
                    </p>
                    <h2 className="mt-1 font-display text-[17px] font-extrabold text-[#0E0F10]">
                      {host.name} 정회원 가입 신청
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setJoinFormOpen(false)}
                    className="text-[12px] font-semibold text-[#8E9298] hover:text-[#0E0F10]"
                  >
                    닫기
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[12.5px] font-bold text-[#0E0F10]">
                    {host.memberJoinQuestion ||
                      "간단한 자기소개와 크루 참여 목표를 적어주세요"}
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={joinAnswer}
                    onChange={(e) => setJoinAnswer(e.target.value)}
                    placeholder="평소 페이스, 활동 가능 요일, 목표 등을 간단히 남겨주세요."
                    className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[12.5px] font-bold text-[#0E0F10]">
                    비상연락처 (안전 대비 · 크루장에게만 공개)
                  </label>
                  <input
                    type="tel"
                    required
                    value={joinContact}
                    onChange={(e) => setJoinContactDraft(e.target.value)}
                    placeholder="010-1234-5678"
                    className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13px] tabular-nums text-[#0E0F10] placeholder:text-[#8E9298] focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <p className="text-[11.5px] text-[#5A5D62]">
                    크루장 승인 즉시 정회원 전용 세션과 크루 오픈채팅이 열립니다.
                  </p>
                  <button
                    type="submit"
                    disabled={joining}
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-60"
                  >
                    {joining ? "신청 중..." : "가입 신청 완료"}
                  </button>
                </div>
              </form>
            )}

            {/* Members-Only Crew Pass Card (Active Member or Owner Only) */}
            {canSeeMemberPass && myStats && (
              <div
                data-testid="crew-member-pass"
                className="mt-5 rounded-[8px] border border-[#0E0F10] bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E5E0] pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#0E0F10]">
                      <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                      정회원 전용 패스
                    </span>
                    <span className="rounded-[4px] bg-[#0E0F10] px-2 py-0.5 text-[11px] font-bold text-white">
                      {isOwner
                        ? "크루장"
                        : CREW_ROLE_LABELS[myMembership?.role ?? "member"]}
                    </span>
                    {myMembership?.cohortLabel && (
                      <span className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2 py-0.5 font-grotesk text-[11px] font-semibold text-[#0E0F10]">
                        {myMembership.cohortLabel}
                      </span>
                    )}
                  </div>

                  <p className="font-grotesk text-[12.5px] font-bold tabular-nums text-[#0E0F10]">
                    이번 달{" "}
                    <span className="text-[#E8451E]">
                      {myStats.thisMonthAttended}회
                    </span>{" "}
                    출석 · 누적 {myStats.totalAttended}회
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {crewChatUrl ? (
                      <a
                        href={crewChatUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
                      >
                        크루 정회원 오픈채팅 입장 <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-[12px] text-[#5A5D62]">
                        {isOwner
                          ? "프로필 설정에서 정회원 전용 오픈채팅 링크를 등록할 수 있습니다."
                          : "등록된 정회원 오픈채팅 링크가 아직 없습니다."}
                      </span>
                    )}
                    {isOwner && (
                      <Link
                        href="/studio/members"
                        className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                      >
                        <Users className="h-3.5 w-3.5" /> 멤버 · 월간 출석부 관리
                      </Link>
                    )}
                  </div>

                  {!isOwner && isActiveMember && (
                    <button
                      type="button"
                      onClick={() => void handleLeaveCrew()}
                      className="text-[12px] font-medium text-[#8E9298] transition-colors hover:text-[#E8451E]"
                    >
                      크루 탈퇴
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-1.5">
              {host.primarySports.map((sp) => (
                <span
                  key={sp}
                  className="rounded-[4px] border border-[#E6E5E0] bg-[#F5F4F0] px-2.5 py-0.5 text-[11.5px] font-medium text-[#5A5D62]"
                >
                  {SPORT_META_CONFIG[sp].label}
                </span>
              ))}
              {host.coachCredentials.map((cred) => (
                <span
                  key={cred}
                  className="rounded-[4px] border border-[#DCDAD3] bg-white px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0E0F10]"
                >
                  {cred}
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
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-bold text-[#0E0F10]">
                    {rev.authorName}
                  </span>
                  {rev.isVerifiedAttendance && (
                    <span className="rounded-[4px] border border-[#0E0F10] bg-[#0E0F10] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      참여 인증 ✓
                    </span>
                  )}
                </div>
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

      {storyModalOpen && (
        <StoryPosterModal
          mode="host"
          host={host}
          onClose={() => setStoryModalOpen(false)}
        />
      )}
    </div>
  );
}
