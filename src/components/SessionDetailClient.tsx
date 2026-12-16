"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  ShieldCheck,
  Share2,
  BadgeCheck,
  Copy,
  Lock,
  ExternalLink,
  Ticket,
  Megaphone,
  CheckCircle2,
  Mountain,
  SlidersHorizontal,
  Repeat,
  Zap,
  Plus,
  Calendar,
  ArrowRight,
  Globe,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  AttributionRef,
  PILLAR_CONFIG,
  SCHEDULE_TYPE_CONFIG,
  SPORT_META_CONFIG,
} from "@/lib/types";
import {
  formatPriceLabel,
  formatPriceSubtext,
  formatSessionDate,
  formatTimeOnly,
  getStatusLabel,
} from "@/lib/format";
import { CheckinPassModal } from "./CheckinPassModal";
import { FlashEventModal } from "./FlashEventModal";

export function SessionDetailClient({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const refParam = searchParams.get("ref");
  const attributionRef: AttributionRef =
    refParam === "host" ? "host_link" : "discover";

  const {
    isLiveMode,
    isAuthenticated,
    openAuthModal,
    currentUser,
    registrations,
    followedHostIds,
    getSessionBySlug,
    getSessionById,
    getHostById,
    getOccurrencesBySessionId,
    getCheckinsBySessionId,
    getFlashEventsByParentId,
    canManageSession,
    canStaffSession,
    getSessionCounts,
    toggleFollowHost,
    applyToSession,
    cancelMyRegistration,
    showToast,
  } = useApp();

  const session = getSessionBySlug(slug);
  const host = session ? getHostById(session.hostId) : undefined;
  const counts = session ? getSessionCounts(session.id) : null;
  const occurrences = session ? getOccurrencesBySessionId(session.id) : [];
  const sessionCheckins = session ? getCheckinsBySessionId(session.id) : [];
  const flashEvents = session ? getFlashEventsByParentId(session.id) : [];
  const parentSession = session?.parentSessionId
    ? getSessionById(session.parentSessionId)
    : undefined;

  const myReg = session
    ? registrations.find(
        (r) =>
          r.sessionId === session.id &&
          r.userId === currentUser.id &&
          r.status !== "cancelled"
      )
    : undefined;

  const options =
    session?.sportMeta.paceGroups && session.sportMeta.paceGroups.length > 0
      ? session.sportMeta.paceGroups
      : ["일반 참여"];

  const [selectedOption, setSelectedOption] = useState(options[0]);
  const [customAnswer, setCustomAnswer] = useState("");
  const [emergencyContact, setEmergencyContact] = useState(
    currentUser.emergencyContact
  );
  const [waiverChecked, setWaiverChecked] = useState(false);
  const [showWaiverFull, setShowWaiverFull] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [flashModalOpen, setFlashModalOpen] = useState(false);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    setEmergencyContact(currentUser.emergencyContact);
  }, [currentUser]);

  useEffect(() => {
    if (options.length > 0 && !options.includes(selectedOption)) {
      setSelectedOption(options[0]);
    }
  }, [options, selectedOption]);

  if (!session || !counts) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">세션을 찾을 수 없습니다.</h1>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-5 py-2.5 text-sm font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" /> 탐색으로 돌아가기
        </Link>
      </div>
    );
  }

  const sport = SPORT_META_CONFIG[session.sportCategory];
  const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
  const schedule = SCHEDULE_TYPE_CONFIG[session.scheduleType ?? "short"];
  const isStaff = canStaffSession(session.id);
  const isManager = canManageSession(session.id);
  const isFollowing = host ? followedHostIds.includes(host.id) : false;
  const isConfirmed =
    myReg?.status === "confirmed" || myReg?.status === "attended";
  const occupied = counts.confirmed + counts.pending;

  const isParentMember = Boolean(
    parentSession &&
      (canStaffSession(parentSession.id) ||
        registrations.some(
          (r) =>
            r.sessionId === parentSession.id &&
            r.userId === currentUser.id &&
            (r.status === "confirmed" || r.status === "attended")
        ))
  );

  // Mid-course join attendance calculation: count only occurrences >= registration date
  const myEligibleOccurrences = myReg
    ? occurrences.filter((o) => o.startsAt >= myReg.createdAt)
    : occurrences;
  const myPresentCount = myReg
    ? sessionCheckins.filter(
        (c) => c.registrationId === myReg.id && c.status === "present"
      ).length
    : 0;

  const startDateObj = new Date(session.startsAt);
  const monthLabel = `${startDateObj.getMonth() + 1}월`;
  const dayNum = startDateObj.getDate();

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    showToast("세션 링크가 복사되었습니다. 카톡·인스타 공유 시 미리보기 카드가 표시됩니다.", "dark");
  };

  const handleCopyAccount = () => {
    navigator.clipboard?.writeText(session.bankAccountNotice);
    showToast("계좌 정보가 복사되었습니다.", "dark");
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLiveMode && !isAuthenticated) {
      openAuthModal("5초 로그인 후 바로 세션 신청을 완료할 수 있습니다.");
      return;
    }
    if (!waiverChecked) {
      showToast("안전 면책 동의서에 체크해 주세요.", "error");
      return;
    }
    setApplying(true);
    try {
      await applyToSession({
        sessionId: session.id,
        selectedOption,
        customAnswer,
        emergencyContact,
        refType: attributionRef,
      });
    } finally {
      setApplying(false);
    }
  };

  const handleOneTapMemberFlash = async () => {
    if (isLiveMode && !isAuthenticated) {
      openAuthModal("멤버 전용 번개에 참석하려면 로그인해 주세요.");
      return;
    }
    setApplying(true);
    try {
      await applyToSession({
        sessionId: session.id,
        selectedOption: options[0] ?? "멤버 참석",
        customAnswer: "정기 코스 멤버 1초 원탭 참석",
        emergencyContact: currentUser.emergencyContact,
        refType: "direct",
      });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
      {/* Parent Course Banner for Linked Flash Sub-Events */}
      {parentSession && (
        <Link
          href={`/s/${parentSession.slug}`}
          className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/75 px-4 py-3 transition hover:bg-amber-50"
        >
          <div className="flex items-center gap-2 text-[13px]">
            <Zap className="h-4 w-4 shrink-0 text-amber-600" />
            <span className="font-semibold text-amber-950">
              {parentSession.title}
            </span>
            <span className="hidden sm:inline text-amber-800">
              에서 열린 {session.visibility === "members_only" ? "멤버 전용 " : ""}번개 모임
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-amber-900">
            본 코스 보기 <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      )}

      {/* Subtle Breadcrumb */}
      <div className="mb-5 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3 py-1.5 text-[12px] font-medium text-[#474B52] hover:bg-black/[0.09] hover:text-[#131517]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          세션 탐색
        </Link>

        <div className="flex items-center gap-2">
          {isStaff && (
            <Link
              href={`/studio/sessions/${session.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#131517] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              세션 관리
            </Link>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3 py-1.5 text-[12px] font-medium text-[#131517] hover:bg-black/[0.09]"
          >
            <Share2 className="h-3.5 w-3.5" />
            공유
          </button>
        </div>
      </div>

      {/* EXACT LUMA EVENT PAGE 2-COLUMN LAYOUT (Left 5: 1:1 Poster + Host + Going | Right 7: Title + Register + About) */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN (Sticky 1:1 Square Cover + Hosted By + Going) */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-20 space-y-6">
            {/* Signature 1:1 Square Rounded Cover */}
            <div className="overflow-hidden rounded-[22px] border border-black/[0.06] bg-[#F3F4F6] shadow-[0_14px_38px_-16px_rgba(0,0,0,0.16)]">
              <img
                src={session.posterUrl}
                alt={session.title}
                className="aspect-square w-full object-cover"
              />
            </div>

            {/* Hosted By (Luma Style) */}
            {host && (
              <div className="space-y-3">
                <p className="border-b border-black/[0.07] pb-2 text-[12px] font-medium text-[#696D73]">
                  호스트
                </p>
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/@${host.handle}`} className="flex items-center gap-2.5 group">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#131517] text-[11px] font-semibold text-white">
                      {host.avatarInitials}
                    </span>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="text-[14px] font-semibold text-[#131517] group-hover:underline">
                          {host.name}
                        </span>
                        {host.isVerified && (
                          <BadgeCheck className="h-3.5 w-3.5 text-[#3B82F6]" />
                        )}
                      </div>
                      <p className="text-[12px] text-[#696D73]">
                        누적 {host.totalSessionsHosted}회 · 출석률 {host.avgAttendanceRate}%
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFollowHost(host.id)}
                    className={`rounded-full px-3 py-1 text-[12px] font-medium transition ${
                      isFollowing
                        ? "bg-black/[0.06] text-[#131517]"
                        : "bg-[#131517] text-white hover:bg-[#2C2F33]"
                    }`}
                  >
                    {isFollowing ? "구독 중" : "구독"}
                  </button>
                </div>
              </div>
            )}

            {/* Going Social Proof (Luma Style) */}
            <div className="space-y-2.5">
              <p className="border-b border-black/[0.07] pb-2 text-[12px] font-medium text-[#696D73]">
                {occupied}명 참여 중 (정원 {session.capacity}명)
              </p>
              <div className="flex items-center gap-2">
                <div className="flex -space-x-1.5">
                  <span className="h-7 w-7 rounded-full border-2 border-white bg-[#131517]" />
                  <span className="h-7 w-7 rounded-full border-2 border-white bg-[#6366F1]" />
                  <span className="h-7 w-7 rounded-full border-2 border-white bg-[#F97316]" />
                  <span className="h-7 w-7 rounded-full border-2 border-white bg-[#10B981]" />
                  <span className="h-7 w-7 rounded-full border-2 border-white bg-[#EC4899]" />
                </div>
                <span className="text-[12px] text-[#696D73]">
                  박서연님 외 {Math.max(0, occupied - 1)}명이 함께합니다
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (Title + Date/Location Icon Rows + Registration Card + About Event) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Category Pills + Title */}
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${pillar.pillClass}`}>
                {pillar.fullLabel}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${schedule.badgeClass}`}
              >
                {session.scheduleType === "regular" && <Repeat className="h-3 w-3" />}
                {schedule.badge}
              </span>
              <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[12px] font-medium text-[#474B52]">
                {sport.label}
              </span>
              {session.visibility === "members_only" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[12px] font-semibold text-amber-800 border border-amber-200/70">
                  <Lock className="h-3 w-3" /> 멤버 전용
                </span>
              )}
              {session.isSponsored && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[12px] font-semibold text-emerald-700">
                  BRAND SPONSOR
                </span>
              )}
              {counts.spotsLeft <= 4 && counts.spotsLeft > 0 && (
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[12px] font-medium text-rose-600">
                  잔여 {counts.spotsLeft}석
                </span>
              )}
            </div>

            <h1 className="mt-2.5 text-[28px] sm:text-[34px] font-semibold leading-[1.18] tracking-[-0.03em] text-[#131517]">
              {session.title}
            </h1>
            <p className="mt-2 text-[15px] text-[#696D73]">{session.subtitle}</p>
          </div>

          {/* Exact Luma Calendar-Box + MapPin-Box Rows */}
          <div className="space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-black/[0.08] bg-white">
                <span className="w-full bg-black/[0.05] py-0.5 text-center text-[9px] font-semibold text-[#696D73]">
                  {monthLabel}
                </span>
                <span className="text-[14px] font-semibold leading-tight text-[#131517]">
                  {dayNum}
                </span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#131517]">
                  {formatSessionDate(session.startsAt)}
                </p>
                <p className="text-[13px] text-[#696D73]">
                  {formatTimeOnly(session.startsAt)} 시작 · 약 {session.durationMin}분 소요
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/[0.08] bg-white text-[#474B52]">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#131517]">
                  {session.locationName}
                </p>
                <p className="text-[13px] text-[#696D73]">{session.region}</p>
              </div>
            </div>
          </div>

          {/* Host Live Announcement */}
          {session.hostAnnouncement && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="text-[12px] font-semibold text-amber-900">호스트 공지</p>
                <p className="mt-0.5 text-[13px] text-amber-950">
                  {session.hostAnnouncement}
                </p>
              </div>
            </div>
          )}

          {/* EXACT LUMA REGISTRATION CARD */}
          <div className="overflow-hidden rounded-[20px] border border-black/[0.08] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between border-b border-black/[0.06] bg-[#FAFAFA] px-5 py-3">
              <span className="text-[13px] font-semibold text-[#131517]">
                {myReg ? "내 등록 현황" : "참여 신청"}
              </span>
              <span className="text-[13px] font-semibold text-[#131517]">
                {formatPriceLabel(session.pricingType, session.priceKrw)}
                <span className="ml-1.5 text-[11px] font-normal text-[#696D73]">
                  · {formatPriceSubtext(session.pricingType)}
                </span>
              </span>
            </div>

            <div className="p-5">
              {myReg ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-2xl bg-[#F7F8F9] p-4">
                    <div>
                      <p className="flex items-center gap-1.5 text-[15px] font-semibold text-[#131517]">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        {getStatusLabel(myReg.status).label}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#696D73]">
                        선택 옵션: {myReg.selectedOption}
                      </p>
                    </div>
                    <span className="rounded-lg bg-white px-3 py-1.5 font-mono text-[12px] font-semibold text-[#131517] shadow-sm border border-black/[0.06]">
                      {myReg.checkinCode}
                    </span>
                  </div>

                  {myReg.status === "pending_payment" && session.bankAccountNotice && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                      <p className="text-[12px] font-semibold text-amber-900">
                        아래 계좌로 송금하시면 호스트가 1클릭 확정해 드립니다
                      </p>
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 font-mono text-[12px] border border-amber-200/70">
                        <span className="truncate">{session.bankAccountNotice}</span>
                        <button
                          type="button"
                          onClick={handleCopyAccount}
                          className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#131517] px-2.5 py-1 text-[11px] font-medium text-white"
                        >
                          <Copy className="h-3 w-3" /> 복사
                        </button>
                      </div>
                    </div>
                  )}

                  {isConfirmed ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
                      <p className="text-[12px] font-semibold text-emerald-800">
                        확정자 전용 안내가 열렸습니다
                      </p>
                      <p className="text-[13px] leading-relaxed text-[#131517]">
                        {session.exactMeetingNote}
                      </p>
                      {session.openchatUrl && (
                        <a
                          href={session.openchatUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#131517] py-2.5 text-[13px] font-medium text-white hover:bg-[#2C2F33]"
                        >
                          확정자 전용 오픈채팅 입장
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 rounded-2xl bg-[#F7F8F9] p-3.5 text-[12px] text-[#696D73]">
                      <Lock className="h-4 w-4 shrink-0 text-[#959AA1]" />
                      <span>
                        참여 확정 시 <strong className="text-[#131517]">오픈채팅 링크 & 상세 집결지</strong>가 자동으로 열립니다.
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPassOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#131517] py-2.5 text-[13px] font-medium text-white hover:bg-[#2C2F33]"
                    >
                      <Ticket className="h-4 w-4" />
                      체크인 패스
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelMyRegistration(myReg.id)}
                      className="rounded-xl bg-black/[0.05] py-2.5 text-[13px] font-medium text-[#474B52] hover:bg-rose-50 hover:text-rose-600"
                    >
                      신청 취소
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleApply} className="space-y-4">
                  <p className="text-[13px] text-[#696D73]">
                    환영합니다! 아래 항목을 선택하고 5초 만에 참여를 완료하세요.
                  </p>

                  <div>
                    <label className="mb-2 block text-[12px] font-semibold text-[#131517]">
                      그룹 / 옵션 선택
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSelectedOption(opt)}
                          className={`rounded-xl px-3 py-1.5 text-[12px] font-medium transition ${
                            selectedOption === opt
                              ? "bg-[#131517] text-white"
                              : "bg-black/[0.05] text-[#474B52] hover:bg-black/[0.09]"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {session.customQuestionLabel && (
                    <div>
                      <label className="mb-1.5 block text-[12px] font-semibold text-[#131517]">
                        {session.customQuestionLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={customAnswer}
                        onChange={(e) => setCustomAnswer(e.target.value)}
                        placeholder="예: 265mm / 슈퍼블라스트2 또는 목표 기록"
                        className="w-full rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3.5 py-2.5 text-[13px] outline-none transition focus:border-black/30 focus:bg-white"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-[12px] font-semibold text-[#131517]">
                      비상연락처 (안전 관리용)
                    </label>
                    <input
                      type="tel"
                      required
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      placeholder="010-0000-0000"
                      className="w-full rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3.5 py-2.5 text-[13px] outline-none transition focus:border-black/30 focus:bg-white"
                    />
                  </div>

                  {(session.pricingType === "deposit" ||
                    session.pricingType === "paid") &&
                    session.bankAccountNotice && (
                      <div className="rounded-xl bg-[#F7F8F9] p-3 text-[12px]">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-[#131517]">
                            직결 송금 계좌 (1단계 수수료 0%)
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyAccount}
                            className="font-medium text-[#2563EB] hover:underline"
                          >
                            계좌 복사
                          </button>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-[#696D73]">
                          {session.bankAccountNotice}
                        </p>
                      </div>
                    )}

                  <div className="rounded-xl bg-[#F7F8F9] p-3.5">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={waiverChecked}
                        onChange={(e) => setWaiverChecked(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#131517]"
                      />
                      <span className="text-[12px] leading-snug text-[#131517]">
                        <strong className="inline-flex items-center gap-1 font-medium">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                          [필수] 스포츠 안전 면책 및 노쇼 정책 동의
                        </strong>
                        <button
                          type="button"
                          onClick={() => setShowWaiverFull((v) => !v)}
                          className="ml-1.5 text-[11px] text-[#696D73] underline"
                        >
                          {showWaiverFull ? "접기" : "전문 보기"}
                        </button>
                      </span>
                    </label>
                    {showWaiverFull && (
                      <pre className="mt-2.5 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-xl border border-black/[0.06] bg-white p-2.5 font-sans text-[11px] leading-relaxed text-[#696D73]">
                        {session.waiverText}
                      </pre>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={applying}
                    className="w-full rounded-xl bg-[#131517] py-3 text-[14px] font-medium text-white shadow-sm transition hover:bg-[#2C2F33] disabled:opacity-60"
                  >
                    {applying
                      ? "신청 처리 중..."
                      : isLiveMode && !isAuthenticated
                        ? "5초 로그인 후 바로 신청"
                        : counts.spotsLeft === 0
                          ? "대기자 등록하기"
                          : "원클릭 신청 완료"}
                  </button>

                  <p className="text-center text-[11px] text-[#959AA1]">
                    {isLiveMode && !isAuthenticated
                      ? "로그인 없이 둘러보는 중 · 신청 버튼 클릭 시 5초 로그인"
                      : `신청자: ${currentUser.displayName} (출석률 ${currentUser.attendanceRate}%)`}
                  </p>
                </form>
              )}
            </div>
          </div>

          {/* 1-Tap Member Fast RSVP Banner for Members-Only Flash Events */}
          {!myReg && session.visibility === "members_only" && parentSession && (
            <div className="rounded-2xl border border-black/[0.08] bg-white p-4">
              {isParentMember ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#131517]">
                      <Zap className="h-4 w-4 text-amber-500" /> 정기 코스 확정 멤버 확인 완료
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#696D73]">
                      기존 면책 동의·비상연락처를 그대로 이어받아 1초 만에 바로 참석할 수 있어요.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={applying}
                    onClick={handleOneTapMemberFlash}
                    className="shrink-0 rounded-xl bg-[#131517] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#2C2F33] disabled:opacity-60"
                  >
                    {applying ? "처리 중..." : "⚡ 1초 원탭 참석"}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#131517]">
                      <Lock className="h-4 w-4 text-[#696D73]" /> 본 정기 코스/크루 멤버 전용 번개입니다
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#696D73]">
                      먼저 상위 정기 코스({parentSession.title})에 참여 확정되면 1초 만에 참석할 수 있습니다.
                    </p>
                  </div>
                  <Link
                    href={`/s/${parentSession.slug}`}
                    className="shrink-0 rounded-xl bg-black/[0.06] px-4 py-2 text-[12px] font-semibold text-[#131517] hover:bg-black/[0.1]"
                  >
                    본 코스 가입하기
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* REGULAR COURSE BOX: WEEKLY CURRICULUM & SCHEDULE + FLASH SUB-EVENTS */}
          {session.scheduleType === "regular" && (
            <div className="space-y-4">
              {/* Weekly Curriculum & Occurrence Timeline Box */}
              <div className="overflow-hidden rounded-[22px] border border-black/[0.08] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] bg-[#FAFAFA] px-5 py-3.5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#131517]">
                      <Repeat className="h-3.5 w-3.5" /> 정기 코스 커리큘럼 & 회차별 일정
                    </span>
                    {session.recurrenceLabel && (
                      <p className="mt-0.5 text-[11px] text-[#696D73]">
                        {session.recurrenceLabel} · 총 {occurrences.length}회차
                      </p>
                    )}
                  </div>
                  {myReg && myEligibleOccurrences.length > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                      내 출석 {myPresentCount}/{myEligibleOccurrences.length}회
                    </span>
                  )}
                </div>

                <div className="divide-y divide-black/[0.05] p-2">
                  {occurrences.length === 0 ? (
                    <p className="p-4 text-center text-[13px] text-[#696D73]">
                      호스트가 주차별 세부 커리큘럼을 곧 등록할 예정입니다.
                    </p>
                  ) : (
                    occurrences.map((occ) => {
                      const myCheckin = myReg
                        ? sessionCheckins.find(
                            (c) =>
                              c.occurrenceId === occ.id && c.registrationId === myReg.id
                          )
                        : undefined;
                      return (
                        <div
                          key={occ.id}
                          className="flex flex-col gap-2 rounded-xl px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between hover:bg-[#FAFAFA]"
                        >
                          <div className="flex items-start gap-3">
                            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#131517] text-[11px] font-semibold text-white">
                              W{occ.weekNumber}
                            </span>
                            <div>
                              <p className="text-[13px] font-semibold text-[#131517]">
                                {occ.title}
                              </p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#696D73]">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="h-3 w-3 text-[#959AA1]" />
                                  {formatSessionDate(occ.startsAt)} {formatTimeOnly(occ.startsAt)}
                                </span>
                                {occ.locationNote && (
                                  <>
                                    <span>·</span>
                                    <span>{occ.locationNote}</span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="pl-10 sm:pl-0 shrink-0">
                            {myCheckin ? (
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                  myCheckin.status === "present"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : myCheckin.status === "absent"
                                      ? "bg-black/[0.06] text-[#474B52]"
                                      : "bg-rose-50 text-rose-700"
                                }`}
                              >
                                {myCheckin.status === "present"
                                  ? "✓ 출석 완료"
                                  : myCheckin.status === "absent"
                                    ? "사전 결석"
                                    : "✕ 노쇼"}
                              </span>
                            ) : (
                              <span className="rounded-full bg-black/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-[#696D73]">
                                예정
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Linked Flash Sub-Events (번개 모임) Box */}
              <div className="overflow-hidden rounded-[22px] border border-black/[0.08] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
                <div className="flex items-center justify-between gap-2 border-b border-black/[0.06] bg-[#FAFAFA] px-5 py-3.5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#131517]">
                      <Zap className="h-3.5 w-3.5 text-amber-500" /> 이 코스의 번개 모임 ({flashEvents.length})
                    </span>
                    <p className="mt-0.5 text-[11px] text-[#696D73]">
                      정규 일정 외에 추가로 열리는 주말 번개·회복 조깅·커피런
                    </p>
                  </div>

                  {isManager && (
                    <button
                      type="button"
                      onClick={() => setFlashModalOpen(true)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#131517] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#2C2F33]"
                    >
                      <Plus className="h-3.5 w-3.5" /> 번개 열기
                    </button>
                  )}
                </div>

                <div className="p-3 space-y-2">
                  {flashEvents.length === 0 ? (
                    <p className="py-4 text-center text-[12px] text-[#696D73]">
                      아직 예정된 번개 모임이 없습니다.
                      {isManager ? " 우측 상단 '번개 열기'로 첫 번개를 만들어 보세요!" : ""}
                    </p>
                  ) : (
                    flashEvents.map((fe) => {
                      const fCounts = getSessionCounts(fe.id);
                      const isLocked = fe.visibility === "members_only";
                      return (
                        <Link
                          key={fe.id}
                          href={`/s/${fe.slug}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-black/[0.06] bg-[#FAFAFA] p-3.5 transition hover:border-black/20 hover:bg-white"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                                  isLocked
                                    ? "bg-amber-50 text-amber-800 border border-amber-200/70"
                                    : "bg-sky-50 text-sky-700"
                                }`}
                              >
                                {isLocked ? (
                                  <>
                                    <Lock className="h-2.5 w-2.5" /> 멤버 전용 번개
                                  </>
                                ) : (
                                  <>
                                    <Globe className="h-2.5 w-2.5" /> 외부 오픈 번개
                                  </>
                                )}
                              </span>
                              <span className="text-[11px] text-[#696D73]">
                                {formatSessionDate(fe.startsAt)} {formatTimeOnly(fe.startsAt)}
                              </span>
                            </div>
                            <p className="mt-1 truncate text-[14px] font-semibold text-[#131517]">
                              {fe.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#696D73]">
                              {fe.locationName} · 참여 {fCounts.confirmed + fCounts.pending}/{fe.capacity}명
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-[#959AA1]" />
                        </Link>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* About Event Section (Exact Luma Border-Top Editorial Style) */}
          <div className="space-y-4 pt-2">
            <h2 className="border-b border-black/[0.07] pb-2 text-[13px] font-semibold text-[#696D73]">
              세션 소개
            </h2>
            <p className="whitespace-pre-line text-[15px] leading-[1.7] text-[#131517]">
              {session.description}
            </p>

            {/* Sport Specific Info Grid */}
            <div className="grid gap-2.5 pt-2 sm:grid-cols-2">
              {session.sportMeta.brandName && (
                <div className="sm:col-span-2 rounded-2xl border border-black/[0.06] bg-white p-4">
                  <p className="text-[11px] font-medium text-emerald-700">
                    브랜드 시착 스폰서
                  </p>
                  <p className="mt-0.5 text-[14px] font-semibold text-[#131517]">
                    {session.sportMeta.brandName} — {session.sportMeta.featuredProduct}
                  </p>
                </div>
              )}
              {session.sportMeta.distanceKm && (
                <div className="rounded-2xl border border-black/[0.06] bg-white p-3.5">
                  <p className="text-[11px] text-[#959AA1]">목표 거리</p>
                  <p className="mt-0.5 text-[15px] font-semibold text-[#131517]">
                    {session.sportMeta.distanceKm} km
                  </p>
                </div>
              )}
              {session.sportMeta.elevationGainM && (
                <div className="rounded-2xl border border-black/[0.06] bg-white p-3.5">
                  <p className="text-[11px] text-[#959AA1]">획득 고도</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[15px] font-semibold text-[#131517]">
                    <Mountain className="h-4 w-4 text-emerald-600" />+
                    {session.sportMeta.elevationGainM} m
                  </p>
                </div>
              )}
              {session.sportMeta.difficulty && (
                <div className="rounded-2xl border border-black/[0.06] bg-white p-3.5">
                  <p className="text-[11px] text-[#959AA1]">난이도</p>
                  <p className="mt-0.5 text-[15px] font-semibold text-[#131517]">
                    {session.sportMeta.difficulty}
                  </p>
                </div>
              )}
              {session.sportMeta.intensity && (
                <div className="rounded-2xl border border-black/[0.06] bg-white p-3.5">
                  <p className="text-[11px] text-[#959AA1]">운동 강도</p>
                  <div className="mt-1.5 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((lv) => (
                      <span
                        key={lv}
                        className={`h-2 w-6 rounded-full ${
                          lv <= (session.sportMeta.intensity ?? 3)
                            ? "bg-[#131517]"
                            : "bg-black/10"
                        }`}
                      />
                    ))}
                    <span className="ml-1.5 text-[12px] font-semibold text-[#131517]">
                      {session.sportMeta.intensity}/5
                    </span>
                  </div>
                </div>
              )}
              {session.sportMeta.routeNote && (
                <div className="sm:col-span-2 rounded-2xl border border-black/[0.06] bg-white p-3.5">
                  <p className="text-[11px] text-[#959AA1]">코스 · 진행 프로그램</p>
                  <p className="mt-0.5 text-[13px] font-medium text-[#131517]">
                    {session.sportMeta.routeNote}
                  </p>
                </div>
              )}
              {session.sportMeta.equipmentNote && (
                <div className="sm:col-span-2 rounded-2xl border border-black/[0.06] bg-white p-3.5">
                  <p className="text-[11px] text-[#959AA1]">시설 · 준비물</p>
                  <p className="mt-0.5 text-[13px] font-medium text-[#131517]">
                    {session.sportMeta.equipmentNote}
                  </p>
                </div>
              )}
              {session.sportMeta.gearChecklist &&
                session.sportMeta.gearChecklist.length > 0 && (
                  <div className="sm:col-span-2 rounded-2xl border border-black/[0.06] bg-white p-3.5">
                    <p className="text-[11px] text-[#959AA1]">필수 준비물</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {session.sportMeta.gearChecklist.map((g) => (
                        <span
                          key={g}
                          className="rounded-lg bg-[#F7F8F9] px-2.5 py-1 text-[12px] font-medium text-[#131517]"
                        >
                          ✓ {g}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
            </div>

            <p className="pt-2 text-[12px] text-[#959AA1]">
              취소·환불 규정: {session.refundPolicy}
            </p>
          </div>
        </div>
      </div>

      {passOpen && myReg && (
        <CheckinPassModal
          session={session}
          host={host}
          registration={myReg}
          onClose={() => setPassOpen(false)}
        />
      )}

      {flashModalOpen && (
        <FlashEventModal
          parentSession={session}
          onClose={() => setFlashModalOpen(false)}
        />
      )}
    </div>
  );
}
