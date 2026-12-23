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
  formatSessionDate,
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
  const [confirmingCancel, setConfirmingCancel] = useState(false);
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
        불러오는 중...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-[12px] border border-[#E6E3DC] bg-white p-8">
          <h1 className="font-display text-[19px] font-extrabold text-[#0E0F10]">
            초대장을 찾을 수 없습니다
          </h1>
          <div className="mt-5 flex items-center justify-center gap-2">
            <Link
              href="/explore"
              className="inline-flex h-10 items-center rounded-[8px] border border-[#D8D4CA] px-4 text-[13px] font-semibold text-[#0E0F10]"
            >
              캘린더
            </Link>
            <Link
              href="/new"
              className="inline-flex h-10 items-center rounded-[8px] bg-[#0B0C0B] px-4 text-[13px] font-bold text-white"
            >
              세션 만들기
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
  const isUrgent = counts.spotsLeft > 0 && counts.spotsLeft <= 4;

  const returnPathWithRsvp = `/s/${encodeURIComponent(session.slug)}?rsvp=1${
    refParam ? `&ref=${encodeURIComponent(refParam)}` : ""
  }`;

  const handleKakaoOneSecLogin = async () => {
    setKakaoRedirecting(true);
    try {
      const res = await signInWithOAuth("kakao", returnPathWithRsvp);
      if (!res.ok) {
        showToast(res.message, "error");
        openAuthModal("로그인 후 신청을 완료하세요.", returnPathWithRsvp);
      }
    } finally {
      setKakaoRedirecting(false);
    }
  };

  const handleCopyAccount = () => {
    if (!session.bankAccountNotice) return;
    navigator.clipboard?.writeText(session.bankAccountNotice);
    showToast("계좌번호 복사 완료", "dark");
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
    showToast("초대 링크 복사 완료", "dark");
  };

  const handleSubmitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      void handleKakaoOneSecLogin();
      return;
    }
    if (requireWaiver && !waiverChecked) {
      showToast("안전 면책에 동의해 주세요.", "error");
      return;
    }
    if (session.customQuestionLabel && !customAnswer.trim()) {
      showToast("사전 질문에 답변해 주세요.", "error");
      return;
    }
    if (isPaidOrDeposit && !depositorName.trim()) {
      showToast("입금자명을 입력해 주세요.", "error");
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

  const handleConfirmCancel = async () => {
    if (!myRegistration) return;
    setCancelling(true);
    try {
      await cancelMyRegistration(myRegistration.id);
      setConfirmingCancel(false);
    } finally {
      setCancelling(false);
    }
  };

  const renderRsvpBody = (hidePriceHeader = false) => {
    // 1. ALREADY REGISTERED
    if (myRegistration && statusInfo) {
      return (
        <div data-testid="post-rsvp-card" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#0B0C0B] px-2.5 py-1 text-[11.5px] font-bold text-white">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#E8451E]" />
              {statusInfo.label}
            </span>
            <span className="font-mono text-[12px] font-bold tabular-nums text-[#5A5D62]">
              {myRegistration.checkinCode}
            </span>
          </div>

          {myRegistration.status === "pending_payment" && isPaidOrDeposit && (
            <div className="space-y-2.5 rounded-[10px] border border-[#E8451E]/35 bg-[#FAF9F7] p-3.5">
              <p className="font-grotesk text-[15px] font-bold tabular-nums text-[#0E0F10]">
                {formatPriceLabel(session.pricingType, session.priceKrw)}{" "}
                <span className="text-[11.5px] font-medium text-[#5A5D62]">수수료 0원</span>
              </p>
              {session.bankAccountNotice && (
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="flex w-full items-center justify-between gap-2 rounded-[8px] border border-[#D8D4CA] bg-white px-3 py-2 text-left text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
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
                  className="flex w-full items-center justify-center gap-1.5 rounded-[8px] bg-[#0B0C0B] py-2.5 text-[12.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
                >
                  {detectTransferLinkLabel(session.paymentLink)}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          {isConfirmed && (session.exactMeetingNote || session.openchatUrl) && (
            <div className="space-y-2 rounded-[10px] border border-[#E6E3DC] bg-[#FAF9F7] p-3.5 text-[12.5px]">
              <p className="text-[11.5px] font-bold text-[#E8451E]">확정자 안내</p>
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
                  오픈채팅 입장
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPassOpen(true)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[8px] bg-[#0B0C0B] text-[12.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              <Ticket className="h-3.5 w-3.5" />
              체크인 패스
            </button>
            <button
              type="button"
              onClick={() => void handleShareSession()}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[8px] border border-[#D8D4CA] bg-white text-[12.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
            >
              <Share2 className="h-3.5 w-3.5" />
              공유
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={buildGoogleCalendarUrl(session)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-[8px] border border-[#E6E3DC] bg-[#FAF9F7] text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
            >
              <Calendar className="h-3.5 w-3.5" />
              Google
            </a>
            <button
              type="button"
              onClick={() => downloadSessionIcs(session)}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-[8px] border border-[#E6E3DC] bg-[#FAF9F7] text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
            >
              <Calendar className="h-3.5 w-3.5" />
              Apple (.ics)
            </button>
          </div>

          {/* 2-Step Inline Self-Cancel Confirmation */}
          <div className="border-t border-[#E6E3DC] pt-3 text-[12px]">
            {confirmingCancel ? (
              <div
                data-testid="inline-cancel-confirm"
                className="flex items-center justify-between gap-2 rounded-[8px] border border-[#0E0F10] bg-[#FAF9F7] px-3 py-2"
              >
                <span className="font-bold text-[#0E0F10]">신청을 취소할까요?</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={() => setConfirmingCancel(false)}
                    className="rounded-[5px] border border-[#D8D4CA] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#5A5D62]"
                  >
                    유지
                  </button>
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={() => void handleConfirmCancel()}
                    className="rounded-[5px] bg-[#E8451E] px-2.5 py-1 text-[11.5px] font-bold text-white disabled:opacity-50"
                  >
                    {cancelling ? "취소 중" : "취소 확정"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <Link
                  href="/my"
                  className="font-semibold text-[#0E0F10] hover:text-[#E8451E]"
                >
                  내 공간 →
                </Link>
                {myRegistration.status !== "attended" && (
                  <button
                    type="button"
                    disabled={cancelLocked}
                    onClick={() => setConfirmingCancel(true)}
                    className="text-[#8E9298] hover:text-[#E8451E] disabled:opacity-40"
                  >
                    {cancelLocked ? "취소 마감" : "신청 취소"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 2. NOT AUTHENTICATED — KAKAO 1-SEC RSVP
    if (!isAuthenticated) {
      return (
        <div data-testid="guest-kakao-rsvp-box" className="space-y-3.5">
          {!hidePriceHeader && (
            <div className="flex items-baseline justify-between">
              <p className="font-grotesk text-[22px] font-bold tabular-nums tracking-[-0.03em] text-[#0E0F10]">
                {formatPriceLabel(session.pricingType, session.priceKrw)}
              </p>
              <span className="font-mono text-[12px] font-semibold tabular-nums text-[#5A5D62]">
                {counts.spotsLeft > 0 ? (
                  <span className={isUrgent ? "text-[#E8451E] font-bold" : ""}>
                    잔여 {counts.spotsLeft}자리
                  </span>
                ) : (
                  "대기 접수"
                )}
              </span>
            </div>
          )}

          <button
            type="button"
            data-testid="invite-kakao-rsvp-btn"
            disabled={kakaoRedirecting}
            onClick={() => void handleKakaoOneSecLogin()}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-[8px] bg-[#FEE500] text-[14.5px] font-bold text-[#191919] transition-colors hover:bg-[#F5DC00] disabled:opacity-60"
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

          <button
            type="button"
            onClick={() => openAuthModal("", returnPathWithRsvp)}
            className="w-full text-center text-[12px] font-medium text-[#8E9298] hover:text-[#0E0F10]"
          >
            이메일 · Google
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
        {!hidePriceHeader && (
          <div className="flex items-baseline justify-between">
            <p className="font-grotesk text-[22px] font-bold tabular-nums tracking-[-0.03em] text-[#0E0F10]">
              {formatPriceLabel(session.pricingType, session.priceKrw)}
            </p>
            <span className="font-mono text-[12px] font-semibold tabular-nums text-[#5A5D62]">
              {counts.spotsLeft > 0 ? `잔여 ${counts.spotsLeft}자리` : "대기 접수"}
            </span>
          </div>
        )}

        {isPaidOrDeposit && (
          <div className="space-y-2.5 rounded-[10px] border border-[#E6E3DC] bg-[#FAF9F7] p-3.5">
            <p className="text-[11.5px] font-bold text-[#0E0F10]">
              직접 송금 · 수수료 0원
            </p>
            {session.bankAccountNotice && (
              <button
                type="button"
                onClick={handleCopyAccount}
                className="flex w-full items-center justify-between gap-2 rounded-[8px] border border-[#D8D4CA] bg-white px-3 py-2 text-left text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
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
                className="flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#0E0F10] bg-white py-2 text-[12.5px] font-bold text-[#0E0F10] transition-colors hover:bg-[#0B0C0B] hover:text-white"
              >
                {detectTransferLinkLabel(session.paymentLink)}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <input
              id="rsvp-depositor"
              aria-label="입금자명"
              type="text"
              required
              value={depositorName}
              onChange={(e) => setDepositorOverride(e.target.value)}
              placeholder="입금자명 *"
              className="w-full rounded-[8px] border border-[#D8D4CA] bg-white px-3 py-2 text-[13px] text-[#0E0F10] focus:border-[#0E0F10] focus:outline-none"
            />
          </div>
        )}

        <input
          id="rsvp-phone"
          aria-label="연락처"
          type="tel"
          value={phone}
          onChange={(e) => setPhoneOverride(e.target.value)}
          placeholder="연락처 (010-1234-5678)"
          className="w-full rounded-[8px] border border-[#D8D4CA] bg-[#FAF9F7] px-3 py-2.5 text-[13px] tabular-nums text-[#0E0F10] focus:border-[#0E0F10] focus:bg-white focus:outline-none"
        />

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
              placeholder="답변 입력"
              className="w-full rounded-[8px] border border-[#D8D4CA] bg-[#FAF9F7] px-3 py-2.5 text-[13px] text-[#0E0F10] focus:border-[#0E0F10] focus:bg-white focus:outline-none"
            />
          </div>
        )}

        {requireWaiver && (
          <div className="space-y-1.5">
            <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#0E0F10]">
              <input
                type="checkbox"
                checked={waiverChecked}
                onChange={(e) => setWaiverChecked(e.target.checked)}
                className="h-4 w-4 rounded-[3px] accent-[#0B0C0B]"
              />
              <span>
                안전 면책 동의{" "}
                <button
                  type="button"
                  onClick={() => setWaiverOpen((v) => !v)}
                  className="font-semibold text-[#5A5D62] underline"
                >
                  {waiverOpen ? "접기" : "보기"}
                </button>
              </span>
            </label>
            {waiverOpen && (
              <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-[8px] border border-[#E6E3DC] bg-[#FAF9F7] p-3 font-sans text-[11px] leading-relaxed text-[#5A5D62]">
                {session.waiverText || DEFAULT_WAIVER_TEXT}
              </pre>
            )}
          </div>
        )}

        <button
          type="submit"
          data-testid="submit-rsvp-btn"
          disabled={submitting}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-[8px] bg-[#0B0C0B] text-[14.5px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-50"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {counts.spotsLeft <= 0
            ? "대기 등록"
            : isPaidOrDeposit
              ? "참여 신청"
              : session.approvalRequired
                ? "승인 요청"
                : "참여 확정"}
        </button>
      </form>
    );
  };

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-6 pb-36 sm:px-6 sm:py-10 sm:pb-24 lg:pb-16">
      {isStaff && (
        <div className="mb-5 flex items-center justify-between gap-2 rounded-[10px] border border-[#0B0C0B] bg-[#0B0C0B] px-4 py-2.5 text-[12.5px] text-white">
          <span className="font-bold">호스트 · 운영진</span>
          <Link
            href={`/manage/${session.id}`}
            className="inline-flex items-center gap-1 font-bold text-[#E8451E] hover:underline"
          >
            운영 룸
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* LEFT: EDITORIAL BODY */}
        <article className="space-y-8 lg:col-span-7">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-[12px] border border-[#E6E3DC] bg-[#F1EFEA]">
            <img
              src={session.posterUrl || "/posters/run-club.jpg"}
              alt={session.title}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 font-mono text-[11.5px] font-semibold text-[#5A5D62]">
              <span className="inline-flex items-center gap-1.5">
                <span className="rounded-[5px] bg-[#F1EFEA] px-2 py-0.5 text-[#0E0F10]">
                  {sport.shortLabel}
                </span>
                {session.region && <span>{session.region}</span>}
              </span>
              <button
                type="button"
                onClick={() => void handleShareSession()}
                className="inline-flex items-center gap-1 text-[#0E0F10] transition-colors hover:text-[#E8451E]"
              >
                <Share2 className="h-3.5 w-3.5" />
                공유
              </button>
            </div>

            <h1 className="font-display text-[26px] font-extrabold leading-[1.18] tracking-[-0.035em] text-[#0E0F10] break-keep sm:text-[34px]">
              {session.title}
            </h1>

            {session.subtitle && (
              <p className="text-[15px] leading-relaxed text-[#5A5D62] break-keep">
                {session.subtitle}
              </p>
            )}

            <div className="space-y-3 rounded-[10px] border border-[#E6E3DC] bg-white p-4 text-[14px]">
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#8E9298]" />
                <div>
                  <p className="font-grotesk font-bold tabular-nums text-[#0E0F10]">
                    {formatSessionDateLong(effectiveStart)}
                  </p>
                  <p className="text-[12.5px] text-[#5A5D62]">
                    {formatDurationKo(session.durationMin)}
                    {session.approvalRequired ? " · 승인제" : ""}
                    {session.visibility === "members_only" ? " · 정회원 전용" : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-[#E6E3DC] pt-3">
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

          {host && (
            <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[#E6E3DC] bg-white p-4">
              <Link
                href={`/@${host.handle}`}
                className="group flex min-w-0 items-center gap-3"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] bg-[#0B0C0B] font-grotesk text-[13px] font-bold text-white">
                  {host.avatarInitials}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-[15px] font-extrabold text-[#0E0F10] group-hover:text-[#E8451E]">
                    {host.name}
                  </p>
                  <p className="truncate font-mono text-[11.5px] text-[#8E9298]">
                    /@{host.handle} · 구독 {host.followerCount}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => void toggleFollowHost(host.id)}
                className={`h-9 shrink-0 rounded-[8px] border px-3.5 text-[12px] font-bold transition-colors ${
                  isFollowingHost
                    ? "border-[#0B0C0B] bg-[#0B0C0B] text-white"
                    : "border-[#D8D4CA] bg-white text-[#0E0F10] hover:border-[#0E0F10]"
                }`}
              >
                {isFollowingHost ? "구독 중" : "구독"}
              </button>
            </div>
          )}

          {session.hostAnnouncement && (
            <div className="rounded-[10px] border border-[#E6E3DC] border-l-2 border-l-[#E8451E] bg-white px-4 py-3.5 text-[13px] leading-relaxed text-[#0E0F10] break-keep">
              <p className="text-[11.5px] font-bold text-[#E8451E]">호스트 공지</p>
              <p className="mt-1 whitespace-pre-line">{session.hostAnnouncement}</p>
            </div>
          )}

          {/* 함께하는 사람 */}
          <div className="space-y-3 border-t border-[#E6E3DC] pt-6">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-1.5 font-display text-[17px] font-extrabold text-[#0E0F10]">
                <Users className="h-4 w-4 text-[#5A5D62]" />
                함께하는 사람{" "}
                <span className="font-grotesk text-[14.5px] font-semibold tabular-nums text-[#8E9298]">
                  {counts.confirmed}/{session.capacity}
                </span>
              </h2>
              {attendees.length > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAllAttendees((v) => !v)}
                  className="text-[12px] font-semibold text-[#5A5D62] hover:text-[#0E0F10]"
                >
                  {showAllAttendees ? "접기" : "전체"}
                </button>
              )}
            </div>

            {attendees.length === 0 ? (
              <p className="text-[13px] text-[#8E9298]">첫 참여자가 되어보세요.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(showAllAttendees ? attendees : attendees.slice(0, 8)).map(
                  (att, idx) => (
                    <div
                      key={`${att.displayName}-${idx}`}
                      className="inline-flex items-center gap-2 rounded-[8px] border border-[#E6E3DC] bg-white px-2.5 py-1.5 text-[12px]"
                    >
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-[5px] bg-[#0B0C0B] font-grotesk text-[9.5px] font-bold text-white">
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

          {session.description && (
            <div className="space-y-2 border-t border-[#E6E3DC] pt-6">
              <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">소개</h2>
              <div className="whitespace-pre-line text-[14.5px] leading-[1.75] text-[#0E0F10] break-keep">
                {session.description}
              </div>
            </div>
          )}

          {session.refundPolicy && (
            <div className="space-y-1.5 border-t border-[#E6E3DC] pt-6">
              <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
                환불 안내
              </h2>
              <p className="text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
                {session.refundPolicy}
              </p>
            </div>
          )}

          <div className="space-y-3 border-t border-[#E6E3DC] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">장소</h2>
              <div className="flex items-center gap-1.5">
                <a
                  href={buildKakaoMapUrl(session.locationName, session.region)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#D8D4CA] bg-white px-3 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                >
                  <Navigation className="h-3 w-3" />
                  카카오맵
                </a>
                <a
                  href={buildNaverMapUrl(session.locationName, session.region)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#D8D4CA] bg-white px-3 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                >
                  <Navigation className="h-3 w-3" />
                  네이버지도
                </a>
              </div>
            </div>

            <MiniPinMap lat={coords.lat} lng={coords.lng} label={session.locationName} />
          </div>

          <div className="border-t border-[#E6E3DC] pt-6">
            <SessionPhotoAlbum
              sessionId={session.id}
              sessionTitle={session.title}
              canUpload={canUploadPhoto}
              canManageAll={isManager}
            />
          </div>

          {/* Single 1-Line Restrained Viral Hook */}
          <div className="border-t border-[#E6E3DC] pt-5">
            <Link
              href="/new"
              className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#5A5D62] transition-colors hover:text-[#E8451E]"
            >
              내 세션도 30초 만에 열기 →
            </Link>
          </div>
        </article>

        {/* RIGHT: DESKTOP STICKY OBSIDIAN TICKET CARD */}
        <aside className="hidden lg:block lg:col-span-5">
          <div
            data-testid="obsidian-ticket-card"
            className="sticky top-20 overflow-hidden rounded-[12px] border border-[#0E0F10]/12 bg-white"
          >
            {/* Obsidian Header Band */}
            <div className="space-y-3 bg-[#0B0C0B] p-5 text-white">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-grotesk text-[24px] font-extrabold leading-none tabular-nums tracking-[-0.03em] text-white">
                  {formatPriceLabel(session.pricingType, session.priceKrw)}
                </p>
                <span className="font-mono text-[12px] font-bold tabular-nums">
                  {counts.spotsLeft > 0 ? (
                    <span className={isUrgent ? "text-[#E8451E]" : "text-white/75"}>
                      잔여 {counts.spotsLeft}자리
                    </span>
                  ) : (
                    <span className="text-white/60">대기 접수</span>
                  )}
                </span>
              </div>

              <p className="truncate text-[12.5px] text-white/75 tabular-nums">
                {formatSessionDate(effectiveStart)} · {session.locationName}
              </p>

              <div className="flex items-center gap-2.5 border-t border-white/10 pt-3">
                {attendees.length > 0 && (
                  <div className="flex -space-x-1.5">
                    {attendees.slice(0, 5).map((att, idx) => (
                      <span
                        key={`${att.displayName}-mini-${idx}`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-[5px] border border-[#0B0C0B] bg-white/15 font-grotesk text-[9.5px] font-bold text-white"
                      >
                        {att.avatarInitials}
                      </span>
                    ))}
                  </div>
                )}
                <span className="text-[11.5px] font-medium tabular-nums text-white/70">
                  {counts.confirmed}/{session.capacity}명 참여 중
                </span>
              </div>
            </div>

            {/* White Ticket Body */}
            <div className="p-5">{renderRsvpBody(true)}</div>
          </div>
        </aside>
      </div>

      {/* MOBILE / TABLET FIXED OBSIDIAN ACTION BAR (Flush above 55px 4-tab bar on mobile, bottom-0 on tablet) */}
      <div
        data-testid="invite-mobile-bar"
        className="fixed inset-x-0 bottom-[calc(55px+env(safe-area-inset-bottom))] sm:bottom-0 z-30 border-t border-white/15 bg-[#0B0C0B] px-4 py-2.5 text-white sm:pb-[calc(0.625rem+env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-grotesk text-[15.5px] font-bold tabular-nums text-white">
              {formatPriceLabel(session.pricingType, session.priceKrw)}
            </p>
            <p
              className={`truncate text-[11px] font-semibold tabular-nums ${
                !myRegistration && isUrgent ? "text-[#E8451E]" : "text-white/70"
              }`}
            >
              {myRegistration && statusInfo
                ? statusInfo.label
                : counts.spotsLeft > 0
                  ? `잔여 ${counts.spotsLeft}자리`
                  : "대기 접수"}
            </p>
          </div>

          {myRegistration ? (
            <button
              type="button"
              onClick={openMobileSheet}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] bg-white px-4 text-[13px] font-bold text-[#0B0C0B]"
            >
              <Ticket className="h-3.5 w-3.5" />
              내 패스
            </button>
          ) : !isAuthenticated ? (
            <button
              type="button"
              onClick={() => void handleKakaoOneSecLogin()}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] bg-[#FEE500] px-4 text-[13px] font-bold text-[#191919]"
            >
              카카오 1초 참여
            </button>
          ) : (
            <button
              type="button"
              onClick={openMobileSheet}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] bg-white px-5 text-[13px] font-bold text-[#0B0C0B]"
            >
              참여 신청
            </button>
          )}
        </div>
      </div>

      {/* MOBILE RSVP SHEET */}
      {mobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="세션 참여 신청"
          className="fixed inset-0 z-50 flex items-end bg-[#0B0C0B]/65 lg:hidden"
          onClick={closeMobileSheet}
        >
          <div
            className="max-h-[85vh] w-full overflow-y-auto rounded-t-[12px] border-t border-[#0E0F10] bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#E6E3DC] pb-3">
              <p className="truncate pr-4 font-display text-[16px] font-extrabold text-[#0E0F10]">
                {session.title}
              </p>
              <button
                type="button"
                onClick={closeMobileSheet}
                aria-label="닫기"
                className="rounded-[8px] border border-[#E6E3DC] p-1 text-[#5A5D62]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderRsvpBody(false)}
          </div>
        </div>
      )}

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
