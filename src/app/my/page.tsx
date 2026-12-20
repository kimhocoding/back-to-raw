"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Ticket,
  Calendar,
  MapPin,
  ExternalLink,
  BellRing,
  ArrowRight,
  BadgeCheck,
  Pencil,
  Check,
  X,
  Receipt,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  formatSessionDate,
  getEffectiveSessionStart,
  getStatusLabel,
  buildGoogleCalendarUrl,
  isCancelDeadlinePassed,
} from "@/lib/format";
import { CheckinPassModal } from "@/components/CheckinPassModal";
import { RegistrationItem, SessionItem } from "@/lib/types";

export default function MyActivityPage() {
  const {
    isLiveMode,
    isAuthenticated,
    openAuthModal,
    currentUser,
    registrations,
    hosts,
    followedHostIds,
    getSessionById,
    getHostById,
    getWaitlistPosition,
    cancelMyRegistration,
    toggleFollowHost,
    updateMyProfile,
  } = useApp();

  const [statusTab, setStatusTab] = useState<"all" | "confirmed" | "pending" | "waitlisted">("all");
  const [mountNowMs] = useState<number>(() => Date.now());

  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editBio, setEditBio] = useState("");

  const startEditProfile = () => {
    setEditName(currentUser.displayName);
    setEditPhone(currentUser.emergencyContact);
    setEditBio(currentUser.bio);
    setEditingProfile(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateMyProfile({
      displayName: editName,
      emergencyContact: editPhone,
      bio: editBio,
    });
    setEditingProfile(false);
  };

  const [activePass, setActivePass] = useState<{
    session: SessionItem;
    registration: RegistrationItem;
  } | null>(null);

  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 pb-24 sm:px-6 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 sm:p-10">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10]">
            <Ticket className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep">
            내 일정과 출석 패스 확인하기
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#5A5D62] break-keep">
            신청한 세션의 체크인 패스, 확정자 전용 오픈채팅, 구독한 호스트 알림을 한눈에 관리하려면 로그인해 주세요.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal("내 일정과 출석 패스를 확인하려면 로그인해 주세요.")}
            className="mt-6 inline-flex items-center justify-center rounded-[6px] bg-[#0E0F10] px-6 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#E8451E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
          >
            5초 로그인 / 회원가입
          </button>
        </div>
      </div>
    );
  }

  const myRegs = registrations
    .filter((r) => r.userId === currentUser.id && r.status !== "cancelled")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const confirmedCount = myRegs.filter(
    (r) => r.status === "confirmed" || r.status === "attended"
  ).length;
  const pendingCount = myRegs.filter((r) => r.status === "pending_payment").length;
  const waitlistedCount = myRegs.filter((r) => r.status === "waitlisted").length;

  const filteredMyRegs = myRegs.filter((r) => {
    if (statusTab === "all") return true;
    if (statusTab === "confirmed") {
      return r.status === "confirmed" || r.status === "attended";
    }
    if (statusTab === "pending") return r.status === "pending_payment";
    return r.status === "waitlisted";
  });

  const followedHosts = hosts.filter((h) => followedHostIds.includes(h.id));

  return (
    <div className="mx-auto max-w-[960px] px-4 pt-7 pb-24 sm:px-6 md:pb-12 space-y-9">
      {/* Swiss Editorial Masthead */}
      <header className="flex flex-col gap-3 border-b border-[#0E0F10] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[30px] sm:text-[36px] font-extrabold leading-[1.12] tracking-[-0.04em] text-[#0E0F10]">
            내 일정
          </h1>
          <p className="mt-1.5 text-[14px] text-[#5A5D62]">
            참여 예정 세션, 체크인 패스, 출석 신뢰 기록을 한곳에서 관리하세요.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1 self-start text-[13px] font-bold text-[#0E0F10] transition-colors hover:text-[#E8451E] sm:self-auto"
        >
          세션 더 찾기 <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </header>

      {/* User Trust Profile Card */}
      <section className="rounded-[8px] border border-[#E6E5E0] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[6px] bg-[#0E0F10] font-display text-[18px] font-extrabold text-white">
              {currentUser.avatarInitials}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2 py-0.5 text-[11px] font-semibold text-[#0E0F10]">
                  <ShieldCheck className="h-3 w-3 text-[#E8451E]" /> 출석 신뢰 프로필
                </span>
                {!editingProfile && (
                  <button
                    type="button"
                    onClick={startEditProfile}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-[#DCDAD3] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
                  >
                    <Pencil className="h-3 w-3" /> 프로필 수정
                  </button>
                )}
              </div>
              <h2 className="mt-1.5 truncate font-display text-[22px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
                {currentUser.displayName}
              </h2>
              <p className="truncate text-[13px] text-[#5A5D62]">{currentUser.bio}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 shrink-0">
            <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-4 py-3 text-center">
              <p className="font-display text-[19px] font-extrabold tabular-nums text-[#0E0F10]">
                {currentUser.attendanceRate}%
              </p>
              <p className="text-[11px] text-[#5A5D62]">출석률</p>
            </div>
            <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-4 py-3 text-center">
              <p className="font-display text-[19px] font-extrabold tabular-nums text-[#0E0F10]">
                {currentUser.totalAttended}
              </p>
              <p className="text-[11px] text-[#5A5D62]">완료</p>
            </div>
            <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-4 py-3 text-center">
              <p className="font-display text-[19px] font-extrabold tabular-nums text-[#0E0F10]">
                {currentUser.totalNoshow}
              </p>
              <p className="text-[11px] text-[#5A5D62]">노쇼</p>
            </div>
          </div>
        </div>

        {editingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-5 grid gap-3 border-t border-[#E6E5E0] pt-5 sm:grid-cols-3"
          >
            <div>
              <label className="mb-1.5 block text-[11.5px] font-semibold text-[#5A5D62]">
                이름
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[11.5px] font-semibold text-[#5A5D62]">
                비상연락처 (안전 사고 대비 · 확정/리마인더 알림톡 수신)
              </label>
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="010-1234-5678"
                className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] tabular-nums text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[11.5px] font-semibold text-[#5A5D62]">
                한 줄 소개
              </label>
              <input
                type="text"
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
              />
            </div>
            <div className="flex items-center gap-2 sm:col-span-3">
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
              >
                <Check className="h-3.5 w-3.5" /> 저장
              </button>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-2 text-[12px] font-semibold text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
              >
                <X className="h-3.5 w-3.5" /> 취소
              </button>
            </div>
          </form>
        )}
      </section>

      {/* My Registered Sessions */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-[20px] font-extrabold tracking-[-0.025em] tabular-nums text-[#0E0F10]">
            신청한 세션 ({myRegs.length})
          </h2>
        </div>

        {/* Status Text Tabs + 2px #0E0F10 Underline */}
        <div className="flex items-center gap-6 overflow-x-auto border-b border-[#E6E5E0] no-scrollbar">
          {(
            [
              { id: "all", label: "전체", count: myRegs.length },
              { id: "confirmed", label: "다가오는 확정", count: confirmedCount },
              { id: "pending", label: "입금·승인 대기", count: pendingCount },
              { id: "waitlisted", label: "대기열", count: waitlistedCount },
            ] as const
          ).map((t) => {
            const active = statusTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatusTab(t.id)}
                className={`relative shrink-0 pb-3 text-[13.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                  active
                    ? "font-bold text-[#0E0F10]"
                    : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
                }`}
              >
                <span>{t.label}</span>
                <span className="ml-1.5 font-grotesk text-[11.5px] font-medium tabular-nums text-[#8E9298]">
                  {t.count}
                </span>
                {active && (
                  <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#0E0F10]" />
                )}
              </button>
            );
          })}
        </div>

        {filteredMyRegs.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/50 p-10 text-center">
            <p className="text-[14px] font-bold text-[#0E0F10]">
              {myRegs.length === 0
                ? "아직 신청한 세션이 없습니다."
                : "선택한 상태의 일정이 없습니다."}
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
            >
              이번 주 세션 탐색하기
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredMyRegs.map((reg) => {
              const session = getSessionById(reg.sessionId);
              if (!session) return null;
              const host = getHostById(session.hostId);
              const statusInfo = getStatusLabel(
                reg.status,
                session,
                getWaitlistPosition(reg.id)
              );
              const isConfirmed =
                reg.status === "confirmed" || reg.status === "attended";
              const effectiveStartsAt = getEffectiveSessionStart(session, mountNowMs);
              const cancelClosed = isCancelDeadlinePassed(session, reg.status);

              return (
                <div
                  key={reg.id}
                  className="flex flex-col justify-between rounded-[8px] border border-[#E6E5E0] bg-white p-4 transition-colors hover:border-[#0E0F10]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${
                            statusInfo.tone === "volt" || statusInfo.tone === "dark"
                              ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                              : statusInfo.tone === "amber"
                                ? "border-[#E8451E]/30 bg-[#E8451E]/[0.08] text-[#E8451E]"
                                : "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62]"
                          }`}
                        >
                          {statusInfo.label}
                        </span>
                        {reg.refundStatus === "refunded" && (
                          <span className="rounded-[4px] border border-[#0E0F10]/20 bg-[#F5F4F0] px-2 py-0.5 text-[10.5px] font-bold text-[#0E0F10]">
                            {session.pricingType === "deposit"
                              ? "보증금 환급 완료"
                              : "환불 완료"}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] font-bold tabular-nums text-[#5A5D62]">
                        {reg.checkinCode}
                      </span>
                    </div>

                    {/* 4:3 Sticker-Free Thumbnail + Session Summary */}
                    <div className="mt-3 flex items-start gap-3">
                      <Link
                        href={`/s/${session.slug}`}
                        className="h-[72px] w-[96px] shrink-0 overflow-hidden rounded-[6px] bg-[#EEEDE8]"
                      >
                        <img
                          src={session.posterUrl}
                          alt={session.title}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/s/${session.slug}`}
                          className="line-clamp-2 font-display text-[15px] font-extrabold leading-snug tracking-[-0.02em] text-[#0E0F10] break-keep hover:underline"
                        >
                          {session.title}
                        </Link>
                        <p className="mt-1 truncate text-[12px] font-medium text-[#5A5D62]">
                          {reg.selectedOption}
                          {host ? ` · ${host.name}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1 text-[12px] tabular-nums text-[#5A5D62]">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-[#8E9298]" />
                        <span className="truncate">{formatSessionDate(effectiveStartsAt)}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8E9298]" />
                        <span className="truncate">{session.locationName}</span>
                      </p>
                    </div>

                    {/* 1:1 Coach Feedback Report (Class OS) */}
                    {(reg.coachNote || reg.coachVideoUrl) && (
                      <div
                        data-testid="coach-feedback-report"
                        className="mt-3.5 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3.5 space-y-2"
                      >
                        <p className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.05em] text-[#0E0F10]">
                          <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                          코치 피드백 리포트
                        </p>
                        {reg.coachNote && (
                          <p className="whitespace-pre-line text-[12.5px] leading-relaxed text-[#0E0F10] break-keep">
                            {reg.coachNote}
                          </p>
                        )}
                        {reg.coachVideoUrl && (
                          <a
                            href={reg.coachVideoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-[4px] border border-[#0E0F10] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#0E0F10] transition-colors hover:bg-[#0E0F10] hover:text-white"
                          >
                            주법 · 동작 영상 보기 <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#E6E5E0] pt-3.5">
                    <button
                      type="button"
                      onClick={() => setActivePass({ session, registration: reg })}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                    >
                      <Ticket className="h-3.5 w-3.5" /> 체크인 패스
                    </button>
                    {isConfirmed && session.openchatUrl && (
                      <a
                        href={session.openchatUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                      >
                        오픈채팅 <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <a
                      href={buildGoogleCalendarUrl(session)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                    >
                      <Calendar className="h-3.5 w-3.5 text-[#5A5D62]" /> 구글 캘린더
                    </a>
                    {reg.receiptUrl && (
                      <a
                        href={reg.receiptUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                      >
                        <Receipt className="h-3.5 w-3.5 text-[#5A5D62]" /> 영수증
                      </a>
                    )}
                    {cancelClosed ? (
                      <span
                        title={`시작 ${session.cancelDeadlineHours}시간 전 취소 마감`}
                        className="inline-flex items-center rounded-[6px] bg-[#F5F4F0] px-3 py-2 text-[11px] font-medium tabular-nums text-[#8E9298]"
                      >
                        취소 마감 ({session.cancelDeadlineHours}h 전)
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void cancelMyRegistration(reg.id)}
                        className="rounded-[6px] px-2.5 py-2 text-[12px] font-medium text-[#8E9298] transition-colors hover:bg-[#E8451E]/[0.08] hover:text-[#E8451E]"
                      >
                        취소
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Followed Hosts */}
      <section className="space-y-4">
        <h2 className="border-b border-[#E6E5E0] pb-2.5 font-display text-[19px] font-extrabold tracking-[-0.02em] tabular-nums text-[#0E0F10]">
          구독 중인 호스트 ({followedHosts.length})
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          {followedHosts.map((host) => (
            <div
              key={host.id}
              className="flex items-center justify-between gap-3 rounded-[8px] border border-[#E6E5E0] bg-white p-4 transition-colors hover:border-[#0E0F10]"
            >
              <Link href={`/@${host.handle}`} className="flex items-center gap-3 group min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] bg-[#0E0F10] font-display text-xs font-bold text-white">
                  {host.avatarInitials}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-[14px] font-bold text-[#0E0F10] group-hover:underline">
                      {host.name}
                    </span>
                    {host.isVerified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0E0F10]" />}
                  </div>
                  <p className="truncate font-grotesk text-[12px] text-[#8E9298]">
                    /@{host.handle}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => toggleFollowHost(host.id)}
                className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
              >
                <BellRing className="h-3 w-3" /> 구독 중
              </button>
            </div>
          ))}
        </div>
      </section>

      {activePass && (
        <CheckinPassModal
          session={activePass.session}
          host={getHostById(activePass.session.hostId)}
          registration={activePass.registration}
          onClose={() => setActivePass(null)}
        />
      )}
    </div>
  );
}
