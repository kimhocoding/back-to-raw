"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Share2,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  AttributionRef,
  DEFAULT_WAIVER_TEXT,
  PublicAttendee,
  SPORT_META_CONFIG,
} from "@/lib/types";
import {
  buildGoogleCalendarUrl,
  buildKakaoMapUrl,
  buildNaverMapUrl,
  detectTransferLinkLabel,
  downloadSessionIcs,
  formatDurationKo,
  formatPriceLabel,
  formatPriceSubtext,
  formatSessionDateLong,
  getEffectiveSessionStart,
  getStatusLabel,
  isCancelDeadlinePassed,
  normalizeKrPhone,
  safeDecodeSlug,
} from "@/lib/format";
import { getSessionCoords } from "@/lib/geo";
import { MiniPinMap } from "@/components/MiniPinMap";
import { CheckinPassModal } from "@/components/CheckinPassModal";
import { SessionPhotoAlbum } from "@/components/SessionPhotoAlbum";

interface SessionInviteClientProps {
  slug: string;
}

export function SessionInviteClient({ slug }: SessionInviteClientProps) {
  const searchParams = useSearchParams();
  const decodedSlug = safeDecodeSlug(slug);
  const autoOpenRsvp = searchParams.get("rsvp") === "1";
  const refParam = searchParams.get("ref");
  const refType: AttributionRef =
    refParam === "host" || refParam === "host_link"
      ? "host_link"
      : refParam === "direct"
        ? "direct"
        : "discover";

  const {
    hydrated,
    loadingLive,
    isAuthenticated,
    currentUser,
    registrations,
    followedHostIds,
    getSessionBySlug,
    getHostById,
    getSessionCounts,
    getWaitlistPosition,
    canStaffSession,
    canManageSession,
    applyToSession,
    cancelMyRegistration,
    toggleFollowHost,
    fetchSessionAttendees,
    signInWithOAuth,
    openAuthModal,
    showToast,
  } = useApp();

  const session = getSessionBySlug(decodedSlug);
  const host = session ? getHostById(session.hostId) : undefined;

  const [attendees, setAttendees] = useState<PublicAttendee[]>([]);
  const [showAllAttendees, setShowAllAttendees] = useState(false);

  // RSVP form states (derived defaults from Kakao profile — zero setState in useEffect)
  const [sheetManuallyOpened, setSheetManuallyOpened] = useState(false);
  const [sheetDismissed, setSheetDismissed] = useState(false);
  const [phoneOverride, setPhoneOverride] = useState<string | null>(null);
  const [depositorOverride, setDepositorOverride] = useState<string | null>(null);
  const [customAnswer, setCustomAnswer] = useState("");
  const [waiverChecked, setWaiverChecked] = useState(true);
  const [waiverOpen, setWaiverOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [kakaoRedirecting, setKakaoRedirecting] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const myRegistration =
    session && isAuthenticated
      ? registrations.find(
          (r) =>
            r.sessionId === session.id &&
            r.userId === currentUser.id &&
            r.status !== "cancelled"
        )
      : undefined;

  const phone =
    phoneOverride !== null
      ? phoneOverride
      : isAuthenticated && currentUser.emergencyContact
        ? normalizeKrPhone(currentUser.emergencyContact)
        : "";
  const depositorName =
    depositorOverride !== null
      ? depositorOverride
      : isAuthenticated && currentUser.displayName
        ? currentUser.displayName
        : "";
  const mobileSheetOpen =
    sheetManuallyOpened ||
    (autoOpenRsvp && isAuthenticated && Boolean(session) && !myRegistration && !sheetDismissed);

  const openMobileSheet = () => {
    setSheetDismissed(false);
    setSheetManuallyOpened(true);
  };
  const closeMobileSheet = () => {
    setSheetManuallyOpened(false);
    setSheetDismissed(true);
  };

  // Load PII-free public attendees
  useEffect(() => {
    if (!session) return;
    let active = true;
    void fetchSessionAttendees(session.id).then((rows) => {
      if (active) setAttendees(rows);
    });
    return () => {
      active = false;
    };
  }, [session, fetchSessionAttendees, registrations.length]);

  if (!hydrated || (loadingLive && !session)) {
    return (
      <div className="mx-auto max-w-[1040px] px-4 py-20 text-center text-sm text-[#8E9298]">
        초대장을 불러오는 중...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#E8451E]">
            404 · NOT FOUND
          </p>
          <h1 className="mt-2 font-display text-[20px] font-extrabold text-[#0E0F10]">
            초대장을 찾을 수 없습니다
          </h1>
          <p className="mt-1.5 text-[13px] text-[#5A5D62]">
            종료되었거나 호스트가 삭제한 세션일 수 있습니다.
          </p>
          <div className="mt-6 flex items-center justify-center gap-2">
            <Link
              href="/explore"
              className="inline-flex h-10 items-center rounded-[6px] border border-[#DCDAD3] px-4 text-[13px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
            >
              전국 캘린더 보기
            </Link>
            <Link
              href="/new"
              className="inline-flex h-10 items-center rounded-[6px] bg-[#0E0F10] px-4 text-[13px] font-bold text-white hover:bg-[#E8451E]"
            >
              새 세션 열기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const counts = getSessionCounts(session.id);
  const sport = SPORT_META_CONFIG[session.sportCategory] ?? {
    label: "웰니스",
    shortLabel: "웰니스",
    tag: "WELLNESS",
  };
  const coords = getSessionCoords(session);
  const effectiveStart = getEffectiveSessionStart(session);
  const isPaidOrDeposit =
    (session.pricingType === "paid" || session.pricingType === "deposit") &&
    session.priceKrw > 0;
  const requireWaiver = session.requireWaiver !== false;
  const isStaff = canStaffSession(session.id);
  const isManager = canManageSession(session.id);
  const isConfirmed =
    myRegistration?.status === "confirmed" || myRegistration?.status === "attended";
  const canUploadPhoto = isStaff || isConfirmed;
  const isFollowingHost = host ? followedHostIds.includes(host.id) : false;
  const waitPos = myRegistration ? getWaitlistPosition(myRegistration.id) : undefined;
  const statusInfo = myRegistration
    ? getStatusLabel(myRegistration.status, session, waitPos)
    : null;
  const cancelLocked = myRegistration
    ? isCancelDeadlinePassed(session, myRegistration.status)
    : false;

  const returnPathWithRsvp = `/s/${encodeURIComponent(session.slug)}?rsvp=1${
    refParam ? `&ref=${encodeURIComponent(refParam)}` : ""
  }`;

  const handleKakaoOneSecLogin = async () => {
    setKakaoRedirecting(true);
    try {
      const res = await signInWithOAuth("kakao", returnPathWithRsvp);
      if (!res.ok) {
        showToast(res.message, "error");
        openAuthModal("로그인 후 바로 참여 신청을 완료하세요.", returnPathWithRsvp);
      }
    } finally {
      setKakaoRedirecting(false);
    }
  };

  const handleCopyAccount = () => {
    if (!session.bankAccountNotice) return;
    navigator.clipboard?.writeText(session.bankAccountNotice);
    showToast("입금 계좌번호가 복사되었습니다.", "dark");
  };

  const handleShareSession = async () => {
    const shareUrl = `${window.location.origin}/s/${encodeURIComponent(session.slug)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: session.title,
          text: `${formatSessionDateLong(effectiveStart)} · ${session.locationName}`,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    navigator.clipboard?.writeText(shareUrl);
    showToast("초대장 링크를 복사했습니다. 친구에게 공유해 보세요!", "dark");
  };

  const handleSubmitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      void handleKakaoOneSecLogin();
      return;
    }
    if (requireWaiver && !waiverChecked) {
      showToast("안전 면책 동의서에 체크해 주세요.", "error");
      return;
    }
    if (session.customQuestionLabel && !customAnswer.trim()) {
      showToast("호스트 사전 질문에 답변을 입력해 주세요.", "error");
      return;
    }
    if (isPaidOrDeposit && !depositorName.trim()) {
      showToast("입금 확인을 위해 입금자명을 입력해 주세요.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await applyToSession({
        sessionId: session.id,
        selectedOption: "일반 참여",
        customAnswer: customAnswer.trim(),
        emergencyContact: normalizeKrPhone(phone),
        depositorName: isPaidOrDeposit ? depositorName.trim() : "",
        refType,
        paymentMethod: isPaidOrDeposit ? "bank_transfer" : "none",
      });
      if (res.ok) {
        closeMobileSheet();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!myRegistration) return;
    if (!window.confirm("정말로 세션 참여 신청을 취소할까요?")) return;
    setCancelling(true);
    try {
      await cancelMyRegistration(myRegistration.id);
    } finally {
      setCancelling(false);
    }
  };

  // Shared RSVP panel body (rendered in desktop sticky sidebar AND mobile bottom sheet)
  const renderRsvpBody = () => {
    // 1. ALREADY REGISTERED — POST-RSVP DELIGHT VIEW
    if (myRegistration && statusInfo) {
      return (
        <div data-testid="post-rsvp-card" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0E0F10] px-2.5 py-1 text-[11.5px] font-bold text-white">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#E8451E]" />
              {statusInfo.label}
            </span>
            <span className="font-mono text-[12px] font-bold tabular-nums text-[#5A5D62]">
              {myRegistration.checkinCode}
            </span>
          </div>

          {/* Pending Payment Direct Transfer Reminder */}
          {myRegistration.status === "pending_payment" && isPaidOrDeposit && (
            <div className="space-y-2.5 rounded-[6px] border border-[#E8451E]/40 bg-[#F5F4F0] p-3.5">
              <p className="text-[12.5px] font-bold text-[#0E0F10]">
                송금 완료 후 호스트가 입금을 확인하면 확정됩니다
              </p>
              <p className="font-grotesk text-[15px] font-bold tabular-nums text-[#0E0F10]">
                {formatPriceLabel(session.pricingType, session.priceKrw)}{" "}
                <span className="text-[11.5px] font-medium text-[#5A5D62]">
                  (추가 수수료 0원)
                </span>
              </p>
              {session.bankAccountNotice && (
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="flex w-full items-center justify-between gap-2 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-2 text-left text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                >
                  <span className="truncate">{session.bankAccountNotice}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[#E8451E]">
                    <Copy className="h-3.5 w-3.5" />
                    복사
                  </span>
                </button>
              )}
              {session.paymentLink && (
                <a
                  href={session.paymentLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] py-2.5 text-[12.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
                >
                  {detectTransferLinkLabel(session.paymentLink)}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          {/* Confirmed Private Meeting Info */}
          {isConfirmed && (session.exactMeetingNote || session.openchatUrl) && (
            <div className="space-y-2 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3.5 text-[12.5px]">
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#E8451E]">
                확정자 전용 상세 안내
              </p>
              {session.exactMeetingNote && (
                <p className="leading-relaxed text-[#0E0F10] break-keep">
                  {session.exactMeetingNote}
                </p>
              )}
              {session.openchatUrl && (
                <a
                  href={session.openchatUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#0E0F10] underline underline-offset-4 hover:text-[#E8451E]"
                >
                  확정자 오픈채팅 입장하기
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          {/* 4 Post-RSVP Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPassOpen(true)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] text-[12.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              <Ticket className="h-3.5 w-3.5" />
              체크인 패스
            </button>
            <button
              type="button"
              onClick={() => void handleShareSession()}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white text-[12.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
            >
              <Share2 className="h-3.5 w-3.5" />
              친구에게 공유
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={buildGoogleCalendarUrl(session)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
            >
              <Calendar className="h-3.5 w-3.5" />
              Google 캘린더
            </a>
            <button
              type="button"
              onClick={() => downloadSessionIcs(session)}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
            >
              <Calendar className="h-3.5 w-3.5" />
              Apple (.ics)
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-[#E6E5E0] pt-3 text-[12px]">
            <Link
              href="/my"
              className="font-semibold text-[#0E0F10] hover:text-[#E8451E]"
            >
              내 공간에서 보기 →
            </Link>
            {myRegistration.status !== "attended" && (
              <button
                type="button"
                disabled={cancelling || cancelLocked}
                onClick={() => void handleCancel()}
                className="text-[#8E9298] hover:text-[#E8451E] disabled:opacity-40"
              >
                {cancelLocked ? "취소 마감" : cancelling ? "취소 중..." : "신청 취소"}
              </button>
            )}
          </div>
        </div>
      );
    }

    // 2. NOT AUTHENTICATED — KAKAO 1-SECOND LOGIN PRIMARY CTA
    if (!isAuthenticated) {
      return (
        <div data-testid="guest-kakao-rsvp-box" className="space-y-4">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="font-grotesk text-[22px] font-bold tabular-nums tracking-[-0.03em] text-[#0E0F10]">
                {formatPriceLabel(session.pricingType, session.priceKrw)}
              </p>
              <p className="mt-0.5 text-[12px] text-[#5A5D62]">
                {formatPriceSubtext(session.pricingType)}
              </p>
            </div>
            <span className="font-mono text-[12px] font-semibold tabular-nums text-[#5A5D62]">
              {counts.spotsLeft > 0 ? (
                <span className={counts.spotsLeft <= 4 ? "text-[#E8451E] font-bold" : ""}>
                  잔여 {counts.spotsLeft}자리
                </span>
              ) : (
                "대기 접수"
              )}
            </span>
          </div>

          <button
            type="button"
            data-testid="invite-kakao-rsvp-btn"
            disabled={kakaoRedirecting}
            onClick={() => void handleKakaoOneSecLogin()}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-[6px] bg-[#FEE500] text-[14.5px] font-bold text-[#191919] transition-colors hover:bg-[#F5DC00] disabled:opacity-60"
          >
            {kakaoRedirecting ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#191919]" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#191919"
                  d="M12 3C6.477 3 2 6.463 2 10.735c0 2.748 1.825 5.16 4.572 6.535-.199.742-.723 2.69-.828 3.106-.13.516.189.509.398.37.164-.109 2.607-1.771 3.662-2.487.705.1 1.437.152 2.196.152 5.523 0 10-3.463 10-7.676C22 6.463 17.523 3 12 3z"
                />
              </svg>
            )}
            카카오로 1초 참여하기
          </button>

          <p className="text-center text-[11.5px] leading-relaxed text-[#8E9298] break-keep">
            로그인 직후 바로 신청 화면이 열리며, 확정·리마인더·현장 공지를 카카오톡으로 받아볼 수 있습니다.
          </p>

          <button
            type="button"
            onClick={() =>
              openAuthModal("로그인 후 1탭으로 세션 신청을 완료하세요.", returnPathWithRsvp)
            }
            className="w-full text-center text-[12px] font-semibold text-[#5A5D62] underline underline-offset-4 hover:text-[#0E0F10]"
          >
            이메일 · Google로 계속하기
          </button>
        </div>
      );
    }

    // 3. AUTHENTICATED — 1-TAP RSVP FORM
    return (
      <form
        onSubmit={handleSubmitRsvp}
        data-testid="authenticated-rsvp-form"
        className="space-y-4"
      >
        <div className="flex items-baseline justify-between">
          <div>
            <p className="font-grotesk text-[22px] font-bold tabular-nums tracking-[-0.03em] text-[#0E0F10]">
              {formatPriceLabel(session.pricingType, session.priceKrw)}
            </p>
            <p className="mt-0.5 text-[12px] text-[#5A5D62]">
              {formatPriceSubtext(session.pricingType)}
            </p>
          </div>
          <span className="font-mono text-[12px] font-semibold tabular-nums text-[#5A5D62]">
            {counts.spotsLeft > 0 ? `잔여 ${counts.spotsLeft}자리` : "대기 접수"}
          </span>
        </div>

        {/* Paid / Deposit 0% Direct Transfer Block */}
        {isPaidOrDeposit && (
          <div className="space-y-2.5 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3.5">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#0E0F10]">
              호스트 직접 정산 · 추가 수수료 0원
            </p>
            {session.bankAccountNotice && (
              <button
                type="button"
                onClick={handleCopyAccount}
                className="flex w-full items-center justify-between gap-2 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-2 text-left text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
              >
                <span className="truncate">{session.bankAccountNotice}</span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[#E8451E]">
                  <Copy className="h-3.5 w-3.5" />
                  계좌 복사
                </span>
              </button>
            )}
            {session.paymentLink && (
              <a
                href={session.paymentLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-1.5 rounded-[6px] border border-[#0E0F10] bg-white py-2 text-[12.5px] font-bold text-[#0E0F10] transition-colors hover:bg-[#0E0F10] hover:text-white"
              >
                {detectTransferLinkLabel(session.paymentLink)}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <div>
              <label
                htmlFor="rsvp-depositor"
                className="mb-1 block text-[11.5px] font-bold text-[#0E0F10]"
              >
                입금자명 *
              </label>
              <input
                id="rsvp-depositor"
                type="text"
                required
                value={depositorName}
                onChange={(e) => setDepositorOverride(e.target.value)}
                placeholder="송금 시 표시될 이름"
                className="w-full rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-2 text-[13px] text-[#0E0F10] focus:border-[#0E0F10] focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Phone (auto-filled from Kakao Biz App) */}
        <div>
          <label
            htmlFor="rsvp-phone"
            className="mb-1 block text-[12px] font-bold text-[#0E0F10]"
          >
            연락처{" "}
            <span className="font-normal text-[#8E9298]">
              (카카오 알림톡 · 비상연락용)
            </span>
          </label>
          <input
            id="rsvp-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhoneOverride(e.target.value)}
            placeholder="010-1234-5678"
            className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] tabular-nums text-[#0E0F10] focus:border-[#0E0F10] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Optional Host Custom Question */}
        {session.customQuestionLabel && (
          <div>
            <label
              htmlFor="rsvp-custom-answer"
              className="mb-1 block text-[12px] font-bold text-[#0E0F10]"
            >
              {session.customQuestionLabel} *
            </label>
            <input
              id="rsvp-custom-answer"
              type="text"
              required
              value={customAnswer}
              onChange={(e) => setCustomAnswer(e.target.value)}
              placeholder="답변을 입력해 주세요"
              className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] text-[#0E0F10] focus:border-[#0E0F10] focus:bg-white focus:outline-none"
            />
          </div>
        )}

        {/* Optional Safety Waiver (Only when requireWaiver !== false) */}
        {requireWaiver && (
          <div className="space-y-1.5">
            <label className="flex cursor-pointer items-start gap-2 text-[12px] text-[#0E0F10]">
              <input
                type="checkbox"
                checked={waiverChecked}
                onChange={(e) => setWaiverChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded-[3px] accent-[#0E0F10]"
              />
              <span>
                안전 면책 및 참여 동의서에 동의합니다{" "}
                <button
                  type="button"
                  onClick={() => setWaiverOpen((v) => !v)}
                  className="font-semibold text-[#5A5D62] underline"
                >
                  {waiverOpen ? "접기" : "전문 보기"}
                </button>
              </span>
            </label>
            {waiverOpen && (
              <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3 font-sans text-[11px] leading-relaxed text-[#5A5D62]">
                {session.waiverText || DEFAULT_WAIVER_TEXT}
              </pre>
            )}
          </div>
        )}

        <button
          type="submit"
          data-testid="submit-rsvp-btn"
          disabled={submitting}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] text-[14.5px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-50"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {counts.spotsLeft <= 0
            ? "대기자로 등록하기"
            : isPaidOrDeposit
              ? "송금 안내 확인 · 참여 신청하기"
              : session.approvalRequired
                ? "참여 승인 요청하기"
                : "지금 참여 확정하기"}
        </button>
      </form>
    );
  };

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-6 pb-28 sm:px-6 sm:py-10 sm:pb-16">
      {/* Staff Quick Banner if Host/Co-host */}
      {isStaff && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#0E0F10] bg-[#F5F4F0] px-4 py-2.5 text-[12.5px]">
          <span className="font-semibold text-[#0E0F10]">
            이 세션의 호스트 · 운영진입니다.
          </span>
          <Link
            href={`/manage/${session.id}`}
            className="inline-flex items-center gap-1 font-bold text-[#E8451E] hover:underline"
          >
            호스트 운영 룸 열기
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Main 2-Column Editorial Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* LEFT: PURE EDITORIAL INVITE BODY */}
        <article className="space-y-8 lg:col-span-7">
          {/* Strictly 4:3 Sticker-Free Cover */}
          <div className="aspect-[4/3] w-full overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0]">
            <img
              src={session.posterUrl || "/posters/run-club.jpg"}
              alt={session.title}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Title & Core Metadata */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11.5px] font-semibold text-[#5A5D62]">
              <span>
                {sport.tag} · {sport.shortLabel}
                {session.region ? ` · ${session.region}` : ""}
              </span>
              <button
                type="button"
                onClick={() => void handleShareSession()}
                className="inline-flex items-center gap-1 text-[#0E0F10] hover:text-[#E8451E]"
              >
                <Share2 className="h-3.5 w-3.5" />
                공유
              </button>
            </div>

            <h1 className="font-display text-[26px] font-extrabold leading-[1.2] tracking-[-0.035em] text-[#0E0F10] break-keep sm:text-[34px]">
              {session.title}
            </h1>

            {session.subtitle && (
              <p className="text-[15px] leading-relaxed text-[#5A5D62] break-keep">
                {session.subtitle}
              </p>
            )}

            {/* Schedule & Venue Lines */}
            <div className="space-y-2.5 border-y border-[#E6E5E0] py-4 text-[14px]">
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#8E9298]" />
                <div>
                  <p className="font-grotesk font-bold tabular-nums text-[#0E0F10]">
                    {formatSessionDateLong(effectiveStart)}
                  </p>
                  <p className="text-[12.5px] text-[#5A5D62]">
                    예상 소요 {formatDurationKo(session.durationMin)}
                    {session.approvalRequired ? " · 호스트 승인제" : ""}
                    {!requireWaiver ? " · 면책 생략" : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8E9298]" />
                <div>
                  <p className="font-bold text-[#0E0F10]">{session.locationName}</p>
                  {session.region && (
                    <p className="text-[12.5px] text-[#5A5D62]">{session.region}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Host Row */}
          {host && (
            <div className="flex items-center justify-between gap-3">
              <Link
                href={`/@${host.handle}`}
                className="flex min-w-0 items-center gap-3 group"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] bg-[#0E0F10] font-grotesk text-[13px] font-bold text-white">
                  {host.avatarInitials}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-[15px] font-extrabold text-[#0E0F10] group-hover:text-[#E8451E]">
                    {host.name}
                  </p>
                  <p className="truncate font-mono text-[11.5px] text-[#8E9298]">
                    /@{host.handle} · 구독자 {host.followerCount}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => void toggleFollowHost(host.id)}
                className={`h-9 shrink-0 rounded-[6px] border px-3.5 text-[12px] font-bold transition-colors ${
                  isFollowingHost
                    ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                    : "border-[#DCDAD3] bg-white text-[#0E0F10] hover:border-[#0E0F10]"
                }`}
              >
                {isFollowingHost ? "구독 중" : "구독하기"}
              </button>
            </div>
          )}

          {/* Host Live Announcement (Only if present) */}
          {session.hostAnnouncement && (
            <div className="rounded-[6px] border-l-2 border-l-[#E8451E] bg-[#F5F4F0] px-4 py-3 text-[13px] leading-relaxed text-[#0E0F10] break-keep">
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#E8451E]">
                HOST NOTICE
              </p>
              <p className="mt-1 whitespace-pre-line">{session.hostAnnouncement}</p>
            </div>
          )}

          {/* Social Proof: Who's Going (Strictly PII-free via RPC) */}
          <div className="space-y-3 border-t border-[#E6E5E0] pt-6">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-1.5 font-display text-[17px] font-extrabold text-[#0E0F10]">
                <Users className="h-4 w-4 text-[#5A5D62]" />
                함께하는 사람{" "}
                <span className="font-grotesk text-[15px] font-semibold tabular-nums text-[#8E9298]">
                  {counts.confirmed}/{session.capacity}
                </span>
              </h2>
              {attendees.length > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAllAttendees((v) => !v)}
                  className="text-[12px] font-semibold text-[#5A5D62] hover:text-[#0E0F10]"
                >
                  {showAllAttendees ? "접기" : "모두 보기"}
                </button>
              )}
            </div>

            {attendees.length === 0 ? (
              <p className="text-[13px] text-[#5A5D62]">
                첫 번째 참여 멤버로 합류해 보세요.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(showAllAttendees ? attendees : attendees.slice(0, 8)).map(
                  (att, idx) => (
                    <div
                      key={`${att.displayName}-${idx}`}
                      className="inline-flex items-center gap-2 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-2.5 py-1.5 text-[12px]"
                    >
                      <span
                        className="inline-flex h-5 w-5 items-center justify-center rounded-[4px] bg-[#0E0F10] font-grotesk text-[9.5px] font-bold text-white"
                      >
                        {att.avatarInitials}
                      </span>
                      <span className="font-semibold text-[#0E0F10]">
                        {att.displayName}
                      </span>
                      {att.totalAttended >= 2 && (
                        <span className="font-mono text-[10px] text-[#8E9298] tabular-nums">
                          {att.totalAttended}회
                        </span>
                      )}
                    </div>
                  )
                )}
              </div>
            )}
          </div>

          {/* Editorial Description (Only if host wrote one) */}
          {session.description && (
            <div className="space-y-2.5 border-t border-[#E6E5E0] pt-6">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5A5D62]">
                ABOUT THIS SESSION
              </p>
              <div className="whitespace-pre-line text-[14.5px] leading-[1.75] text-[#0E0F10] break-keep">
                {session.description}
              </div>
            </div>
          )}

          {/* Refund Policy (Only if host wrote one) */}
          {session.refundPolicy && (
            <div className="space-y-1.5 border-t border-[#E6E5E0] pt-6">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5A5D62]">
                REFUND &amp; CANCELLATION
              </p>
              <p className="text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
                {session.refundPolicy}
              </p>
            </div>
          )}

          {/* Location Map + 1-Tap KakaoMap / NaverMap Navigation */}
          <div className="space-y-3 border-t border-[#E6E5E0] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5A5D62]">
                  LOCATION
                </p>
                <p className="mt-0.5 text-[15px] font-bold text-[#0E0F10]">
                  {session.locationName}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href={buildKakaoMapUrl(session.locationName, session.region)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                >
                  <Navigation className="h-3 w-3" />
                  카카오맵
                </a>
                <a
                  href={buildNaverMapUrl(session.locationName, session.region)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                >
                  <Navigation className="h-3 w-3" />
                  네이버지도
                </a>
              </div>
            </div>

            <MiniPinMap lat={coords.lat} lng={coords.lng} label={session.locationName} />
          </div>

          {/* Shared Photo Album Section */}
          <div className="border-t border-[#E6E5E0] pt-6">
            <SessionPhotoAlbum
              sessionId={session.id}
              sessionTitle={session.title}
              canUpload={canUploadPhoto}
              canManageAll={isManager}
            />
          </div>

          {/* Restrained Bottom Viral Conversion Banner */}
          <div className="flex flex-col items-start justify-between gap-3 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-5 sm:flex-row sm:items-center">
            <div>
              <p className="font-display text-[15px] font-extrabold text-[#0E0F10] break-keep">
                내 웰니스 세션도 30초 만에 무료로 열어보세요
              </p>
              <p className="mt-0.5 text-[12px] text-[#5A5D62]">
                결제 수수료 0% · 카카오 알림톡 · 9:16 인스타 포스터 · 공유 포토 앨범
              </p>
            </div>
            <Link
              href="/new"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-4 text-[12.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              세션 열기
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </article>

        {/* RIGHT: DESKTOP STICKY RSVP CARD */}
        <aside className="hidden lg:block lg:col-span-5">
          <div className="sticky top-20 rounded-[8px] border border-[#0E0F10] bg-white p-6">
            {renderRsvpBody()}
          </div>
        </aside>
      </div>

      {/* MOBILE FIXED 1-LINE ACTION BAR (ABOVE APP BOTTOM NAV OR CLEAN STANDALONE) */}
      <div className="fixed inset-x-0 bottom-[53px] z-30 border-t border-[#0E0F10] bg-white px-4 py-2.5 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-grotesk text-[15px] font-bold tabular-nums text-[#0E0F10]">
              {formatPriceLabel(session.pricingType, session.priceKrw)}
            </p>
            <p className="truncate text-[11px] text-[#5A5D62]">
              {myRegistration && statusInfo
                ? statusInfo.label
                : counts.spotsLeft > 0
                  ? `잔여 ${counts.spotsLeft}자리 · 수수료 0원`
                  : "정원 마감 · 대기 접수"}
            </p>
          </div>

          {myRegistration ? (
            <button
              type="button"
              onClick={openMobileSheet}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 text-[13px] font-bold text-white"
            >
              <Ticket className="h-3.5 w-3.5" />
              내 신청 · 패스
            </button>
          ) : !isAuthenticated ? (
            <button
              type="button"
              onClick={() => void handleKakaoOneSecLogin()}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[6px] bg-[#FEE500] px-4 text-[13px] font-bold text-[#191919]"
            >
              카카오 1초 참여
            </button>
          ) : (
            <button
              type="button"
              onClick={openMobileSheet}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 text-[13px] font-bold text-white"
            >
              참여 신청하기
            </button>
          )}
        </div>
      </div>

      {/* MOBILE RSVP BOTTOM SHEET */}
      {mobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="세션 참여 신청"
          className="fixed inset-0 z-50 flex items-end bg-[#0E0F10]/55 lg:hidden"
          onClick={closeMobileSheet}
        >
          <div
            className="max-h-[85vh] w-full overflow-y-auto rounded-t-[10px] border-t border-[#0E0F10] bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#E6E5E0] pb-3">
              <p className="truncate pr-4 font-display text-[16px] font-extrabold text-[#0E0F10]">
                {session.title}
              </p>
              <button
                type="button"
                onClick={closeMobileSheet}
                aria-label="닫기"
                className="rounded-[6px] border border-[#E6E5E0] p-1 text-[#5A5D62]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderRsvpBody()}
          </div>
        </div>
      )}

      {/* CHECKIN PASS MODAL */}
      {passOpen && myRegistration && (
        <CheckinPassModal
          session={session}
          host={host}
          registration={myRegistration}
          onClose={() => setPassOpen(false)}
        />
      )}
    </div>
  );
}
