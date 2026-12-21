"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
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
  UserPlus,
  Navigation,
  Receipt,
  Award,
  Star,
  Users,
  Clock,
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
  formatDurationKo,
  formatPriceLabel,
  formatPriceSubtext,
  formatSessionDate,
  formatTimeOnly,
  getEffectiveSessionStart,
  getStatusLabel,
  isCancelDeadlinePassed,
} from "@/lib/format";
import { CheckinPassModal } from "./CheckinPassModal";
import { FlashEventModal } from "./FlashEventModal";
import { MiniPinMap } from "./MiniPinMap";
import { getSessionCoords } from "@/lib/geo";
import { getTossClientKey, isTossTestMode } from "@/lib/payments";
import { usePgStatus } from "@/lib/usePgStatus";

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
    loadingLive,
    isLiveMode,
    isAuthenticated,
    openAuthModal,
    currentUser,
    registrations,
    reviews,
    followedHostIds,
    crewMembers,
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
    addReview,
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

  const ticketTiers = session?.ticketTiers ?? [];
  const hasTicketTiers = ticketTiers.length > 0;
  const hasPaceGroups = (session?.sportMeta.paceGroups?.length ?? 0) > 0;
  const hasSelectableOptions = hasTicketTiers || hasPaceGroups;
  const options = hasTicketTiers
    ? ticketTiers.map((t) => t.name)
    : hasPaceGroups
      ? session!.sportMeta.paceGroups!
      : ["일반 참여"];

  // Derived-state pattern (zero set-state-in-effect lint errors)
  const [selectedOptionDraft, setSelectedOptionDraft] = useState<string | null>(null);
  const [emergencyContactDraft, setEmergencyContactDraft] = useState<string | null>(null);
  const [customAnswer, setCustomAnswer] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("tosspay");
  const [waiverChecked, setWaiverChecked] = useState(false);
  const [showWaiverFull, setShowWaiverFull] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [flashModalOpen, setFlashModalOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [mountNowMs] = useState<number>(() => Date.now());
  const { pgActive, pgReviewBypass, pgEnabledByEnv } = usePgStatus();

  const selectedOption =
    selectedOptionDraft && options.includes(selectedOptionDraft)
      ? selectedOptionDraft
      : options[0];
  const emergencyContact = emergencyContactDraft ?? currentUser.emergencyContact;

  if (!session || !counts) {
    if (isLiveMode && loadingLive) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-20 text-center">
          <p className="text-[14px] font-medium text-[#5A5D62]">
            세션 정보를 불러오는 중...
          </p>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-xl font-bold text-[#0E0F10]">
          세션을 찾을 수 없습니다.
        </h1>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E8451E]"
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

  const selectedTier = hasTicketTiers
    ? ticketTiers.find((t) => t.name === selectedOption) ?? ticketTiers[0]
    : undefined;
  const activeBasePriceKrw = selectedTier
    ? selectedTier.priceKrw
    : session.priceKrw;

  const feeInfo = calculateGuestFee(
    session.pricingType,
    activeBasePriceKrw,
    attributionRef,
    "guest"
  );
  const needsPaymentMethod =
    session.pricingType === "paid" || session.pricingType === "deposit";
  const isPaidOrDeposit = needsPaymentMethod && activeBasePriceKrw > 0;
  const isPgBlocked = isPaidOrDeposit && !pgActive;
  const isPgReviewPreview =
    isPaidOrDeposit && pgActive && !pgEnabledByEnv && pgReviewBypass;
  const cancelDeadlinePassed = myReg
    ? isCancelDeadlinePassed(session, myReg.status)
    : false;
  const classDetails = session.classDetails ?? {};
  const classReviews = reviews.filter(
    (r) => r.sessionId === session.id || (host && r.hostId === host.id)
  );
  const headerPriceText =
    hasTicketTiers && session.pricingType === "paid"
      ? `${activeBasePriceKrw.toLocaleString("ko-KR")}원`
      : formatPriceLabel(session.pricingType, activeBasePriceKrw);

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
  const isActiveCrewMember = crewMembers.some(
    (m) =>
      m.hostId === session.hostId &&
      m.userId === currentUser.id &&
      m.status === "active"
  );
  const isMembersOnlyBlocked =
    session.visibility === "members_only" &&
    !myReg &&
    !isStaff &&
    !isActiveCrewMember &&
    !isParentMember;

  const myEligibleOccurrences = myReg
    ? occurrences.filter((o) => o.startsAt >= myReg.createdAt)
    : occurrences;
  const myPresentCount = myReg
    ? sessionCheckins.filter(
        (c) => c.registrationId === myReg.id && c.status === "present"
      ).length
    : 0;
  const hasAttendedThisClass = Boolean(
    myReg?.status === "attended" ||
      (myReg && myPresentCount > 0) ||
      registrations.some(
        (r) =>
          r.userId === currentUser.id &&
          r.status === "attended" &&
          r.sessionId === session.id
      )
  );

  const effectiveStartsAt = getEffectiveSessionStart(session, mountNowMs);
  const startDateObj = new Date(effectiveStartsAt);
  const monthLabel = `${startDateObj.getMonth() + 1}월`;
  const dayNum = startDateObj.getDate();

  const hasMultiOccurrences =
    session.scheduleType === "regular" || occurrences.length > 0;
  const hasDayTimeline =
    !hasMultiOccurrences &&
    Boolean(classDetails.timeline && classDetails.timeline.length > 0);
  const hasStructuredItems = Boolean(
    (classDetails.includedItems && classDetails.includedItems.length > 0) ||
      (classDetails.bringItems && classDetails.bringItems.length > 0)
  );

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
        ? `👉 공유 링크 신청 (공유 우대 7%): ${shareUrl}`
        : `👉 5초 만에 참여 신청: ${shareUrl}`;
    const inviteText = `[Back to Raw] 같이 뛸래요? 🔥\n${session.title}\n📅 ${formatSessionDate(
      effectiveStartsAt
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
    if (isPgBlocked) {
      showToast("유료 및 보증금 결제 기능은 PG 심사 완료 후 정식 오픈됩니다.", "dark");
      return;
    }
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
      const shouldUseTossPg =
        isLiveMode &&
        needsPaymentMethod &&
        activeBasePriceKrw > 0 &&
        counts.spotsLeft > 0 &&
        paymentMethod !== "bank_transfer";

      if (shouldUseTossPg) {
        const prepRes = await fetch("/api/payments/prepare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: session.id,
            selectedOption,
            customAnswer,
            emergencyContact,
            refType: attributionRef,
            paymentMethod,
            inviteCode: "",
            pgReview: pgReviewBypass,
          }),
        });
        const prep = (await prepRes.json().catch(() => ({}))) as {
          ok?: boolean;
          waitlistedOnly?: boolean;
          message?: string;
          orderId?: string;
          orderName?: string;
          amount?: number;
          customerName?: string;
          customerEmail?: string;
          customerKey?: string;
        };

        if (!prepRes.ok || !prep.ok || !prep.orderId || !prep.amount || !prep.customerKey) {
          showToast(prep.message || "결제 준비에 실패했습니다.", "error");
          return;
        }

        const { loadTossPayments } = await import("@tosspayments/tosspayments-sdk");
        const tossPayments = await loadTossPayments(getTossClientKey());
        const payment = tossPayments.payment({ customerKey: prep.customerKey });
        const origin = window.location.origin;

        await payment.requestPayment({
          method: "CARD",
          amount: {
            currency: "KRW",
            value: prep.amount,
          },
          orderId: prep.orderId,
          orderName: prep.orderName || session.title,
          successUrl: `${origin}/payments/success`,
          failUrl: `${origin}/payments/fail?slug=${encodeURIComponent(session.slug)}`,
          customerEmail: prep.customerEmail || undefined,
          customerName: prep.customerName || currentUser.displayName,
          card:
            paymentMethod === "tosspay"
              ? { flowMode: "DIRECT", easyPay: "TOSSPAY" }
              : paymentMethod === "kakaopay"
                ? { flowMode: "DIRECT", easyPay: "KAKAOPAY" }
                : { flowMode: "DEFAULT" },
        });
        return;
      }

      await applyToSession({
        sessionId: session.id,
        selectedOption,
        customAnswer,
        emergencyContact,
        refType: attributionRef,
        paymentMethod: needsPaymentMethod ? paymentMethod : "none",
        inviteCode: "",
      });
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      const message =
        err instanceof Error ? err.message : "결제창을 여는 중 오류가 발생했습니다.";
      if (code.includes("USER_CANCEL") || message.includes("취소")) {
        showToast("결제가 취소되었습니다.", "dark");
      } else {
        showToast(message, "error");
      }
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

  const handleSubmitClassReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim() || !host) return;
    await addReview(session.id, host.id, reviewRating, reviewText);
    setReviewText("");
  };

  const secondaryBadge = session.isSponsored
    ? { label: "BRAND SPONSOR", cls: "bg-[#0E0F10] text-white border-[#0E0F10]" }
    : counts.spotsLeft <= 4 && counts.spotsLeft > 0
      ? { label: `잔여 ${counts.spotsLeft}석`, cls: "border-[#E8451E]/30 bg-[#E8451E]/[0.08] text-[#E8451E]" }
      : session.approvalRequired
        ? { label: "호스트 승인제", cls: "border-[#DCDAD3] bg-white text-[#5A5D62]" }
        : null;
  const sessionCoords = getSessionCoords(session);
  const fillPercent = Math.min(
    100,
    Math.round((occupied / Math.max(session.capacity, 1)) * 100)
  );
  const isUrgentSpots = counts.spotsLeft > 0 && counts.spotsLeft <= 4;

  const badgeRow = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2 py-0.5 font-grotesk text-[11px] font-semibold tracking-[0.03em] text-[#0E0F10]">
        <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
        {pillar.label}
      </span>
      {session.visibility === "members_only" && (
        <span
          data-testid="members-only-badge"
          className="rounded-[4px] border border-[#0E0F10] bg-[#0E0F10] px-2 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.03em] text-white"
        >
          정회원 전용
        </span>
      )}
      <span className="font-grotesk text-[11.5px] font-semibold tracking-[0.02em] text-[#5A5D62]">
        {sport.label}
      </span>
      {session.scheduleType === "regular" && (
        <>
          <span className="text-[#DCDAD3]" aria-hidden="true">·</span>
          <span className="font-grotesk text-[11.5px] font-semibold text-[#5A5D62]">
            {schedule.badge}
          </span>
        </>
      )}
      {secondaryBadge && (
        <span
          className={`rounded-[4px] border px-2 py-0.5 font-grotesk text-[11px] font-semibold tabular-nums tracking-[0.02em] ${secondaryBadge.cls}`}
        >
          {secondaryBadge.label}
        </span>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 pb-36 sm:px-6 md:pb-24 lg:pb-16">
      {/* Parent Course Banner for Linked Flash Sub-Events */}
      {parentSession && (
        <Link
          href={`/s/${parentSession.slug}`}
          className="mb-5 flex items-center justify-between gap-3 rounded-[6px] border border-[#E6E5E0] border-l-2 border-l-[#E8451E] bg-[#F5F4F0] px-4 py-3 transition-colors hover:border-[#0E0F10]"
        >
          <div className="flex items-center gap-2 text-[13px] min-w-0">
            <Zap className="h-3.5 w-3.5 shrink-0 text-[#E8451E]" />
            <span className="truncate font-semibold text-[#0E0F10]">{parentSession.title}</span>
            <span className="hidden sm:inline shrink-0 text-[#5A5D62]">
              에서 열린 {session.visibility === "members_only" ? "멤버 전용 " : ""}번개 모임
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-[#0E0F10]">
            본 코스 보기 <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      )}

      {/* Top Action Bar */}
      <div className="mb-6 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          세션 탐색
        </Link>

        <div className="flex items-center gap-2">
          {isStaff && (
            <Link
              href={`/studio/sessions/${session.id}`}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3.5 py-1.5 text-[12px] font-semibold text-white tabular-nums transition-colors hover:bg-[#E8451E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              참여자 관리 ({occupied}/{session.capacity})
            </Link>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
          >
            <Share2 className="h-3.5 w-3.5" /> 공유
          </button>
        </div>
      </div>

      {/* MOBILE FIRST-SCREEN HEADER (4:3 Cover -> Clean Meta + Title + Key Info) */}
      <div className="mb-6 space-y-3.5 lg:hidden">
        <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-[#EEEDE8]">
          <div className="aspect-[4/3] w-full bg-[#EEEDE8]">
            <img
              src={session.posterUrl}
              alt={session.title}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
        <div className="space-y-2 pt-0.5">
          {badgeRow}
          <h1 className="font-display text-[24px] sm:text-[26px] font-extrabold leading-[1.18] tracking-[-0.035em] text-[#0E0F10] break-keep">
            {session.title}
          </h1>
          {session.subtitle.trim() && (
            <p className="break-keep text-[14px] leading-relaxed text-[#5A5D62]">
              {session.subtitle}
            </p>
          )}
          <p className="pt-0.5 text-[12.5px] font-medium tabular-nums text-[#5A5D62]">
            {formatSessionDate(effectiveStartsAt)} · {session.locationName}
          </p>
        </div>
      </div>

      {/* 2-COLUMN SWISS TRACK EDITORIAL DETAIL LAYOUT */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* LEFT STICKY COLUMN (Desktop Poster + Hosted By + Capacity Progress) */}
        <div className="min-w-0 order-2 lg:order-1 lg:col-span-5">
          <div className="lg:sticky lg:top-20 space-y-6">
            {/* 4:3 Crisp Sticker-Free Poster (Desktop) */}
            <div className="hidden lg:block overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-[#EEEDE8]">
              <div className="aspect-[4/3] w-full bg-[#EEEDE8]">
                <img
                  src={session.posterUrl}
                  alt={session.title}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Hosted By */}
            {host && (
              <div className="border-t border-[#E6E5E0] pt-4 space-y-3">
                <p className="font-grotesk text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E9298]">
                  호스트
                </p>
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href={`/@${host.handle}`}
                    className="flex items-center gap-3 group min-w-0"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-[#0E0F10] font-display text-[12px] font-bold text-white">
                      {host.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 truncate text-[14px] font-bold text-[#0E0F10] group-hover:underline">
                        {host.name}
                        {host.isVerified && (
                          <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0E0F10]" />
                        )}
                      </p>
                      <p className="font-grotesk text-[12px] tabular-nums text-[#5A5D62]">
                        누적 {host.totalSessionsHosted}회 · 출석률 {host.avgAttendanceRate}%
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void toggleFollowHost(host.id)}
                    className={`shrink-0 rounded-[6px] px-3 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                      isFollowing
                        ? "border border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10] hover:border-[#0E0F10]"
                        : "bg-[#0E0F10] text-white hover:bg-[#E8451E]"
                    }`}
                  >
                    {isFollowing ? "구독 중" : "구독"}
                  </button>
                </div>
                {session.pillar === "class" && host.coachCredentials.length > 0 && (
                  <p className="font-mono text-[11px] leading-relaxed text-[#5A5D62] break-keep">
                    {host.coachCredentials.join(" · ")}
                  </p>
                )}
              </div>
            )}

            {/* Capacity & Progress Bar (Honest, Zero Hardcoded Fake Names) */}
            <div className="border-t border-[#E6E5E0] pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="font-grotesk text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E9298]">
                  참여 현황
                </p>
                <span className="font-grotesk text-[12px] font-bold tabular-nums text-[#0E0F10]">
                  {occupied}/{session.capacity}명
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-[2px] bg-[#E6E5E0]">
                <div
                  className={`h-full transition-all duration-300 ${
                    isUrgentSpots || counts.spotsLeft === 0
                      ? "bg-[#E8451E]"
                      : "bg-[#0E0F10]"
                  }`}
                  style={{ width: `${fillPercent}%` }}
                />
              </div>
              {occupied === 0 ? (
                <p className="text-[12.5px] text-[#5A5D62]">
                  첫 번째 참여자가 되어보세요.
                </p>
              ) : (
                <p className="text-[12.5px] tabular-nums text-[#5A5D62]">
                  현재 <strong className="font-semibold text-[#0E0F10]">{occupied}명</strong>이 참여 중입니다
                  {isUrgentSpots && (
                    <span className="ml-1.5 font-semibold text-[#E8451E]">
                      · 잔여 {counts.spotsLeft}석
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="min-w-0 order-1 lg:order-2 lg:col-span-7 space-y-6">
          {/* Desktop Editorial Meta + Title */}
          <div className="hidden lg:block">
            {badgeRow}
            <h1 className="mt-3 font-display text-[32px] xl:text-[36px] font-extrabold leading-[1.15] tracking-[-0.035em] text-[#0E0F10] break-keep">
              {session.title}
            </h1>
            {session.subtitle.trim() && (
              <p className="mt-2.5 break-keep text-[15px] leading-relaxed text-[#5A5D62]">
                {session.subtitle}
              </p>
            )}
          </div>

          {/* Restrained 1-Line Editorial Meta Text */}
          <p className="border-y border-[#E6E5E0] py-2.5 text-[12px] text-[#5A5D62]">
            <span className="font-semibold text-[#0E0F10]">혼자 참여 환영</span>
            {isBeginnerFriendly && " · 초보자 가이드 포함"}
            {" · 안전 면책 · 출석 신뢰 운영"}
          </p>

          {/* Unified Key Info Block: When + Where + Host Notice */}
          <div className="divide-y divide-[#E6E5E0] border-b border-[#E6E5E0] pb-6">
            {/* Row 1: Date & Time */}
            <div className="flex items-center gap-3.5 pb-4">
              <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center overflow-hidden rounded-[6px] border border-[#0E0F10] bg-white">
                <span className="w-full bg-[#0E0F10] py-0.5 text-center font-grotesk text-[9px] font-bold text-white">
                  {monthLabel}
                </span>
                <span className="font-display text-[14px] font-extrabold leading-tight tabular-nums text-[#0E0F10]">
                  {dayNum}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-bold tabular-nums text-[#0E0F10]">
                  {formatSessionDate(effectiveStartsAt)}
                </p>
                <p className="text-[13px] tabular-nums text-[#5A5D62]">
                  {formatTimeOnly(effectiveStartsAt)} 시작 · 약 {formatDurationKo(session.durationMin)} 소요
                  {session.recurrenceLabel ? ` · ${session.recurrenceLabel}` : ""}
                </p>
              </div>
            </div>

            {/* Row 2: Meeting Point Pin */}
            <div className="pt-4 space-y-2.5">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10]">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p
                      data-testid="meeting-location-name"
                      className="text-[14px] font-bold leading-snug text-[#0E0F10]"
                    >
                      {session.locationName}
                    </p>
                    <p className="text-[12px] text-[#5A5D62]">
                      {session.region} · {isConfirmed || isStaff ? "상세 집결지 해제됨" : "대표 집결지 핀"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 pl-14 sm:pl-0">
                  <a
                    href={buildNaverMapUrl(session.locationName, session.region)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                  >
                    <Navigation className="h-3 w-3 text-[#5A5D62]" /> 네이버지도
                  </a>
                  <a
                    href={buildKakaoMapUrl(session.locationName, session.region)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                  >
                    <MapPin className="h-3 w-3 text-[#5A5D62]" /> 카카오맵
                  </a>
                </div>
              </div>

              {(isConfirmed || isStaff) && session.exactMeetingNote ? (
                <p className="pl-14 text-[12.5px] text-[#0E0F10]">
                  <span className="font-semibold">상세 집결 안내: </span>
                  {session.exactMeetingNote}
                </p>
              ) : !(isConfirmed || isStaff) ? (
                <p className="pl-14 text-[11.5px] text-[#8E9298]">
                  세부 집결지와 오픈채팅 링크는 참여 확정 즉시 안전하게 공개됩니다.
                </p>
              ) : null}

              {/* Compact 156px Monochrome Positron Mini Pin Map */}
              <div className="pt-1.5">
                <MiniPinMap
                  lat={sessionCoords.lat}
                  lng={sessionCoords.lng}
                  label={session.locationName}
                />
              </div>
            </div>

            {/* Row 3: Host Announcement */}
            {session.hostAnnouncement && (
              <div className="pt-4">
                <div className="flex items-start gap-2.5 rounded-r-[6px] border-l-2 border-[#E8451E] bg-[#F5F4F0] px-3.5 py-2.5">
                  <Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8451E]" />
                  <div className="text-[13px] leading-relaxed">
                    <span className="font-bold text-[#0E0F10]">호스트 공지 · </span>
                    <span className="text-[#5A5D62]">{session.hostAnnouncement}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* REGISTRATION CARD — 5-Second Swiss Checkout */}
          <div
            id="registration-card"
            className="overflow-hidden rounded-[8px] border border-[#0E0F10]/15 bg-white"
          >
            {isPgReviewPreview && (
              <div
                data-testid="pg-review-preview-banner"
                className="flex items-center justify-between gap-2 border-b border-[#0E0F10] bg-[#0E0F10] px-5 py-1.5 font-mono text-[10.5px] font-semibold tracking-[0.06em] text-white"
              >
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                  PG REVIEW PREVIEW MODE
                </span>
                <span className="text-white/70">TOSS TEST FLOW ACTIVE</span>
              </div>
            )}
            {session.pillar === "class" && host?.coachCredentials?.[0] && (
              <div
                data-testid="registration-coach-credential"
                className="flex items-center gap-1.5 border-b border-[#E6E5E0] bg-white px-5 py-2 text-[11.5px] font-medium text-[#5A5D62]"
              >
                <Award className="h-3.5 w-3.5 shrink-0 text-[#E8451E]" />
                <span className="truncate">
                  <strong className="font-semibold text-[#0E0F10]">{host.name}</strong> ·{" "}
                  {host.coachCredentials[0]}
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E5E0] bg-[#F5F4F0] px-5 py-3.5">
              <span className="text-[13px] font-bold text-[#0E0F10]">
                {myReg ? "내 등록 현황" : "참여 신청"}
              </span>
              <span className="font-display text-[14px] font-bold tabular-nums text-[#0E0F10]">
                {headerPriceText}
                <span className="ml-1.5 font-sans text-[11.5px] font-normal text-[#5A5D62]">
                  · {formatPriceSubtext(session.pricingType)}
                </span>
              </span>
            </div>

            <div className="p-5">
              {myReg && myStatusInfo ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[15px] font-bold text-[#0E0F10]">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0E0F10]" />
                        {myStatusInfo.label}
                      </p>
                      {(hasSelectableOptions ||
                        myReg.selectedOption !== "일반 참여" ||
                        Boolean(myReg.feeRatePct)) && (
                        <p className="mt-0.5 text-[12px] tabular-nums text-[#5A5D62]">
                          {hasSelectableOptions || myReg.selectedOption !== "일반 참여"
                            ? `선택 옵션: ${myReg.selectedOption}`
                            : ""}
                          {myReg.feeRatePct
                            ? `${
                                hasSelectableOptions || myReg.selectedOption !== "일반 참여"
                                  ? " · "
                                  : ""
                              }플랫폼 수수료 ${myReg.feeRatePct}%`
                            : ""}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-[4px] border border-[#DCDAD3] bg-white px-2.5 py-1 font-mono text-[12px] font-bold tabular-nums text-[#0E0F10]">
                      {myReg.checkinCode}
                    </span>
                  </div>

                  {myReg.status === "waitlisted" && (
                    <div className="rounded-[6px] border border-[#DCDAD3] border-l-2 border-l-[#0E0F10] bg-[#F5F4F0] p-3.5 text-[12px] leading-relaxed text-[#0E0F10]">
                      현재 <strong className="tabular-nums">대기 {waitlistPos ?? 1}번</strong>입니다. 앞 순번 취소 시 자동으로 승격되며,{" "}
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
                      <div className="rounded-[6px] border border-[#DCDAD3] border-l-2 border-l-[#E8451E] bg-[#F5F4F0] p-3.5 text-[12px] leading-relaxed text-[#0E0F10]">
                        호스트 승인 대기 중입니다. 승인 완료 시 오픈채팅 링크와 체크인 패스가 즉시 열립니다.
                      </div>
                    )}

                  {myReg.status === "pending_payment" &&
                    (session.pricingType === "paid" || session.pricingType === "deposit") &&
                    session.bankAccountNotice && (
                      <div className="rounded-[6px] border border-[#DCDAD3] border-l-2 border-l-[#E8451E] bg-[#F5F4F0] p-4 space-y-2.5">
                        <p className="text-[12px] font-bold text-[#0E0F10]">
                          아래 계좌로 입금하시면 호스트가 1클릭 확정해 드립니다
                        </p>
                        <div className="flex items-center justify-between gap-2 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-2 font-mono text-[12px]">
                          <span className="truncate text-[#0E0F10]">{session.bankAccountNotice}</span>
                          <button
                            type="button"
                            onClick={handleCopyAccount}
                            className="inline-flex shrink-0 items-center gap-1 rounded-[4px] bg-[#0E0F10] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                          >
                            <Copy className="h-3 w-3" /> 복사
                          </button>
                        </div>
                      </div>
                    )}

                  {isConfirmed ? (
                    <div className="rounded-[6px] border border-[#0E0F10] bg-white p-4 space-y-3">
                      <p className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0E0F10]">
                        <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                        {session.exactMeetingNote || session.openchatUrl
                          ? "확정자 전용 안내가 열렸습니다"
                          : "참여가 확정되었습니다"}
                      </p>
                      {session.exactMeetingNote && (
                        <p className="text-[13px] leading-relaxed text-[#0E0F10]">
                          <strong className="font-bold">상세 집결:</strong> {session.exactMeetingNote}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {session.openchatUrl && (
                          <a
                            href={session.openchatUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                          >
                            오픈채팅 입장 <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setPassOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                        >
                          <Ticket className="h-3.5 w-3.5" /> 체크인 패스 보기
                        </button>
                        {myReg.receiptUrl && (
                          <a
                            href={myReg.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                          >
                            <Receipt className="h-3.5 w-3.5" /> 영수증
                          </a>
                        )}
                        {myReg.refundStatus === "refunded" && (
                          <span className="inline-flex items-center rounded-[4px] border border-[#0E0F10] bg-[#F5F4F0] px-2.5 py-1 text-[11px] font-bold text-[#0E0F10]">
                            {session.pricingType === "deposit"
                              ? "보증금 환급 완료"
                              : "환불 완료"}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-3.5 py-2.5 text-[12px] text-[#5A5D62]">
                      <Lock className="h-3.5 w-3.5 shrink-0 text-[#8E9298]" />
                      확정자 전용 오픈채팅 링크와 상세 집결지는 확정 시 자동 공개됩니다.
                    </div>
                  )}

                  {/* Post-registration 1-second Friend Invite CTA */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E5E0] pt-3.5">
                    <button
                      type="button"
                      onClick={handleInviteFriend}
                      className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      {session.pricingType === "paid"
                        ? "친구 1초 초대하기 (공유 우대 7%)"
                        : "친구 1초 초대하기"}
                    </button>

                    {cancelDeadlinePassed ? (
                      <span className="text-[11.5px] font-medium tabular-nums text-[#8E9298]">
                        취소 마감 (시작 {session.cancelDeadlineHours}시간 전 · 호스트 문의)
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void cancelMyRegistration(myReg.id)}
                        className="text-[12px] font-medium text-[#8E9298] transition-colors hover:text-[#E8451E]"
                      >
                        신청 취소하기
                      </button>
                    )}
                  </div>
                </div>
              ) : isMembersOnlyBlocked ? (
                <div
                  data-testid="members-only-gate"
                  className="space-y-4"
                >
                  <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 space-y-2">
                    <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.05em] text-[#0E0F10]">
                      <span className="h-[5px] w-[5px] shrink-0 bg-[#E8451E]" aria-hidden="true" />
                      정회원 전용 세션
                    </p>
                    <p className="text-[14px] font-bold text-[#0E0F10] break-keep">
                      이 세션은 {host?.name ?? "해당 크루"} 정회원 전용 세션입니다
                    </p>
                    <p className="text-[12.5px] leading-relaxed text-[#5A5D62] break-keep">
                      크루 홈에서 정회원 가입을 신청하고 크루장 승인을 받으면 정회원 전용 세션과 오픈채팅을 바로 이용할 수 있습니다.
                    </p>
                  </div>

                  <Link
                    href={host ? `/@${host.handle}` : "/hosts"}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] py-3.5 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E]"
                  >
                    크루 정회원 가입 신청하기 <ArrowRight className="h-4 w-4" />
                  </Link>

                  {isLiveMode && !isAuthenticated && (
                    <p className="text-center text-[11.5px] text-[#8E9298]">
                      이미 정회원이신가요?{" "}
                      <button
                        type="button"
                        onClick={() =>
                          openAuthModal("정회원 자격을 확인하려면 로그인해 주세요.")
                        }
                        className="font-semibold text-[#0E0F10] underline underline-offset-2 hover:text-[#E8451E]"
                      >
                        로그인하기
                      </button>
                    </p>
                  )}
                </div>
              ) : isPgBlocked ? (
                <div className="space-y-4">
                  {/* Allow browsing & comparing Ticket Tiers even while PG is under review */}
                  {hasTicketTiers && (
                    <div className="space-y-2 border-b border-[#E6E5E0] pb-4">
                      <p className="text-[12px] font-semibold text-[#5A5D62]">
                        수강권 · 티켓 티어 선택 (가격 미리보기)
                      </p>
                      <div className="space-y-2">
                        {ticketTiers.map((tier) => {
                          const active = selectedOption === tier.name;
                          return (
                            <button
                              key={tier.id}
                              type="button"
                              data-testid={`ticket-tier-${tier.id}`}
                              onClick={() => setSelectedOptionDraft(tier.name)}
                              className={`w-full rounded-[6px] border p-3.5 text-left transition-colors ${
                                active
                                  ? "border-[#0E0F10] bg-[#F5F4F0]"
                                  : "border-[#DCDAD3] bg-white hover:border-[#0E0F10]"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-[13px] font-bold text-[#0E0F10]">
                                    {tier.name}
                                  </p>
                                  {tier.description && (
                                    <p className="mt-0.5 text-[11.5px] leading-snug text-[#5A5D62] break-keep">
                                      {tier.description}
                                    </p>
                                  )}
                                </div>
                                <div className="shrink-0 text-right tabular-nums">
                                  <p className="font-display text-[14px] font-extrabold text-[#0E0F10]">
                                    {tier.priceKrw.toLocaleString("ko-KR")}원
                                  </p>
                                  {tier.capacity > 0 && (
                                    <p className="text-[10.5px] text-[#8E9298]">
                                      정원 {tier.capacity}명
                                    </p>
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {session.pricingType === "paid" && activeBasePriceKrw > 0 && (
                    <div className="space-y-2.5 border-b border-[#E6E5E0] pb-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0E0F10]">
                          <CreditCard className="h-3.5 w-3.5 text-[#5A5D62]" /> 투명 결제 내역
                        </span>
                        <span
                          className={`rounded-[4px] border px-2 py-0.5 font-grotesk text-[11px] font-semibold tabular-nums ${
                            feeInfo.feeRatePct === 7
                              ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                              : "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62]"
                          }`}
                        >
                          {feeInfo.feeRatePct === 7
                            ? "공유 링크 우대 7%"
                            : "플랫폼 탐색 10%"}
                        </span>
                      </div>
                      <div className="space-y-1.5 text-[12px] tabular-nums">
                        <div className="flex justify-between text-[#5A5D62]">
                          <span>
                            {selectedTier
                              ? `${selectedTier.name} (호스트 100% 정산)`
                              : "참가비 (호스트 100% 정산)"}
                          </span>
                          <span className="font-semibold text-[#0E0F10]">
                            {feeInfo.basePriceKrw.toLocaleString("ko-KR")}원
                          </span>
                        </div>
                        <div className="flex justify-between text-[#5A5D62]">
                          <span>{feeInfo.feeLabel}</span>
                          <span>+{feeInfo.platformFeeKrw.toLocaleString("ko-KR")}원</span>
                        </div>
                        <div className="flex justify-between border-t border-[#E6E5E0] pt-2.5 font-display text-[15px] font-extrabold text-[#0E0F10]">
                          <span>예상 총 결제 금액</span>
                          <span>{feeInfo.totalKrw.toLocaleString("ko-KR")}원</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {session.pricingType === "deposit" && activeBasePriceKrw > 0 && (
                    <div className="space-y-2 border-b border-[#E6E5E0] pb-4">
                      <div className="flex items-center justify-between gap-2 text-[12px] tabular-nums">
                        <span className="font-bold text-[#0E0F10]">
                          참가비 0원 · 노쇼 방지 보증금 (수수료 0%)
                        </span>
                        <span className="font-display font-bold text-[#0E0F10]">
                          {activeBasePriceKrw.toLocaleString("ko-KR")}원 (출석 시 100% 환급)
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#5A5D62]">
                        현장 출석 체크 즉시 보증금 전액이 자동 환급되며, 별도의 플랫폼 수수료가 없습니다.
                      </p>
                    </div>
                  )}

                  <div
                    data-testid="pg-pending-notice"
                    className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 space-y-1.5"
                  >
                    <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0E0F10]">
                      <span className="h-[5px] w-[5px] shrink-0 bg-[#E8451E]" aria-hidden="true" />
                      결제 기능 준비중
                    </p>
                    <p className="text-[12.5px] leading-relaxed text-[#5A5D62] break-keep">
                      토스페이먼츠 PG 심사가 진행 중입니다. 심사 완료 즉시 간편결제(토스페이·카카오페이·카드)로 바로 신청하실 수 있습니다.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled
                    data-testid="pg-pending-cta"
                    className="w-full cursor-not-allowed rounded-[6px] border border-[#DCDAD3] bg-[#E6E5E0] py-3.5 text-[14px] font-bold text-[#5A5D62]"
                  >
                    PG 심사 완료 후 결제 오픈 예정
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApply} className="divide-y divide-[#E6E5E0]">
                  {/* 1. Ticket Tier Cards (Class) OR Simple Option / Pace Selection (Hidden when empty) */}
                  {hasSelectableOptions && (
                    <div className="pb-4">
                      <label className="mb-2 block text-[12px] font-semibold text-[#5A5D62]">
                        {hasTicketTiers ? "수강권 · 티켓 티어 선택" : "참여 그룹 / 옵션 선택"}
                      </label>
                      {hasTicketTiers ? (
                        <div className="space-y-2">
                          {ticketTiers.map((tier) => {
                            const active = selectedOption === tier.name;
                            return (
                              <button
                                key={tier.id}
                                type="button"
                                data-testid={`ticket-tier-${tier.id}`}
                                onClick={() => setSelectedOptionDraft(tier.name)}
                                className={`w-full rounded-[6px] border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                                  active
                                    ? "border-[#0E0F10] bg-[#F5F4F0]"
                                    : "border-[#DCDAD3] bg-white hover:border-[#0E0F10]"
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-[13px] font-bold text-[#0E0F10]">
                                      {tier.name}
                                    </p>
                                    {tier.description && (
                                      <p className="mt-0.5 text-[11.5px] leading-snug text-[#5A5D62] break-keep">
                                        {tier.description}
                                      </p>
                                    )}
                                  </div>
                                  <div className="shrink-0 text-right tabular-nums">
                                    <p className="font-display text-[14px] font-extrabold text-[#0E0F10]">
                                      {tier.priceKrw.toLocaleString("ko-KR")}원
                                    </p>
                                    {tier.capacity > 0 && (
                                      <p className="text-[10.5px] text-[#8E9298]">
                                        정원 {tier.capacity}명
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {options.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setSelectedOptionDraft(opt)}
                              className={`rounded-[6px] border px-3.5 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                                selectedOption === opt
                                  ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                                  : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 2. Inputs (Custom Question / Emergency Contact) */}
                  <div className={`${hasSelectableOptions ? "py-4" : "pb-4"} space-y-3.5`}>
                    {session.customQuestionLabel && (
                      <div>
                        <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                          {session.customQuestionLabel}
                        </label>
                        <input
                          type="text"
                          value={customAnswer}
                          onChange={(e) => setCustomAnswer(e.target.value)}
                          placeholder="간단히 입력해 주세요"
                          className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                        />
                      </div>
                    )}

                    <div>
                      <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                        비상연락처 (안전 사고 대비 · 확정/리마인더 알림톡 수신)
                      </label>
                      <input
                        type="tel"
                        required
                        value={emergencyContact}
                        onChange={(e) => setEmergencyContactDraft(e.target.value)}
                        placeholder="010-1234-5678"
                        className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13px] tabular-nums text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                      />
                    </div>
                  </div>

                  {/* 3. Transparent Payment / Deposit Breakdown */}
                  {session.pricingType === "paid" && activeBasePriceKrw > 0 && (
                    <div className="py-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0E0F10]">
                          <CreditCard className="h-3.5 w-3.5 text-[#5A5D62]" /> 투명 결제 내역
                        </span>
                        <span
                          className={`rounded-[4px] border px-2 py-0.5 font-grotesk text-[11px] font-semibold tabular-nums ${
                            feeInfo.feeRatePct === 7
                              ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                              : "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62]"
                          }`}
                        >
                          {feeInfo.feeRatePct === 7
                            ? "공유 링크 우대 7%"
                            : "플랫폼 탐색 10%"}
                        </span>
                      </div>

                      <div className="space-y-1.5 text-[12px] tabular-nums">
                        <div className="flex justify-between text-[#5A5D62]">
                          <span>참가비 (호스트 100% 정산)</span>
                          <span className="font-semibold text-[#0E0F10]">
                            {feeInfo.basePriceKrw.toLocaleString("ko-KR")}원
                          </span>
                        </div>
                        <div className="flex justify-between text-[#5A5D62]">
                          <span>{feeInfo.feeLabel}</span>
                          <span>+{feeInfo.platformFeeKrw.toLocaleString("ko-KR")}원</span>
                        </div>
                        <div className="flex justify-between border-t border-[#E6E5E0] pt-2.5 font-display text-[15px] font-extrabold text-[#0E0F10]">
                          <span>총 결제 금액</span>
                          <span>{feeInfo.totalKrw.toLocaleString("ko-KR")}원</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        {PAYMENT_OPTIONS.map((pm) => (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => setPaymentMethod(pm.id)}
                            className={`rounded-[6px] border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                              paymentMethod === pm.id
                                ? "border-[#0E0F10] bg-[#F5F4F0]"
                                : "border-[#DCDAD3] bg-white hover:border-[#0E0F10]"
                            }`}
                          >
                            <p className="text-[12px] font-bold text-[#0E0F10]">{pm.label}</p>
                            <p className="text-[10.5px] text-[#5A5D62]">{pm.sub}</p>
                          </button>
                        ))}
                      </div>

                      <p className="text-[11px] text-[#8E9298]">
                        1초 간편결제 · 자동 안전 면책 · 대기자 자동 승격 · 디지털 체크인 티켓 포함
                      </p>
                      {isLiveMode && paymentMethod !== "bank_transfer" && isTossTestMode() && (
                        <p className="rounded-[4px] border border-[#E6E5E0] bg-[#F5F4F0] px-2.5 py-1.5 text-[11px] text-[#5A5D62]">
                          <strong className="font-semibold text-[#0E0F10]">테스트 결제 모드</strong> · 실제 출금되지 않으며, 라이브 PG 키 적용 시 즉시 실결제로 전환됩니다.
                        </p>
                      )}
                    </div>
                  )}

                  {session.pricingType === "deposit" && activeBasePriceKrw > 0 && (
                    <div className="py-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-[12px] tabular-nums">
                        <span className="font-bold text-[#0E0F10]">
                          참가비 0원 · 노쇼 방지 보증금
                        </span>
                        <span className="font-display font-bold text-[#0E0F10]">
                          {activeBasePriceKrw.toLocaleString("ko-KR")}원 (출석 시 100% 환급)
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#5A5D62]">
                        현장 출석 체크 즉시 보증금 전액이 자동 환급되며, 별도의 플랫폼 수수료가 없습니다.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {PAYMENT_OPTIONS.map((pm) => (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => setPaymentMethod(pm.id)}
                            className={`rounded-[6px] border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                              paymentMethod === pm.id
                                ? "border-[#0E0F10] bg-[#F5F4F0]"
                                : "border-[#DCDAD3] bg-white hover:border-[#0E0F10]"
                            }`}
                          >
                            <p className="text-[12px] font-bold text-[#0E0F10]">{pm.label}</p>
                            <p className="text-[10.5px] text-[#5A5D62]">{pm.sub}</p>
                          </button>
                        ))}
                      </div>
                      {isLiveMode && paymentMethod !== "bank_transfer" && isTossTestMode() && (
                        <p className="rounded-[4px] border border-[#E6E5E0] bg-[#F5F4F0] px-2.5 py-1.5 text-[11px] text-[#5A5D62]">
                          <strong className="font-semibold text-[#0E0F10]">테스트 결제 모드</strong> · 실제 출금되지 않으며, 라이브 PG 키 적용 시 즉시 실결제로 전환됩니다.
                        </p>
                      )}
                    </div>
                  )}

                  {/* 4. Safety Waiver & Primary 1-Click CTA */}
                  <div className="pt-4 space-y-4">
                    <div>
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={waiverChecked}
                          onChange={(e) => setWaiverChecked(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded-[3px] accent-[#0E0F10]"
                        />
                        <span className="text-[12px] leading-snug text-[#5A5D62]">
                          <strong className="font-bold text-[#0E0F10]">
                            [필수] 안전 면책 동의서(Waiver)
                          </strong>{" "}
                          및 노쇼·취소 정책에 동의합니다.{" "}
                          <button
                            type="button"
                            onClick={() => setShowWaiverFull((v) => !v)}
                            className="underline text-[#5A5D62] hover:text-[#0E0F10]"
                          >
                            {showWaiverFull ? "접기" : "전문 보기"}
                          </button>
                        </span>
                      </label>
                      {showWaiverFull && (
                        <pre className="mt-2.5 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3 font-sans text-[11px] leading-relaxed text-[#5A5D62]">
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
                        className="w-full rounded-[6px] bg-[#0E0F10] py-3.5 text-[14.5px] font-bold text-white transition-colors hover:bg-[#E8451E] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                      >
                        5초 로그인 후 바로 신청
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={applying}
                        className="w-full rounded-[6px] bg-[#0E0F10] py-3.5 text-[14.5px] font-bold text-white tabular-nums transition-colors hover:bg-[#E8451E] active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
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

                    <p className="text-center text-[11.5px] tabular-nums text-[#8E9298]">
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
            <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
              {isParentMember ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0E0F10]">
                      <Zap className="h-4 w-4 text-[#E8451E]" /> 정기 코스 확정 멤버 확인 완료
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#5A5D62]">
                      기존 면책 동의·비상연락처를 그대로 이어받아 1초 만에 바로 참석할 수 있어요.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={applying}
                    onClick={handleOneTapMemberFlash}
                    className="shrink-0 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-60"
                  >
                    {applying ? "처리 중..." : "1초 원탭 참석"}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0E0F10]">
                      <Lock className="h-4 w-4 text-[#5A5D62]" /> 본 정기 코스/크루 멤버 전용 번개입니다
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#5A5D62]">
                      먼저 상위 정기 코스({parentSession.title})에 참여 확정되면 1초 만에 참석할 수 있습니다.
                    </p>
                  </div>
                  <Link
                    href={`/s/${parentSession.slug}`}
                    className="shrink-0 rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                  >
                    본 코스 가입하기
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* UNIFIED SCHEDULE BLOCK: MULTI-OCCURRENCE SCHEDULE + FLASH SUB-EVENTS (Borderless Editorial Sections) */}
          {hasMultiOccurrences && (
            <div className="divide-y divide-[#E6E5E0]">
              <div
                data-testid="unified-occurrence-schedule"
                className="border-t border-[#E6E5E0] py-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="inline-flex items-center gap-1.5 font-grotesk text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#8E9298]">
                      <Repeat className="h-3.5 w-3.5 text-[#5A5D62]" /> 회차별 일정
                    </h2>
                    {session.recurrenceLabel && (
                      <p className="mt-1 text-[12.5px] tabular-nums text-[#5A5D62]">
                        {session.recurrenceLabel} · 총 {occurrences.length}회차
                      </p>
                    )}
                  </div>
                  {myReg && myEligibleOccurrences.length > 0 && (
                    <span className="rounded-[4px] bg-[#0E0F10] px-2.5 py-0.5 font-grotesk text-[11px] font-semibold tabular-nums text-white">
                      내 출석 {myPresentCount}/{myEligibleOccurrences.length}회
                    </span>
                  )}
                </div>

                <div className="divide-y divide-[#E6E5E0]">
                  {occurrences.length === 0 ? (
                    <p className="py-3 text-[13px] text-[#5A5D62]">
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
                          className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-start gap-3">
                            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#0E0F10] font-grotesk text-[11px] font-bold tabular-nums text-white">
                              W{occ.weekNumber}
                            </span>
                            <div>
                              <p className="text-[13.5px] font-bold text-[#0E0F10]">
                                {occ.title}
                              </p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] tabular-nums text-[#5A5D62]">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="h-3 w-3 text-[#8E9298]" />
                                  {formatSessionDate(occ.startsAt)}
                                </span>
                                {occ.locationNote && (
                                  <>
                                    <span className="text-[#DCDAD3]">·</span>
                                    <span>{occ.locationNote}</span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="pl-10 sm:pl-0 shrink-0">
                            {myCheckin ? (
                              <span
                                className={`inline-flex rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${
                                  myCheckin.status === "present"
                                    ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                                    : myCheckin.status === "absent"
                                      ? "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62]"
                                      : "border-[#E8451E]/30 bg-[#E8451E]/[0.08] text-[#E8451E]"
                                }`}
                              >
                                {myCheckin.status === "present"
                                  ? "✓ 출석 완료"
                                  : myCheckin.status === "absent"
                                    ? "사전 결석"
                                    : "✕ 노쇼"}
                              </span>
                            ) : (
                              <span className="text-[11.5px] font-medium text-[#8E9298]">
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

              {/* Linked Flash Sub-Events (번개 모임) */}
              {session.scheduleType === "regular" && (
                <div className="py-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="inline-flex items-center gap-1.5 font-grotesk text-[11.5px] font-bold uppercase tracking-[0.06em] tabular-nums text-[#8E9298]">
                        <Zap className="h-3.5 w-3.5 text-[#E8451E]" /> 이 코스의 번개 모임 ({flashEvents.length})
                      </h2>
                      <p className="mt-1 text-[12px] text-[#5A5D62]">
                        정규 일정 외에 추가로 열리는 주말 번개·회복 조깅·커피런
                      </p>
                    </div>

                    {isManager && (
                      <button
                        type="button"
                        onClick={() => setFlashModalOpen(true)}
                        className="inline-flex items-center gap-1 rounded-[6px] bg-[#0E0F10] px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                      >
                        <Plus className="h-3.5 w-3.5" /> 번개 열기
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-[#E6E5E0]">
                    {flashEvents.length === 0 ? (
                      <p className="py-3 text-[12.5px] text-[#5A5D62]">
                        아직 예정된 번개 모임이 없습니다.
                        {isManager ? " 우측 상단 '번개 열기'로 첫 번개를 만들어 보세요." : ""}
                      </p>
                    ) : (
                      flashEvents.map((fe) => {
                        const fCounts = getSessionCounts(fe.id);
                        const isLocked = fe.visibility === "members_only";
                        return (
                          <Link
                            key={fe.id}
                            href={`/s/${fe.slug}`}
                            className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:text-[#E8451E]"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                    isLocked ? "text-[#0E0F10]" : "text-[#5A5D62]"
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
                                <span className="font-grotesk text-[11.5px] tabular-nums text-[#8E9298]">
                                  · {formatSessionDate(fe.startsAt)}
                                </span>
                              </div>
                              <p className="mt-1 truncate text-[14px] font-bold text-[#0E0F10]">
                                {fe.title}
                              </p>
                              <p className="mt-0.5 text-[11.5px] tabular-nums text-[#5A5D62]">
                                {fe.locationName} · 참여 {fCounts.confirmed + fCounts.pending}/{fe.capacity}명
                              </p>
                            </div>
                            <ArrowRight className="h-4 w-4 shrink-0 text-[#8E9298]" />
                          </Link>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Editorial Content Flow (Clean White Canvas + Hairline Dividers, Zero Box Clutter) */}
          <div className="divide-y divide-[#E6E5E0]">
            {session.description.trim() && (
              <section className="border-t border-[#E6E5E0] py-6 space-y-3">
                <h2 className="font-grotesk text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#8E9298]">
                  세션 소개
                </h2>
                <p className="whitespace-pre-line break-keep text-[15px] leading-[1.8] text-[#0E0F10]">
                  {session.description}
                </p>
              </section>
            )}

            {/* CREW SUMMARY */}
            {session.pillar === "crew" && host && (
              <section
                data-testid="crew-pillar-summary"
                className="border-t border-[#E6E5E0] py-6 space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E9298]">
                    <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                    소속 크루 안내
                  </h2>
                  <span className="font-grotesk text-[12px] font-bold tabular-nums text-[#0E0F10]">
                    정회원 {host.memberCount}명
                  </span>
                </div>
                <div className="grid gap-3 text-[13px] text-[#5A5D62] sm:grid-cols-3">
                  {host.homeRegion && (
                    <div>
                      <span className="text-[11px] text-[#8E9298]">주 거점</span>
                      <p className="mt-0.5 font-semibold text-[#0E0F10]">{host.homeRegion}</p>
                    </div>
                  )}
                  {host.regularSchedule && (
                    <div>
                      <span className="text-[11px] text-[#8E9298]">정기 일정</span>
                      <p className="mt-0.5 font-semibold tabular-nums text-[#0E0F10]">{host.regularSchedule}</p>
                    </div>
                  )}
                  {host.paceRange && (
                    <div>
                      <span className="text-[11px] text-[#8E9298]">페이스 · 레벨</span>
                      <p className="mt-0.5 font-semibold tabular-nums text-[#0E0F10]">{host.paceRange}</p>
                    </div>
                  )}
                </div>
                <div className="pt-1">
                  <Link
                    href={`/@${host.handle}`}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#0E0F10] bg-white px-4 py-2 text-[12.5px] font-bold text-[#0E0F10] transition-colors hover:bg-[#0E0F10] hover:text-white"
                  >
                    <Users className="h-3.5 w-3.5" /> 크루 홈 보기 · 정회원 가입 신청{" "}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </section>
            )}

            {/* CLASS STRUCTURED SECTIONS (Borderless White Flow) */}
            {session.pillar === "class" && (
              <div data-testid="class-os-sections" className="divide-y divide-[#E6E5E0]">
                {host && host.coachCredentials.length > 0 && (
                  <section className="border-t border-[#E6E5E0] py-5 space-y-2">
                    <h2 className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E9298]">
                      <Award className="h-3.5 w-3.5 text-[#E8451E]" />
                      코치 이력
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[12px] font-medium text-[#0E0F10]">
                      {host.coachCredentials.map((cred, idx) => (
                        <React.Fragment key={cred}>
                          {idx > 0 && <span className="text-[#DCDAD3]" aria-hidden="true">·</span>}
                          <span>{cred}</span>
                        </React.Fragment>
                      ))}
                    </div>
                  </section>
                )}

                {classDetails.targetAudience && (
                  <section className="border-t border-[#E6E5E0] py-6 space-y-2">
                    <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E9298]">
                      추천 수강 대상
                    </h2>
                    <p className="text-[14.5px] font-medium leading-relaxed text-[#0E0F10] break-keep">
                      {classDetails.targetAudience}
                    </p>
                  </section>
                )}

                {hasDayTimeline && classDetails.timeline && (
                  <section
                    data-testid="unified-day-timeline"
                    className="border-t border-[#E6E5E0] py-6 space-y-4"
                  >
                    <h2 className="inline-flex items-center gap-1.5 font-grotesk text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#8E9298]">
                      <Clock className="h-3.5 w-3.5 text-[#5A5D62]" />
                      당일 진행 순서
                    </h2>
                    <ol className="divide-y divide-[#E6E5E0]">
                      {classDetails.timeline.map((step, idx) => (
                        <li key={`${step.time}-${idx}`} className="flex items-start gap-4 py-3.5 first:pt-0 last:pb-0">
                          <span className="mt-0.5 shrink-0 font-mono text-[12px] font-bold tabular-nums text-[#E8451E]">
                            {step.time || `0${idx + 1}`}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[14px] font-bold text-[#0E0F10] break-keep">
                              {step.title}
                            </p>
                            {step.detail && (
                              <p className="mt-0.5 text-[13px] leading-relaxed text-[#5A5D62] break-keep">
                                {step.detail}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
                )}

                {((classDetails.includedItems && classDetails.includedItems.length > 0) ||
                  (classDetails.bringItems && classDetails.bringItems.length > 0)) && (
                  <section className="border-t border-[#E6E5E0] py-6 grid gap-6 sm:grid-cols-2">
                    {classDetails.includedItems && classDetails.includedItems.length > 0 && (
                      <div className="space-y-2.5">
                        <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.05em] text-[#8E9298]">
                          포함 사항
                        </h2>
                        <ul className="space-y-1.5 text-[13.5px] text-[#0E0F10]">
                          {classDetails.includedItems.map((item) => (
                            <li key={item} className="flex items-start gap-2 break-keep">
                              <span className="mt-0.5 font-bold text-[#E8451E]">✓</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {classDetails.bringItems && classDetails.bringItems.length > 0 && (
                      <div className="space-y-2.5">
                        <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.05em] text-[#8E9298]">
                          개인 준비물
                        </h2>
                        <ul className="space-y-1.5 text-[13.5px] text-[#5A5D62]">
                          {classDetails.bringItems.map((item) => (
                            <li key={item} className="flex items-start gap-2 break-keep">
                              <span className="mt-0.5 text-[#0E0F10]">·</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}

            {session.pillar === "event" &&
              classDetails.bringItems &&
              classDetails.bringItems.length > 0 && (
                <section className="border-t border-[#E6E5E0] py-6 space-y-2.5">
                  <h2 className="font-grotesk text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#8E9298]">
                    준비물
                  </h2>
                  <p className="text-[14px] leading-relaxed text-[#0E0F10] break-keep">
                    {classDetails.bringItems.join(" · ")}
                  </p>
                </section>
              )}

            {/* Sport Specific Info (Borderless Clean Spec Grid) */}
            {(session.sportMeta.brandName ||
              session.sportMeta.distanceKm ||
              session.sportMeta.elevationGainM ||
              session.sportMeta.difficulty ||
              session.sportMeta.intensity ||
              session.sportMeta.routeNote ||
              (session.sportMeta.equipmentNote && !hasStructuredItems) ||
              (session.sportMeta.gearChecklist &&
                session.sportMeta.gearChecklist.length > 0)) && (
              <section className="border-t border-[#E6E5E0] py-6 space-y-4">
                <h2 className="font-grotesk text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#8E9298]">
                  세션 스펙
                </h2>
                <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  {session.sportMeta.brandName && (
                    <div className="sm:col-span-2">
                      <p className="text-[11px] font-medium text-[#8E9298]">브랜드 시착 스폰서</p>
                      <p className="mt-0.5 text-[14px] font-bold text-[#0E0F10]">
                        {session.sportMeta.brandName} — {session.sportMeta.featuredProduct}
                      </p>
                    </div>
                  )}
                  {session.sportMeta.distanceKm && (
                    <div>
                      <p className="text-[11px] font-medium text-[#8E9298]">목표 거리</p>
                      <p className="mt-0.5 font-display text-[17px] font-bold tabular-nums text-[#0E0F10]">
                        {session.sportMeta.distanceKm} km
                      </p>
                    </div>
                  )}
                  {session.sportMeta.elevationGainM && (
                    <div>
                      <p className="text-[11px] font-medium text-[#8E9298]">획득 고도</p>
                      <p className="mt-0.5 inline-flex items-center gap-1 font-display text-[17px] font-bold tabular-nums text-[#0E0F10]">
                        <Mountain className="h-4 w-4 text-[#5A5D62]" />+
                        {session.sportMeta.elevationGainM} m
                      </p>
                    </div>
                  )}
                  {session.sportMeta.difficulty && (
                    <div>
                      <p className="text-[11px] font-medium text-[#8E9298]">난이도</p>
                      <p className="mt-0.5 font-display text-[17px] font-bold text-[#0E0F10]">
                        {session.sportMeta.difficulty}
                      </p>
                    </div>
                  )}
                  {session.sportMeta.intensity && (
                    <div>
                      <p className="text-[11px] font-medium text-[#8E9298]">운동 강도</p>
                      <div className="mt-1.5 flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((lv) => (
                          <span
                            key={lv}
                            className={`h-2 w-6 rounded-[2px] ${
                              lv <= (session.sportMeta.intensity ?? 3)
                                ? "bg-[#0E0F10]"
                                : "bg-[#DCDAD3]"
                            }`}
                          />
                        ))}
                        <span className="ml-1.5 font-grotesk text-[12px] font-bold tabular-nums text-[#0E0F10]">
                          {session.sportMeta.intensity}/5
                        </span>
                      </div>
                    </div>
                  )}
                  {session.sportMeta.routeNote && (
                    <div className="sm:col-span-2">
                      <p className="text-[11px] font-medium text-[#8E9298]">코스 · 진행 프로그램</p>
                      <p className="mt-0.5 text-[13.5px] leading-relaxed text-[#0E0F10]">
                        {session.sportMeta.routeNote}
                      </p>
                    </div>
                  )}
                  {session.sportMeta.equipmentNote && !hasStructuredItems && (
                    <div className="sm:col-span-2">
                      <p className="text-[11px] font-medium text-[#8E9298]">시설 · 준비물</p>
                      <p className="mt-0.5 text-[13.5px] leading-relaxed text-[#0E0F10]">
                        {session.sportMeta.equipmentNote}
                      </p>
                    </div>
                  )}
                  {session.sportMeta.gearChecklist &&
                    session.sportMeta.gearChecklist.length > 0 && (
                      <div className="sm:col-span-2">
                        <p className="text-[11px] font-medium text-[#8E9298]">필수 준비물</p>
                        <p className="mt-1 text-[13.5px] text-[#0E0F10]">
                          {session.sportMeta.gearChecklist.join(" · ")}
                        </p>
                      </div>
                    )}
                </div>
              </section>
            )}

            {/* Refund Policy Line */}
            <div className="border-t border-[#E6E5E0] py-5">
              <p className="text-[12px] tabular-nums text-[#8E9298]">
                취소·환불 규정: {session.refundPolicy}
                {session.cancelDeadlineHours
                  ? ` (시작 ${session.cancelDeadlineHours}시간 전 취소 마감)`
                  : ""}
              </p>
            </div>

            {/* CLASS VERIFIED ATTENDANCE REVIEWS (Borderless Editorial Section) */}
            {session.pillar === "class" && host && (
              <section
                data-testid="class-reviews-section"
                className="border-t border-[#E6E5E0] py-6 space-y-5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[17px] font-extrabold tabular-nums text-[#0E0F10]">
                    수강생 참여 후기 ({classReviews.length})
                  </h2>
                  <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#8E9298]">
                    VERIFIED REVIEWS
                  </span>
                </div>

                {classReviews.length === 0 ? (
                  <p className="py-2 text-[13px] text-[#5A5D62]">
                    첫 수강 후기를 남겨보세요.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E6E5E0]">
                    {classReviews.map((rev) => (
                      <div key={rev.id} className="py-4 first:pt-0 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-bold text-[#0E0F10]">
                              {rev.authorName}
                            </span>
                            {rev.isVerifiedAttendance && (
                              <span className="rounded-[4px] bg-[#0E0F10] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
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
                        <p className="text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
                          {rev.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {hasAttendedThisClass && (
                  <form
                    onSubmit={(e) => void handleSubmitClassReview(e)}
                    className="border-t border-[#E6E5E0] pt-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <label className="text-[12px] font-bold text-[#0E0F10]">
                        참여 인증 후기 남기기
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
                        placeholder="수업에서 배운 점과 코칭 피드백 소감을 남겨주세요..."
                        className="flex-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] focus:border-[#0E0F10] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="shrink-0 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
                      >
                        등록
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Fixed Action Bar (flush right above mobile bottom nav) */}
      <div
        data-testid="mobile-session-action-bar"
        className="fixed inset-x-0 bottom-[calc(54px+env(safe-area-inset-bottom))] z-30 border-t border-[#E6E5E0] bg-white/95 px-4 py-3 backdrop-blur-md md:bottom-0 lg:hidden"
      >
        <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-[15px] font-extrabold tabular-nums text-[#0E0F10]">
              {myReg && myStatusInfo ? myStatusInfo.label : headerPriceText}
            </p>
            <p className="truncate text-[11px] tabular-nums text-[#5A5D62]">
              {myReg
                ? `체크인 ${myReg.checkinCode}`
                : counts.spotsLeft === 0
                  ? "정원 마감 · 대기 접수"
                  : isUrgentSpots
                    ? `잔여 ${counts.spotsLeft}석 남음`
                    : `${occupied}/${session.capacity}명 참여 중`}
            </p>
          </div>

          {myReg ? (
            <button
              type="button"
              onClick={scrollToRegistration}
              className="shrink-0 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              내 등록 보기
            </button>
          ) : isMembersOnlyBlocked ? (
            <Link
              href={host ? `/@${host.handle}` : "/hosts"}
              className="shrink-0 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              크루 가입 신청
            </Link>
          ) : isPgBlocked ? (
            <button
              type="button"
              disabled
              className="shrink-0 cursor-not-allowed rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-5 py-2.5 text-[13px] font-bold text-[#5A5D62]"
            >
              결제 준비중
            </button>
          ) : (
            <button
              type="button"
              onClick={scrollToRegistration}
              className="shrink-0 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E] active:scale-[0.98]"
            >
              {counts.spotsLeft === 0 ? "대기 신청" : "참여 신청"}
            </button>
          )}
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
