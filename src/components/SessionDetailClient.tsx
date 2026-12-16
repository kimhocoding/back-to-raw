"use client";

import React, { useState } from "react";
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
  CreditCard,
  Sparkles,
  UserPlus,
  Navigation,
  KeyRound,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  AttributionRef,
  PILLAR_CONFIG,
  PaymentMethod,
  SCHEDULE_TYPE_CONFIG,
  SPORT_META_CONFIG,
} from "@/lib/types";
import {
  buildKakaoMapUrl,
  buildNaverMapUrl,
  calculateGuestFee,
  formatPriceLabel,
  formatPriceSubtext,
  formatSessionDate,
  formatTimeOnly,
  getStatusLabel,
  isCancelDeadlinePassed,
} from "@/lib/format";
import { CheckinPassModal } from "./CheckinPassModal";
import { FlashEventModal } from "./FlashEventModal";
import { MiniPinMap } from "./MiniPinMap";
import { getSessionCoords } from "@/lib/geo";

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; label: string; sub: string }> = [
  { id: "tosspay", label: "토스페이", sub: "1초 간편결제" },
  { id: "kakaopay", label: "카카오페이", sub: "1초 간편결제" },
  { id: "card", label: "신용·체크카드", sub: "1초 간편결제" },
  { id: "bank_transfer", label: "계좌이체", sub: "호스트 입금 확인" },
];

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
    getWaitlistPosition,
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

  // Derived-state pattern (zero set-state-in-effect lint errors)
  const [selectedOptionDraft, setSelectedOptionDraft] = useState<string | null>(null);
  const [emergencyContactDraft, setEmergencyContactDraft] = useState<string | null>(null);
  const [customAnswer, setCustomAnswer] = useState("");
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("tosspay");
  const [waiverChecked, setWaiverChecked] = useState(false);
  const [showWaiverFull, setShowWaiverFull] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [flashModalOpen, setFlashModalOpen] = useState(false);
  const [applying, setApplying] = useState(false);

  const selectedOption =
    selectedOptionDraft && options.includes(selectedOptionDraft)
      ? selectedOptionDraft
      : options[0];
  const emergencyContact = emergencyContactDraft ?? currentUser.emergencyContact;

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
  const waitlistPos = myReg ? getWaitlistPosition(myReg.id) : undefined;
  const myStatusInfo = myReg
    ? getStatusLabel(myReg.status, session, waitlistPos)
    : null;

  const feeInfo = calculateGuestFee(
    session.pricingType,
    session.priceKrw,
    attributionRef,
    session.feePayer ?? "guest"
  );
  const needsPaymentMethod =
    session.pricingType === "paid" || session.pricingType === "deposit";
  const requiresInviteCode = Boolean(session.hasInviteCode) && !isStaff;
  const cancelDeadlinePassed = myReg
    ? isCancelDeadlinePassed(session, myReg.status)
    : false;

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

  const isBeginnerFriendly =
    session.sportMeta.difficulty === "입문" ||
    session.sportMeta.difficulty === "초중급" ||
    options.some((o) => o.includes("입문") || o.includes("크루즈") || o.includes("일반"));

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    showToast("세션 링크가 복사되었습니다. 카톡·인스타 공유 시 미리보기 카드가 표시됩니다.", "dark");
  };

  const handleInviteFriend = () => {
    const shareUrl = `${window.location.origin}/s/${session.slug}?ref=host`;
    const ctaLine =
      session.pricingType === "paid"
        ? `👉 공유 링크 신청 (공유 우대 5%): ${shareUrl}`
        : `👉 5초 만에 참여 신청: ${shareUrl}`;
    const inviteText = `[Back to Raw] 같이 뛸래요? 🔥\n${session.title}\n📅 ${formatSessionDate(
      session.startsAt
    )} · 📍 ${session.locationName}\n${ctaLine}`;
    navigator.clipboard?.writeText(inviteText);
    showToast("친구 초대 문구와 공유 링크가 복사되었습니다! 카톡에 바로 붙여넣으세요.", "volt");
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
    if (requiresInviteCode && !inviteCodeInput.trim()) {
      showToast("호스트에게 받은 초대 코드를 입력해 주세요.", "error");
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
        paymentMethod: needsPaymentMethod ? paymentMethod : "none",
        inviteCode: inviteCodeInput.trim(),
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
        paymentMethod: "none",
      });
    } finally {
      setApplying(false);
    }
  };

  const scrollToRegistration = () => {
    document
      .getElementById("registration-card")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const secondaryBadge = session.isSponsored
    ? { label: "BRAND SPONSOR", cls: "bg-[#111315] text-[#C8FF00]" }
    : counts.spotsLeft <= 4 && counts.spotsLeft > 0
      ? { label: `잔여 ${counts.spotsLeft}석`, cls: "bg-[#FF4D2A] text-white" }
      : session.visibility === "members_only"
        ? { label: "멤버 전용", cls: "bg-amber-50 text-amber-800" }
        : session.approvalRequired
          ? { label: "호스트 승인제", cls: "bg-black/[0.05] text-[#474B52]" }
          : session.scheduleType === "regular"
            ? { label: schedule.badge, cls: "bg-black/[0.05] text-[#474B52]" }
            : null;
  const sessionCoords = getSessionCoords(session);

  const badgeRow = (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${pillar.pillClass}`}>
        {pillar.label} · {sport.label}
      </span>
      {secondaryBadge && (
        <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${secondaryBadge.cls}`}>
          {secondaryBadge.label}
        </span>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-20 sm:px-6 md:pb-8">
      {/* Parent Course Banner for Linked Flash Sub-Events */}
      {parentSession && (
        <Link
          href={`/s/${parentSession.slug}`}
          className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/75 px-4 py-3 transition hover:bg-amber-50"
        >
          <div className="flex items-center gap-2 text-[13px]">
            <Zap className="h-4 w-4 shrink-0 text-amber-600" />
            <span className="font-semibold text-amber-950">{parentSession.title}</span>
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
              참여자 관리 ({occupied}/{session.capacity})
            </Link>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[12px] font-medium text-[#131517] hover:border-black/20"
          >
            <Share2 className="h-3.5 w-3.5" /> 공유
          </button>
        </div>
      </div>

      {/* MOBILE FIRST-SCREEN HEADER (Compact title + 16:10 cover + CTA, zero duplicate date/location) */}
      <div className="mb-5 space-y-3 lg:hidden">
        {badgeRow}
        <h1 className="font-display text-[26px] font-extrabold leading-[1.2] tracking-[-0.03em] text-[#111315]">
          {session.title}
        </h1>
        <p className="break-keep text-[14px] text-[#696D73]">{session.subtitle}</p>
        <div className="overflow-hidden rounded-[20px] border border-black/[0.07] bg-white shadow-sm">
          <div className="aspect-[16/10] w-full bg-[#F3F4F6]">
            <img
              src={session.posterUrl}
              alt={session.title}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
        {!myReg && (
          <button
            type="button"
            onClick={scrollToRegistration}
            className="w-full rounded-xl bg-[#131517] py-3 text-[14px] font-semibold text-white shadow-sm"
          >
            {formatPriceLabel(session.pricingType, session.priceKrw)} · 지금 신청하기
          </button>
        )}
      </div>

      {/* EXACT LUMA 2-COLUMN EVENT DETAIL LAYOUT */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT STICKY COLUMN (Desktop Poster + Hosted By + Going) */}
        <div className="min-w-0 order-2 lg:order-1 lg:col-span-5">
          <div className="lg:sticky lg:top-20 space-y-5">
            {/* 1:1 Crisp Square Poster (Desktop) */}
            <div className="hidden lg:block overflow-hidden rounded-[22px] border border-black/[0.07] bg-white shadow-[0_14px_34px_-16px_rgba(0,0,0,0.18)]">
              <div className="aspect-square w-full bg-[#F3F4F6]">
                <img
                  src={session.posterUrl}
                  alt={session.title}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Hosted By */}
            {host && (
              <div className="space-y-2.5">
                <p className="border-b border-black/[0.07] pb-2 text-[12px] font-medium text-[#696D73]">
                  호스트
                </p>
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href={`/@${host.handle}`}
                    className="flex items-center gap-2.5 group min-w-0"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#131517] text-[12px] font-semibold text-white">
                      {host.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 truncate text-[14px] font-semibold text-[#131517] group-hover:underline">
                        {host.name}
                        {host.isVerified && (
                          <BadgeCheck className="h-4 w-4 shrink-0 text-[#3B82F6]" />
                        )}
                      </p>
                      <p className="text-[12px] text-[#696D73]">
                        누적 {host.totalSessionsHosted}회 · 출석률 {host.avgAttendanceRate}%
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void toggleFollowHost(host.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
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

            {/* Going / Participant Count (Honest, Zero Hardcoded Fake Names) */}
            <div className="space-y-2.5">
              <p className="border-b border-black/[0.07] pb-2 text-[12px] font-medium text-[#696D73]">
                참여 현황 · {occupied}/{session.capacity}명
              </p>
              {occupied === 0 ? (
                <p className="text-[13px] font-medium text-[#696D73]">
                  첫 번째 참여자가 되어보세요.
                </p>
              ) : (
                <div className="flex items-center gap-2.5">
                  <div className="flex -space-x-2">
                    {["#131517", "#6366F1", "#F97316", "#10B981", "#EC4899"]
                      .slice(0, Math.min(occupied, 5))
                      .map((bg) => (
                        <span
                          key={bg}
                          className="h-7 w-7 rounded-full border-2 border-white"
                          style={{ backgroundColor: bg }}
                        />
                      ))}
                  </div>
                  <span className="text-[12px] text-[#696D73]">
                    현재 <strong className="text-[#131517]">{occupied}명</strong>이 참여 중입니다
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="min-w-0 order-1 lg:order-2 lg:col-span-7 space-y-6">
          {/* Desktop Category Pills + Title */}
          <div className="hidden lg:block">
            {badgeRow}
            <h1 className="mt-2.5 font-display text-[34px] font-extrabold leading-[1.16] tracking-[-0.035em] text-[#111315]">
              {session.title}
            </h1>
            <p className="mt-2 break-keep text-[15px] text-[#696D73]">{session.subtitle}</p>
          </div>

          {/* Restrained Inline Barrier-Relief Meta Line (Zero Box) */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-y border-black/[0.06] py-2.5 text-[12px] text-[#696D73]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#111315]">
              <Sparkles className="h-3.5 w-3.5 text-[#FF4D2A]" />
              혼자 참여 환영
            </span>
            {isBeginnerFriendly && (
              <>
                <span className="text-black/20">·</span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  초보자 가이드 포함
                </span>
              </>
            )}
            <span className="text-black/20">·</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#696D73]" />
              안전 면책 · 출석 신뢰 운영
            </span>
          </div>

          {/* Unified Key Info Block: When + Where (Mobile-safe flex-col) + Host Notice */}
          <div className="divide-y divide-black/[0.06] border-b border-black/[0.06] pb-5">
            {/* Row 1: Date & Time */}
            <div className="flex items-center gap-3.5 pb-4">
              <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-black/[0.08] bg-white">
                <span className="w-full bg-black/[0.05] py-0.5 text-center text-[9px] font-semibold text-[#696D73]">
                  {monthLabel}
                </span>
                <span className="text-[14px] font-semibold leading-tight text-[#131517]">
                  {dayNum}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-[#131517]">
                  {formatSessionDate(session.startsAt)}
                </p>
                <p className="text-[13px] text-[#696D73]">
                  {formatTimeOnly(session.startsAt)} 시작 · 약 {session.durationMin}분 소요
                  {session.recurrenceLabel ? ` · ${session.recurrenceLabel}` : ""}
                </p>
              </div>
            </div>

            {/* Row 2: Meeting Point Pin (Mobile 1-line title + map buttons below) */}
            <div className="pt-4 space-y-2.5">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/[0.08] bg-white text-[#131517]">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p
                      data-testid="meeting-location-name"
                      className="text-[14px] font-semibold leading-snug text-[#131517]"
                    >
                      {session.locationName}
                    </p>
                    <p className="text-[12px] text-[#696D73]">
                      {session.region} · {isConfirmed || isStaff ? "상세 집결지 해제됨" : "대표 집결지 핀"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 pl-14 sm:pl-0">
                  <a
                    href={buildNaverMapUrl(session.locationName, session.region)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[11px] font-medium text-[#131517] transition hover:border-black/25"
                  >
                    <Navigation className="h-3 w-3 text-emerald-600" /> 네이버지도
                  </a>
                  <a
                    href={buildKakaoMapUrl(session.locationName, session.region)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[11px] font-medium text-[#131517] transition hover:border-black/25"
                  >
                    <MapPin className="h-3 w-3 text-amber-600" /> 카카오맵
                  </a>
                </div>
              </div>

              {(isConfirmed || isStaff) && session.exactMeetingNote ? (
                <p className="pl-14 text-[12px] text-[#111315]">
                  <span className="font-semibold">상세 집결 안내: </span>
                  {session.exactMeetingNote}
                </p>
              ) : (
                <p className="pl-14 text-[11px] text-[#8B9098]">
                  세부 집결지와 오픈채팅 링크는 참여 확정 즉시 안전하게 공개됩니다.
                </p>
              )}

              {/* Compact 180px Interactive Mini Pin Map */}
              <div className="pt-1">
                <MiniPinMap
                  lat={sessionCoords.lat}
                  lng={sessionCoords.lng}
                  label={session.locationName}
                />
              </div>
            </div>

            {/* Row 3: Host Announcement (clean inline accent bar, zero floating box) */}
            {session.hostAnnouncement && (
              <div className="pt-4">
                <div className="flex items-start gap-2.5 border-l-2 border-[#FF4D2A] pl-3">
                  <Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF4D2A]" />
                  <div className="text-[13px]">
                    <span className="font-semibold text-[#111315]">호스트 공지 · </span>
                    <span className="text-[#474B52]">{session.hostAnnouncement}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* REGISTRATION CARD */}
          <div
            id="registration-card"
            className="overflow-hidden rounded-[20px] border border-black/[0.08] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.03)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] bg-[#FAFAFA] px-5 py-3">
              <span className="text-[13px] font-semibold text-[#131517]">
                {myReg ? "내 등록 현황" : "참여 신청"}
              </span>
              <span className="text-[13px] font-semibold text-[#131517]">
                {formatPriceLabel(session.pricingType, session.priceKrw)}
                <span className="ml-1.5 text-[11px] font-normal text-[#696D73]">
                  · {formatPriceSubtext(session.pricingType, session.feePayer)}
                </span>
              </span>
            </div>

            <div className="p-5">
              {myReg && myStatusInfo ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-2xl bg-[#F7F8F9] p-4">
                    <div>
                      <p className="flex items-center gap-1.5 text-[15px] font-semibold text-[#131517]">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        {myStatusInfo.label}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#696D73]">
                        선택 옵션: {myReg.selectedOption}
                        {myReg.feeRatePct ? ` · 플랫폼 수수료 ${myReg.feeRatePct}%` : ""}
                      </p>
                    </div>
                    <span className="rounded-lg bg-white px-3 py-1.5 font-mono text-[12px] font-semibold text-[#131517] shadow-sm border border-black/[0.06]">
                      {myReg.checkinCode}
                    </span>
                  </div>

                  {myReg.status === "waitlisted" && (
                    <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-[12px] text-sky-900">
                      현재 <strong>대기 {waitlistPos ?? 1}번</strong>입니다. 앞 순번 취소 시 자동으로 승격되며,{" "}
                      {session.pricingType === "paid" || session.pricingType === "deposit"
                        ? "결제·입금 확인 후 최종 확정됩니다."
                        : session.approvalRequired
                          ? "호스트 승인 후 최종 확정됩니다."
                          : "즉시 참여 확정됩니다."}
                    </div>
                  )}

                  {myReg.status === "pending_payment" &&
                    session.approvalRequired &&
                    (session.pricingType === "free" || session.pricingType === "sponsor") && (
                      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-[12px] text-amber-900">
                        호스트 승인 대기 중입니다. 승인 완료 시 오픈채팅 링크와 체크인 패스가 즉시 열립니다.
                      </div>
                    )}

                  {myReg.status === "pending_payment" &&
                    (session.pricingType === "paid" || session.pricingType === "deposit") &&
                    session.bankAccountNotice && (
                      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                        <p className="text-[12px] font-semibold text-amber-900">
                          아래 계좌로 입금하시면 호스트가 1클릭 확정해 드립니다
                        </p>
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 font-mono text-[12px] border border-amber-200/70">
                          <span className="truncate">{session.bankAccountNotice}</span>
                          <button
                            type="button"
                            onClick={handleCopyAccount}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#131517] px-2.5 py-1 text-[11px] font-medium text-white"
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
                      {session.exactMeetingNote && (
                        <p className="text-[13px] text-[#131517]">
                          <strong>상세 집결:</strong> {session.exactMeetingNote}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {session.openchatUrl && (
                          <a
                            href={session.openchatUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
                          >
                            오픈채팅 입장 <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setPassOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.1] bg-white px-4 py-2 text-[12px] font-medium text-[#131517]"
                        >
                          <Ticket className="h-3.5 w-3.5" /> 체크인 패스 보기
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl bg-[#F7F8F9] px-3.5 py-2.5 text-[12px] text-[#696D73]">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      확정자 전용 오픈채팅 링크와 상세 집결지는 확정 시 자동 공개됩니다.
                    </div>
                  )}

                  {/* P1 #5: Post-registration 1-second Friend Invite CTA */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3">
                    <button
                      type="button"
                      onClick={handleInviteFriend}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-black/[0.05] px-3.5 py-2 text-[12px] font-semibold text-[#131517] hover:bg-black/[0.1]"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      {session.pricingType === "paid"
                        ? "친구 1초 초대하기 (공유 우대 5%)"
                        : "친구 1초 초대하기"}
                    </button>

                    {cancelDeadlinePassed ? (
                      <span className="text-[11px] font-medium text-[#959AA1]">
                        취소 마감 (시작 {session.cancelDeadlineHours}시간 전 · 호스트 문의)
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void cancelMyRegistration(myReg.id)}
                        className="text-[12px] font-medium text-[#959AA1] hover:text-rose-600"
                      >
                        신청 취소하기
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleApply} className="divide-y divide-black/[0.06]">
                  {/* 1. Option / Pace Selection */}
                  <div className="pb-4">
                    <label className="mb-2 block text-[12px] font-medium text-[#696D73]">
                      참여 그룹 / 옵션 선택
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSelectedOptionDraft(opt)}
                          className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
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

                  {/* 2. Inputs (Invite Code / Custom Question / Emergency Contact) */}
                  <div className="py-4 space-y-3.5">
                    {requiresInviteCode && (
                      <div>
                        <label className="mb-1.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#131517]">
                          <KeyRound className="h-3.5 w-3.5 text-[#696D73]" />
                          프라이빗 초대 코드 *
                        </label>
                        <input
                          type="text"
                          required
                          value={inviteCodeInput}
                          onChange={(e) => setInviteCodeInput(e.target.value)}
                          placeholder="호스트에게 받은 초대 코드를 입력하세요"
                          className="w-full rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3.5 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
                        />
                      </div>
                    )}

                    {session.customQuestionLabel && (
                      <div>
                        <label className="mb-1.5 block text-[12px] font-medium text-[#696D73]">
                          {session.customQuestionLabel}
                        </label>
                        <input
                          type="text"
                          value={customAnswer}
                          onChange={(e) => setCustomAnswer(e.target.value)}
                          placeholder="간단히 입력해 주세요"
                          className="w-full rounded-xl border border-black/[0.09] bg-[#FAFAFA] px-3.5 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
                        />
                      </div>
                    )}

                    <div>
                      <label className="mb-1.5 block text-[12px] font-medium text-[#696D73]">
                        비상연락처 (안전 사고 대비 · 호스트에게만 공개)
                      </label>
                      <input
                        type="tel"
                        required
                        value={emergencyContact}
                        onChange={(e) => setEmergencyContactDraft(e.target.value)}
                        placeholder="010-1234-5678"
                        className="w-full rounded-xl border border-black/[0.09] bg-[#FAFAFA] px-3.5 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* 3. Transparent Payment / Deposit Breakdown (Flat, Zero Box-in-Box) */}
                  {session.pricingType === "paid" && session.priceKrw > 0 && (
                    <div className="py-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#111315]">
                          <CreditCard className="h-3.5 w-3.5 text-[#5C6066]" /> 투명 결제 내역
                        </span>
                        {feeInfo.feePayer === "host" ? (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            수수료 호스트 부담 · 추가 0원
                          </span>
                        ) : (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              feeInfo.feeRatePct === 5
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-black/[0.05] text-[#474B52]"
                            }`}
                          >
                            {feeInfo.feeRatePct === 5
                              ? "공유 링크 우대 5%"
                              : "플랫폼 탐색 9%"}
                          </span>
                        )}
                      </div>

                      {feeInfo.feePayer === "host" ? (
                        <div className="space-y-1.5 text-[12px]">
                          <p className="text-[12px] font-medium text-emerald-800">
                            표시가 그대로 결제 (플랫폼 수수료 호스트 부담 · 추가 0원)
                          </p>
                          <div className="flex justify-between border-t border-black/[0.06] pt-2 font-display text-[15px] font-extrabold text-[#111315]">
                            <span>총 결제 금액</span>
                            <span>{feeInfo.totalKrw.toLocaleString("ko-KR")}원</span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5 text-[12px]">
                          <div className="flex justify-between text-[#474B52]">
                            <span>참가비 (호스트 전액 정산)</span>
                            <span className="font-medium text-[#111315]">
                              {feeInfo.basePriceKrw.toLocaleString("ko-KR")}원
                            </span>
                          </div>
                          <div className="flex justify-between text-[#5C6066]">
                            <span>{feeInfo.feeLabel}</span>
                            <span>+{feeInfo.platformFeeKrw.toLocaleString("ko-KR")}원</span>
                          </div>
                          <div className="flex justify-between border-t border-black/[0.06] pt-2 font-display text-[15px] font-extrabold text-[#111315]">
                            <span>총 결제 금액</span>
                            <span>{feeInfo.totalKrw.toLocaleString("ko-KR")}원</span>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        {PAYMENT_OPTIONS.map((pm) => (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => setPaymentMethod(pm.id)}
                            className={`rounded-xl border px-3 py-2 text-left transition ${
                              paymentMethod === pm.id
                                ? "border-[#131517] bg-[#FAFAFA]"
                                : "border-black/[0.08] bg-white hover:border-black/20"
                            }`}
                          >
                            <p className="text-[12px] font-semibold text-[#131517]">{pm.label}</p>
                            <p className="text-[10px] text-[#696D73]">{pm.sub}</p>
                          </button>
                        ))}
                      </div>

                      <p className="text-[11px] text-[#959AA1]">
                        1초 간편결제 · 자동 안전 면책 · 대기자 자동 승격 · 디지털 체크인 티켓 포함
                      </p>
                    </div>
                  )}

                  {session.pricingType === "deposit" && session.priceKrw > 0 && (
                    <div className="py-4 space-y-3">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-semibold text-emerald-800">
                          참가비 0원 · 노쇼 방지 보증금
                        </span>
                        <span className="font-semibold text-[#131517]">
                          {session.priceKrw.toLocaleString("ko-KR")}원 (출석 시 100% 환급)
                        </span>
                      </div>
                      <p className="text-[11px] text-[#696D73]">
                        현장 출석 체크 즉시 보증금 전액이 자동 환급되며, 별도의 플랫폼 수수료가 없습니다.
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {PAYMENT_OPTIONS.map((pm) => (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => setPaymentMethod(pm.id)}
                            className={`rounded-xl border px-3 py-2 text-left transition ${
                              paymentMethod === pm.id
                                ? "border-[#131517] bg-[#FAFAFA]"
                                : "border-black/[0.08] bg-white hover:border-black/20"
                            }`}
                          >
                            <p className="text-[12px] font-semibold text-[#131517]">{pm.label}</p>
                            <p className="text-[10px] text-[#696D73]">{pm.sub}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 4. Safety Waiver & Primary 1-Click CTA (Flat, Zero Box-in-Box) */}
                  <div className="pt-4 space-y-4">
                    <div>
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={waiverChecked}
                          onChange={(e) => setWaiverChecked(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded accent-[#131517]"
                        />
                        <span className="text-[12px] leading-snug text-[#474B52]">
                          <strong className="font-semibold text-[#131517]">
                            [필수] 안전 면책 동의서(Waiver)
                          </strong>{" "}
                          및 노쇼·취소 정책에 동의합니다.{" "}
                          <button
                            type="button"
                            onClick={() => setShowWaiverFull((v) => !v)}
                            className="underline text-[#696D73]"
                          >
                            {showWaiverFull ? "접기" : "전문 보기"}
                          </button>
                        </span>
                      </label>
                      {showWaiverFull && (
                        <pre className="mt-2.5 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-xl bg-[#FAFAFA] p-3 font-sans text-[11px] leading-relaxed text-[#696D73]">
                          {session.waiverText}
                        </pre>
                      )}
                    </div>

                    {isLiveMode && !isAuthenticated ? (
                      <button
                        type="button"
                        onClick={() =>
                          openAuthModal("5초 로그인 후 바로 세션 신청을 완료할 수 있습니다.")
                        }
                        className="w-full rounded-xl bg-[#131517] py-3 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#2C2F33]"
                      >
                        5초 로그인 후 바로 신청
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={applying}
                        className="w-full rounded-xl bg-[#131517] py-3 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#2C2F33] disabled:opacity-60"
                      >
                        {applying
                          ? "신청 처리 중..."
                          : counts.spotsLeft === 0
                            ? "대기자 등록하기"
                            : session.pricingType === "paid" && feeInfo.totalKrw > 0
                              ? `${feeInfo.totalKrw.toLocaleString("ko-KR")}원 ${
                                  paymentMethod === "bank_transfer" ? "계좌이체 신청" : "1초 간편결제 신청"
                                }`
                              : session.pricingType === "deposit"
                                ? `보증금 ${session.priceKrw.toLocaleString("ko-KR")}원 신청 (출석 시 환급)`
                                : "원클릭 신청 완료"}
                      </button>
                    )}

                    <p className="text-center text-[11px] text-[#959AA1]">
                      {isLiveMode && !isAuthenticated
                        ? "로그인 없이 둘러보는 중 · 버튼 클릭 시 5초 로그인"
                        : `신청자: ${currentUser.displayName} (출석률 ${currentUser.attendanceRate}%)`}
                    </p>
                  </div>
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
                                  {formatSessionDate(occ.startsAt)}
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
                                {formatSessionDate(fe.startsAt)}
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

          {/* About Event Section */}
          <div className="space-y-4 pt-2">
            <h2 className="border-b border-black/[0.07] pb-2 text-[13px] font-semibold text-[#696D73]">
              세션 소개
            </h2>
            <p className="whitespace-pre-line break-keep text-[15px] leading-[1.7] text-[#131517]">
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
              {session.cancelDeadlineHours
                ? ` (시작 ${session.cancelDeadlineHours}시간 전 취소 마감)`
                : ""}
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
