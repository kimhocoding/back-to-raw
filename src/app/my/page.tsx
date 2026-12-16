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
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  formatSessionDate,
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
      <div className="mx-auto max-w-xl px-4 pt-16 sm:px-6 text-center">
        <div className="rounded-[24px] border border-black/[0.06] bg-white p-8 sm:p-10 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-black/[0.05] text-[#131517]">
            <Ticket className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-[22px] font-semibold tracking-tight text-[#131517]">
            내 일정과 출석 패스 확인하기
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#696D73]">
            신청한 세션의 체크인 패스, 확정자 전용 오픈채팅, 팔로우한 호스트 알림을 한눈에 관리하려면 로그인해 주세요.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal("내 일정과 출석 패스를 확인하려면 로그인해 주세요.")}
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#131517] px-6 py-3 text-[14px] font-medium text-white transition hover:bg-[#2C2F33]"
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
    <div className="mx-auto max-w-4xl px-4 pt-8 sm:px-6 space-y-8">
      {/* User Trust Profile Card (Luma Clean) */}
      <section className="rounded-[22px] border border-black/[0.06] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.025)]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span
              className="flex h-15 w-15 items-center justify-center rounded-2xl text-lg font-semibold text-white"
              style={{ backgroundColor: currentUser.avatarBg }}
            >
              {currentUser.avatarInitials}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> 출석 신뢰 프로필
                </span>
                {!editingProfile && (
                  <button
                    type="button"
                    onClick={startEditProfile}
                    className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-[#474B52] hover:bg-black/[0.1] hover:text-[#131517]"
                  >
                    <Pencil className="h-3 w-3" /> 프로필 수정
                  </button>
                )}
              </div>
              <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-[#131517]">
                {currentUser.displayName}
              </h1>
              <p className="text-[13px] text-[#696D73]">{currentUser.bio}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-[#F7F8F9] px-4 py-3 text-center">
              <p className="text-[19px] font-semibold text-[#131517]">
                {currentUser.attendanceRate}%
              </p>
              <p className="text-[11px] text-[#696D73]">출석률</p>
            </div>
            <div className="rounded-2xl bg-[#F7F8F9] px-4 py-3 text-center">
              <p className="text-[19px] font-semibold text-[#131517]">
                {currentUser.totalAttended}
              </p>
              <p className="text-[11px] text-[#696D73]">완료</p>
            </div>
            <div className="rounded-2xl bg-[#F7F8F9] px-4 py-3 text-center">
              <p className="text-[19px] font-semibold text-[#131517]">
                {currentUser.totalNoshow}
              </p>
              <p className="text-[11px] text-[#696D73]">노쇼</p>
            </div>
          </div>
        </div>

        {editingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-5 grid gap-3 border-t border-black/[0.06] pt-5 sm:grid-cols-3"
          >
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#696D73]">
                이름
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#696D73]">
                비상연락처
              </label>
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="010-1234-5678"
                className="w-full rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#696D73]">
                한 줄 소개
              </label>
              <input
                type="text"
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
              />
            </div>
            <div className="flex items-center gap-2 sm:col-span-3">
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[#131517] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
              >
                <Check className="h-3.5 w-3.5" /> 저장
              </button>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="inline-flex items-center gap-1 rounded-xl bg-black/[0.05] px-4 py-2 text-[12px] font-medium text-[#474B52] hover:bg-black/[0.1]"
              >
                <X className="h-3.5 w-3.5" /> 취소
              </button>
            </div>
          </form>
        )}
      </section>

      {/* My Registered Sessions */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[19px] font-semibold text-[#131517]">
            내 예정 일정 ({myRegs.length})
          </h2>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#696D73] hover:text-[#131517]"
          >
            세션 더 찾기 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: "all", label: `전체 (${myRegs.length})` },
              { id: "confirmed", label: `다가오는 확정 (${confirmedCount})` },
              { id: "pending", label: `입금·승인 대기 (${pendingCount})` },
              { id: "waitlisted", label: `대기열 (${waitlistedCount})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusTab(t.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                statusTab === t.id
                  ? "bg-[#131517] text-white"
                  : "border border-black/[0.07] bg-white text-[#696D73] hover:text-[#131517]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {filteredMyRegs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center">
            <p className="text-[14px] font-semibold text-[#131517]">
              {myRegs.length === 0
                ? "아직 신청한 세션이 없습니다."
                : "선택한 상태의 일정이 없습니다."}
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-5 py-2.5 text-[13px] font-medium text-white"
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
              const cancelClosed = isCancelDeadlinePassed(session, reg.status);

              return (
                <div
                  key={reg.id}
                  className="flex flex-col justify-between rounded-[20px] border border-black/[0.06] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          statusInfo.tone === "volt"
                            ? "bg-emerald-50 text-emerald-700"
                            : statusInfo.tone === "amber"
                              ? "bg-amber-50 text-amber-700"
                              : statusInfo.tone === "dark"
                                ? "bg-[#131517] text-white"
                                : "bg-black/[0.05] text-[#696D73]"
                        }`}
                      >
                        {statusInfo.label}
                      </span>
                      <span className="font-mono text-[11px] font-medium text-[#696D73]">
                        {reg.checkinCode}
                      </span>
                    </div>

                    <Link
                      href={`/s/${session.slug}`}
                      className="mt-2.5 block text-[16px] font-semibold leading-snug text-[#131517] hover:underline"
                    >
                      {session.title}
                    </Link>

                    <div className="mt-2.5 space-y-1 text-[12px] text-[#696D73]">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#959AA1]" />
                        {formatSessionDate(session.startsAt)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#959AA1]" />
                        {session.locationName}
                      </p>
                      <p className="font-medium text-[#131517]">
                        옵션: {reg.selectedOption}
                        {host ? ` · ${host.name}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-black/[0.05] pt-3.5">
                    <button
                      type="button"
                      onClick={() => setActivePass({ session, registration: reg })}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#131517] px-3 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
                    >
                      <Ticket className="h-3.5 w-3.5" /> 체크인 패스
                    </button>
                    {isConfirmed && session.openchatUrl && (
                      <a
                        href={session.openchatUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl bg-black/[0.05] px-3 py-2 text-[12px] font-medium text-[#131517] hover:bg-black/[0.09]"
                      >
                        오픈채팅 <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <a
                      href={buildGoogleCalendarUrl(session)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-black/[0.08] bg-white px-3 py-2 text-[12px] font-medium text-[#474B52] hover:border-black/20 hover:text-[#131517]"
                    >
                      <Calendar className="h-3.5 w-3.5" /> 구글 캘린더
                    </a>
                    {cancelClosed ? (
                      <span
                        title={`시작 ${session.cancelDeadlineHours}시간 전 취소 마감`}
                        className="inline-flex items-center rounded-xl bg-black/[0.04] px-3 py-2 text-[11px] font-medium text-[#959AA1]"
                      >
                        취소 마감 ({session.cancelDeadlineHours}h 전)
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void cancelMyRegistration(reg.id)}
                        className="rounded-xl px-3 py-2 text-[12px] font-medium text-[#696D73] hover:bg-rose-50 hover:text-rose-600"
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
      <section className="space-y-3.5">
        <h2 className="text-[19px] font-semibold text-[#131517]">
          구독 중인 호스트 ({followedHosts.length})
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          {followedHosts.map((host) => (
            <div
              key={host.id}
              className="flex items-center justify-between rounded-2xl border border-black/[0.06] bg-white p-4"
            >
              <Link href={`/@${host.handle}`} className="flex items-center gap-3 group">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#131517] text-xs font-semibold text-white">
                  {host.avatarInitials}
                </span>
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-[14px] font-semibold group-hover:underline">
                      {host.name}
                    </span>
                    {host.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-[#3B82F6]" />}
                  </div>
                  <p className="text-[12px] text-[#696D73]">/@{host.handle}</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => toggleFollowHost(host.id)}
                className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] px-3 py-1.5 text-[12px] font-medium text-[#131517]"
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
