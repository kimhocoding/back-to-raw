"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Lock,
  MapPin,
  MessageSquareText,
  Navigation,
  Share2,
  Star,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  AttributionRef,
  DEFAULT_WAIVER_TEXT,
  getPillarConfig,
  getPillarForCategory,
  PublicAttendee,
  WELCOME_TAG_LABELS,
} from "@/lib/types";
import {
  buildGoogleCalendarUrl,
  buildHostSessionInviteUrl,
  buildKakaoGroupShareText,
  buildKakaoMapUrl,
  buildNaverMapUrl,
  detectTransferLinkLabel,
  downloadSessionIcs,
  formatPriceLabel,
  formatSessionDate,
  formatSessionDateLong,
  getEffectiveSessionStart,
  getStatusLabel,
  isCancelDeadlinePassed,
  isPastSingleSession,
  normalizeKrPhone,
  safeDecodeSlug,
} from "@/lib/format";
import { getSessionCoords } from "@/lib/geo";
import { MiniPinMap } from "@/components/MiniPinMap";
import { CheckinPassModal } from "@/components/CheckinPassModal";
import { SessionPhotoAlbum } from "@/components/SessionPhotoAlbum";
import { PillarIcon } from "@/components/PineIcons";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";
import { createClient } from "@/lib/supabase/client";

interface SessionInviteClientProps {
  slug: string;
}

type DetailTab = "intro" | "location" | "photos";

const AVATAR_TONES = ["bg-[#1B4332]", "bg-[#2D6A4F]", "bg-[#53635A]"] as const;
const MEMBER_INVITE_TTL_MS = 24 * 60 * 60 * 1000;

function getInviteStorageKey(slug: string): string {
  return `btr_member_invite:${slug}`;
}

function readStoredMemberInvite(slug: string): string {
  if (typeof window === "undefined" || !slug) return "";
  try {
    const raw = window.localStorage.getItem(getInviteStorageKey(slug));
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { code?: string; savedAt?: number };
    if (
      typeof parsed?.code === "string" &&
      parsed.code.trim() &&
      typeof parsed?.savedAt === "number" &&
      Date.now() - parsed.savedAt < MEMBER_INVITE_TTL_MS
    ) {
      return parsed.code.trim();
    }
    window.localStorage.removeItem(getInviteStorageKey(slug));
  } catch {
    // ignore storage errors
  }
  return "";
}

function persistMemberInvite(slug: string, code: string) {
  if (typeof window === "undefined" || !slug || !code.trim()) return;
  try {
    window.localStorage.setItem(
      getInviteStorageKey(slug),
      JSON.stringify({ code: code.trim(), savedAt: Date.now() })
    );
  } catch {
    // ignore storage errors
  }
}

function clearStoredMemberInvite(slug: string) {
  if (typeof window === "undefined" || !slug) return;
  try {
    window.localStorage.removeItem(getInviteStorageKey(slug));
    window.dispatchEvent(new Event("btr-member-invite-change"));
  } catch {
    // ignore storage errors
  }
}

function subscribeMemberInvite(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("btr-member-invite-change", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("btr-member-invite-change", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function SessionInviteClient({ slug }: SessionInviteClientProps) {
  const searchParams = useSearchParams();
  const decodedSlug = safeDecodeSlug(slug);
  const autoOpenRsvp = searchParams.get("rsvp") === "1";
  const refParam = searchParams.get("ref");
  const urlInviteParam = (searchParams.get("invite") ?? "").trim();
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
    sessions,
    registrations,
    crewMembers,
    reviews,
    followedHostIds,
    getSessionBySlug,
    getHostById,
    getSessionCounts,
    getPhotosBySessionId,
    getWaitlistPosition,
    canStaffSession,
    canManageSession,
    applyToSession,
    applyToCrew,
    cancelMyRegistration,
    toggleFollowHost,
    fetchSessionAttendees,
    addReview,
    signInWithOAuth,
    openAuthModal,
    showToast,
  } = useApp();

  const session = getSessionBySlug(decodedSlug);
  const host = session ? getHostById(session.hostId) : undefined;
  const tabsRef = useRef<HTMLDivElement | null>(null);

  const [activeTab, setActiveTab] = useState<DetailTab>("intro");
  const [attendees, setAttendees] = useState<PublicAttendee[]>([]);
  const [showAllAttendees, setShowAllAttendees] = useState(false);

  const [sheetManuallyOpened, setSheetManuallyOpened] = useState(false);
  const [sheetDismissed, setSheetDismissed] = useState(false);
  const [selectedTierName, setSelectedTierName] = useState<string | null>(null);
  const [phoneOverride, setPhoneOverride] = useState<string | null>(null);
  const [depositorName, setDepositorName] = useState("");
  const [customAnswer, setCustomAnswer] = useState("");
  const [waiverChecked, setWaiverChecked] = useState(true);
  const [waiverOpen, setWaiverOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [kakaoRedirecting, setKakaoRedirecting] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewContent, setReviewContent] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [nowMs] = useState<number>(() => Date.now());
  const [verifiedTokenKey, setVerifiedTokenKey] = useState<string | null>(null);
  const [verifiedTokenResult, setVerifiedTokenResult] = useState(false);
  const [crewJoinAnswer, setCrewJoinAnswer] = useState("");
  const [applyingCrew, setApplyingCrew] = useState(false);

  const storedInviteParam = useSyncExternalStore(
    subscribeMemberInvite,
    () => readStoredMemberInvite(decodedSlug),
    () => ""
  );

  // Persist URL invite token across Kakao OAuth, /onboarding, header login & reloads
  useEffect(() => {
    if (!decodedSlug || !urlInviteParam) return;
    persistMemberInvite(decodedSlug, urlInviteParam);
    window.dispatchEvent(new Event("btr-member-invite-change"));
  }, [decodedSlug, urlInviteParam]);

  const inviteParam = urlInviteParam || storedInviteParam;

  // For host/staff viewing a members_only invite page without ?invite= in the URL bar,
  // auto-attach ?ref=host&invite=<CODE> so copying the browser address bar also works 100%.
  const hostAutoSyncCode =
    session &&
    session.visibility === "members_only" &&
    canStaffSession(session.id) &&
    session.memberInviteCode?.trim()
      ? session.memberInviteCode.trim()
      : "";

  useEffect(() => {
    if (typeof window === "undefined" || !hostAutoSyncCode || urlInviteParam) return;
    try {
      const nextUrl = new URL(window.location.href);
      if (!nextUrl.searchParams.get("ref")) {
        nextUrl.searchParams.set("ref", "host");
      }
      nextUrl.searchParams.set("invite", hostAutoSyncCode);
      window.history.replaceState(window.history.state, "", nextUrl.toString());
    } catch {
      // ignore history errors
    }
  }, [hostAutoSyncCode, urlInviteParam]);

  const memberInviteTokenKey =
    session && session.visibility === "members_only" && inviteParam
      ? `${session.id}:${inviteParam}`
      : "";
  const checkingInviteToken =
    Boolean(memberInviteTokenKey) && verifiedTokenKey !== memberInviteTokenKey;
  const validMemberInvite =
    Boolean(memberInviteTokenKey) &&
    verifiedTokenKey === memberInviteTokenKey &&
    verifiedTokenResult;

  useEffect(() => {
    if (!memberInviteTokenKey || !session?.id || !inviteParam) return;
    let cancelled = false;

    const run = async () => {
      const supabase = createClient();
      if (!supabase) {
        if (!cancelled) {
          setVerifiedTokenKey(memberInviteTokenKey);
          setVerifiedTokenResult(false);
        }
        return;
      }
      try {
        const { data, error } = await supabase.rpc("verify_member_invite_token", {
          p_session_id: session.id,
          p_invite_code: inviteParam,
        });
        if (!cancelled) {
          const isOk = !error && data === true;
          setVerifiedTokenKey(memberInviteTokenKey);
          setVerifiedTokenResult(isOk);
          if (!isOk && !urlInviteParam) {
            clearStoredMemberInvite(decodedSlug);
          }
        }
      } catch {
        if (!cancelled) {
          setVerifiedTokenKey(memberInviteTokenKey);
          setVerifiedTokenResult(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [memberInviteTokenKey, session?.id, inviteParam, urlInviteParam, decodedSlug]);

  // Sync URL hash (#photos / #location) on mount & hashchange
  useEffect(() => {
    const syncFromHash = () => {
      const h = window.location.hash.replace(/^#/, "");
      if (h === "photos") setActiveTab("photos");
      else if (h === "location") setActiveTab("location");
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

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
  const mobileSheetOpen =
    sheetManuallyOpened ||
    (autoOpenRsvp &&
      isAuthenticated &&
      Boolean(session) &&
      !myRegistration &&
      !sheetDismissed);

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
      <div className="bg-[#FAFBF9]">
        <div className="mx-auto max-w-[1060px] px-4 py-20 text-center text-sm text-[#53635A] sm:px-7">
          불러오는 중...
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="bg-[#FAFBF9]">
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <div className="flex flex-col items-center rounded-[22px] border border-[#121F18]/[0.08] bg-white p-8 shadow-[0_14px_34px_-22px_rgba(18,31,24,0.16)]">
            <RawPebbleCharacter variant="default" size={64} />
            <h1 className="mt-4 font-display text-[19px] font-bold text-[#121F18]">
              초대장을 찾을 수 없습니다
            </h1>
            <div className="mt-5 flex items-center justify-center gap-2">
              <Link
                href="/explore"
                className="inline-flex h-10 items-center rounded-full border border-[#121F18]/[0.12] bg-white px-4 text-[13px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
              >
                캘린더
              </Link>
              <Link
                href="/new"
                className="inline-flex h-10 items-center rounded-full bg-[#1B4332] px-4 text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
              >
                세션 만들기
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const counts = getSessionCounts(session.id);
  const photos = getPhotosBySessionId(session.id);
  const pillarId = getPillarForCategory(session.sportCategory);
  const pillarCfg = getPillarConfig(pillarId);
  const coords = getSessionCoords(session);
  const effectiveStart = getEffectiveSessionStart(session);
  const ticketTiers = session.ticketTiers ?? [];
  const activeTier =
    ticketTiers.length > 0
      ? ticketTiers.find((t) => t.name === selectedTierName) ?? ticketTiers[0]
      : null;
  const effectivePriceKrw = activeTier ? activeTier.priceKrw : session.priceKrw;
  const isPaidOrDeposit =
    (session.pricingType === "paid" || session.pricingType === "deposit") &&
    effectivePriceKrw > 0;
  const requireWaiver = session.requireWaiver !== false;
  const isStaff = canStaffSession(session.id);
  const isManager = canManageSession(session.id);
  const isMembersOnly = session.visibility === "members_only";
  const isHostOwner = Boolean(
    host && isAuthenticated && host.ownerId === currentUser.id
  );
  const myCrewMembership =
    isAuthenticated && host
      ? crewMembers.find(
          (m) => m.hostId === host.id && m.userId === currentUser.id
        )
      : undefined;
  const hasMemberAccess =
    !isMembersOnly ||
    isStaff ||
    isHostOwner ||
    myCrewMembership?.status === "active" ||
    validMemberInvite;
  const showValidInviteBadge =
    isMembersOnly &&
    validMemberInvite &&
    !isStaff &&
    !isHostOwner &&
    myCrewMembership?.status !== "active";
  const isConfirmed =
    myRegistration?.status === "confirmed" ||
    myRegistration?.status === "attended";
  const canUploadPhoto = isStaff || isConfirmed;
  const isFollowingHost = host ? followedHostIds.includes(host.id) : false;
  const waitPos = myRegistration
    ? getWaitlistPosition(myRegistration.id)
    : undefined;
  const statusInfo = myRegistration
    ? getStatusLabel(myRegistration.status, session, waitPos)
    : null;
  const cancelLocked = myRegistration
    ? isCancelDeadlinePassed(session, myRegistration.status)
    : false;
  const isUrgent = counts.spotsLeft > 0 && counts.spotsLeft <= 4;
  const fillRatio =
    session.capacity > 0
      ? Math.min(100, Math.round((counts.confirmed / session.capacity) * 100))
      : 0;
  const priceLabel = formatPriceLabel(session.pricingType, effectivePriceKrw);

  const returnParams = new URLSearchParams({ rsvp: "1" });
  if (refParam) returnParams.set("ref", refParam);
  if (inviteParam) returnParams.set("invite", inviteParam);
  const returnPathWithRsvp = `/s/${encodeURIComponent(session.slug)}?${returnParams.toString()}`;

  const handleJumpToLocation = () => {
    setActiveTab("location");
    window.requestAnimationFrame(() => {
      tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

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

  const handleCopyCheckinCode = () => {
    if (!myRegistration) return;
    navigator.clipboard?.writeText(myRegistration.checkinCode);
    showToast(`체크인 코드 ${myRegistration.checkinCode} 복사 완료`, "dark");
  };

  const copyTextSafely = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fall through to execCommand fallback
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const getInviteShareUrl = () => {
    const origin =
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin
        : "https://backtoraw.kr";
    if (session.visibility === "members_only") {
      if (isStaff && session.memberInviteCode?.trim()) {
        return buildHostSessionInviteUrl(session, origin);
      }
      if (validMemberInvite && inviteParam) {
        return `${origin}/s/${encodeURIComponent(session.slug)}?invite=${encodeURIComponent(inviteParam)}`;
      }
    }
    return `${origin}/s/${encodeURIComponent(session.slug)}`;
  };

  const handleCopyInviteLink = async () => {
    const shareUrl = getInviteShareUrl();
    const ok = await copyTextSafely(shareUrl);
    if (ok) {
      setCopiedLink(true);
      showToast("초대 링크 복사 완료", "dark");
      window.setTimeout(() => setCopiedLink(false), 2000);
    } else {
      showToast("링크를 길게 눌러 복사해 주세요.", "error");
    }
  };

  const handleCopyGroupNotice = async () => {
    const shareUrl = getInviteShareUrl();
    const notice = buildKakaoGroupShareText(session, host, shareUrl);
    const ok = await copyTextSafely(notice);
    if (ok) {
      setCopiedNotice(true);
      showToast("단톡 공지 복사 완료", "dark");
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } else {
      showToast("복사에 실패했습니다. 다시 시도해 주세요.", "error");
    }
  };

  const handleNativeShareSession = async () => {
    const shareUrl = getInviteShareUrl();
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: session.title,
          text: `${formatSessionDateLong(effectiveStart)} · ${session.locationName}`,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }
    await handleCopyInviteLink();
  };

  const handleOpenShareModal = () => {
    setCopiedLink(false);
    setCopiedNotice(false);
    setShareModalOpen(true);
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
    const hasPreQuestion =
      Boolean(session.customQuestionLabel) ||
      Boolean(session.preQuestionOptions && session.preQuestionOptions.length > 0);
    if (hasPreQuestion && !customAnswer.trim()) {
      showToast(
        session.preQuestionOptions && session.preQuestionOptions.length > 0
          ? "사전 질문 선택지를 선택해 주세요."
          : "사전 질문에 답변해 주세요.",
        "error"
      );
      return;
    }
    if (isPaidOrDeposit && !depositorName.trim()) {
      showToast("송금자 이름을 입력해 주세요.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await applyToSession({
        sessionId: session.id,
        selectedOption: activeTier ? activeTier.name : "일반 참여",
        customAnswer: customAnswer.trim(),
        emergencyContact: normalizeKrPhone(phone),
        depositorName: isPaidOrDeposit ? depositorName.trim() : "",
        refType,
        paymentMethod: isPaidOrDeposit ? "bank_transfer" : "none",
        inviteCode: inviteParam,
      });
      if (res.ok) {
        closeMobileSheet();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyCrewMembership = async () => {
    if (!host || applyingCrew) return;
    setApplyingCrew(true);
    try {
      await applyToCrew(
        host.id,
        crewJoinAnswer.trim(),
        currentUser.emergencyContact || ""
      );
    } finally {
      setApplyingCrew(false);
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

  // Build concise sport meta chips (only existing values)
  const metaChips: string[] = [];
  if (session.sportMeta?.distanceKm) {
    metaChips.push(`거리 ${session.sportMeta.distanceKm}km`);
  }
  if (session.sportMeta?.elevationGainM) {
    metaChips.push(`획득고도 +${session.sportMeta.elevationGainM}m`);
  }
  if (session.sportMeta?.difficulty) {
    metaChips.push(`난이도 ${session.sportMeta.difficulty}`);
  }
  if (session.sportMeta?.environment) {
    metaChips.push(session.sportMeta.environment);
  }
  if (session.sportMeta?.paceGroups && session.sportMeta.paceGroups.length > 0) {
    metaChips.push(`페이스 ${session.sportMeta.paceGroups.join(" · ")}`);
  }
  if (session.sportMeta?.bagDrop) {
    metaChips.push("짐보관 가능");
  }
  if (session.sportMeta?.showerAvailable) {
    metaChips.push("샤워 가능");
  }

  const renderTicketSummaryHeader = () => (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-[#121F18]/[0.07] pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-grotesk text-[26px] font-bold leading-none tracking-[-0.03em] tabular-nums text-[#121F18]">
              {priceLabel}
            </p>
            <span className="rounded-full bg-[#EEF4F0] px-2 py-0.5 text-[11px] font-bold text-[#1B4332]">
              수수료 0원
            </span>
          </div>
          <p className="mt-2 truncate text-[12.5px] font-medium tabular-nums text-[#53635A]">
            {formatSessionDate(effectiveStart)} · {session.locationName}
          </p>
        </div>

        <RawPebbleCharacter
          variant={pillarId}
          size={46}
          interactive
          className="shrink-0"
        />
      </div>

      {/* Participation & Capacity Gauge */}
      <div className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {attendees.length > 0 && (
              <div className="flex items-center">
                {attendees.slice(0, 3).map((att, idx) => (
                  <span
                    key={`${att.displayName}-ticket-${idx}`}
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white font-grotesk text-[9.5px] font-bold text-[#FAFBF9] ${
                      idx > 0 ? "-ml-1.5" : ""
                    } ${AVATAR_TONES[idx % AVATAR_TONES.length]}`}
                  >
                    {att.avatarInitials}
                  </span>
                ))}
              </div>
            )}
            <span className="text-[12.5px] font-semibold tabular-nums text-[#121F18]">
              {counts.confirmed}/{session.capacity}명 참여 중
            </span>
          </div>

          {counts.spotsLeft <= 0 ? (
            session.allowWaitlist ? (
              <span className="rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332]">
                대기 가능
              </span>
            ) : (
              <span className="rounded-full bg-[#EEF2EF] px-2.5 py-0.5 text-[11px] font-bold text-[#53635A]">
                정원 마감
              </span>
            )
          ) : isUrgent ? (
            <span className="rounded-full bg-[#FDF2EF] px-2.5 py-0.5 text-[11px] font-bold text-[#B84A32]">
              잔여 {counts.spotsLeft}석
            </span>
          ) : (
            <span className="rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332]">
              잔여 {counts.spotsLeft}석
            </span>
          )}
        </div>

        <div className="mt-2 h-[6px] w-full overflow-hidden rounded-full bg-[#EEF2EF]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#2D6A4F] to-[#1B4332] transition-[width] duration-300"
            style={{ width: `${Math.max(fillRatio, counts.confirmed > 0 ? 6 : 0)}%` }}
          />
        </div>
      </div>
    </>
  );

  const renderTrustGuide = () => (
    <ul className="mt-4.5 space-y-2 border-t border-[#121F18]/[0.07] pt-4 text-[12px] text-[#53635A]">
      <li className="flex items-start gap-2">
        <span
          className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]"
          aria-hidden="true"
        />
        <span>
          {session.approvalRequired
            ? "호스트 승인 즉시 디지털 체크인 패스 발급"
            : "신청 즉시 확정 & 디지털 체크인 패스 발급"}
        </span>
      </li>
      <li className="flex items-start gap-2">
        <span
          className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]"
          aria-hidden="true"
        />
        <span>D-1 집결 안내 카카오 알림톡 자동 발송</span>
      </li>
      <li className="flex items-start gap-2">
        <span
          className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]"
          aria-hidden="true"
        />
        <span>세션 종료 후 공유 포토 앨범 원본 저장</span>
      </li>
    </ul>
  );

  const renderRsvpBody = (scope: "desktop" | "mobile") => {
    // 1. ALREADY REGISTERED
    if (myRegistration && statusInfo) {
      return (
        <div data-testid="post-rsvp-card" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4F0] px-3 py-1 text-[12px] font-bold text-[#1B4332]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {statusInfo.label}
            </span>
            <button
              type="button"
              onClick={handleCopyCheckinCode}
              className="inline-flex items-center gap-1 rounded-full bg-[#FAFBF9] px-2.5 py-1 font-mono text-[12px] font-bold tabular-nums text-[#53635A] transition-colors hover:bg-[#EEF4F0] hover:text-[#1B4332]"
            >
              <span>{myRegistration.checkinCode}</span>
              <Copy className="h-3 w-3" />
            </button>
          </div>

          {myRegistration.status === "pending_payment" && isPaidOrDeposit && (
            <div className="space-y-2.5 rounded-[16px] border border-[#B84A32]/25 bg-[#FDF2EF]/60 p-3.5">
              <p className="font-grotesk text-[15px] font-bold tabular-nums text-[#121F18]">
                {priceLabel}{" "}
                <span className="text-[11.5px] font-medium text-[#53635A]">
                  수수료 0원
                </span>
              </p>
              {myRegistration.depositorName && (
                <p className="text-[12px] font-medium text-[#53635A]">
                  송금자 이름 ·{" "}
                  <span className="font-bold text-[#121F18]">
                    {myRegistration.depositorName}
                  </span>
                </p>
              )}
              {session.bankAccountNotice && (
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="flex w-full items-center justify-between gap-2 rounded-[12px] border border-[#121F18]/[0.1] bg-white px-3 py-2 text-left text-[12px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]"
                >
                  <span className="truncate">{session.bankAccountNotice}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[#1B4332]">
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
                  className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1B4332] py-2.5 text-[12.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                >
                  {detectTransferLinkLabel(session.paymentLink)}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          {isConfirmed && (session.exactMeetingNote || session.openchatUrl) && (
            <div className="space-y-2 rounded-[16px] border border-[#1B4332]/15 bg-[#F3F7F4] p-3.5 text-[12.5px]">
              <p className="text-[11.5px] font-bold text-[#1B4332]">
                확정자 전용 안내
              </p>
              {session.exactMeetingNote && (
                <p className="leading-relaxed text-[#121F18] break-keep">
                  {session.exactMeetingNote}
                </p>
              )}
              {session.openchatUrl && (
                <a
                  href={session.openchatUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#1B4332] underline decoration-[#1B4332]/40 underline-offset-4 hover:opacity-80"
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
              data-testid="open-checkin-pass-btn"
              onClick={() => setPassOpen(true)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] text-[12.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
            >
              <Ticket className="h-3.5 w-3.5" />
              디지털 패스
            </button>
            <button
              type="button"
              onClick={handleOpenShareModal}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.12] bg-white text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
            >
              <Share2 className="h-3.5 w-3.5" />
              초대 공유
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={buildGoogleCalendarUrl(session)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-full border border-[#121F18]/[0.08] bg-[#FAFBF9] text-[12px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/30 hover:text-[#1B4332]"
            >
              <Calendar className="h-3.5 w-3.5 text-[#1B4332]" />
              Google
            </a>
            <button
              type="button"
              onClick={() => downloadSessionIcs(session)}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-full border border-[#121F18]/[0.08] bg-[#FAFBF9] text-[12px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/30 hover:text-[#1B4332]"
            >
              <Calendar className="h-3.5 w-3.5 text-[#1B4332]" />
              Apple (.ics)
            </button>
          </div>

          {/* 2-Step Inline Self-Cancel Confirmation */}
          <div className="border-t border-[#121F18]/[0.07] pt-3 text-[12px]">
            {confirmingCancel ? (
              <div
                data-testid="inline-cancel-confirm"
                className="flex items-center justify-between gap-2 rounded-[14px] border border-[#121F18]/[0.12] bg-[#FAFBF9] px-3 py-2"
              >
                <span className="font-bold text-[#121F18]">
                  신청을 취소할까요?
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={() => setConfirmingCancel(false)}
                    className="rounded-full border border-[#121F18]/[0.12] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#53635A]"
                  >
                    유지
                  </button>
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={() => void handleConfirmCancel()}
                    className="rounded-full bg-[#B84A32] px-2.5 py-1 text-[11.5px] font-bold text-white disabled:opacity-50"
                  >
                    {cancelling ? "취소 중" : "취소 확정"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <Link
                  href="/my"
                  className="font-semibold text-[#121F18] transition-colors hover:text-[#1B4332]"
                >
                  내 공간 →
                </Link>
                {myRegistration.status !== "attended" && (
                  <button
                    type="button"
                    disabled={cancelLocked}
                    onClick={() => setConfirmingCancel(true)}
                    className="font-medium text-[#7C8C83] transition-colors hover:text-[#B84A32] disabled:opacity-40"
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

    // 2. VERIFYING MEMBER INVITE TOKEN
    if (isMembersOnly && inviteParam && checkingInviteToken && !hasMemberAccess) {
      return (
        <div
          data-testid="invite-token-checking"
          className="flex items-center justify-center gap-2 rounded-[14px] border border-[#121F18]/[0.08] bg-[#FAFBF9] py-6 text-[13px] font-semibold text-[#53635A]"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[#1B4332]" />
          <span>초대 링크 확인 중...</span>
        </div>
      );
    }

    // 3. NOT AUTHENTICATED — KAKAO 1-SEC RSVP (OR MEMBERS-ONLY LOGIN PROMPT)
    if (!isAuthenticated) {
      return (
        <div data-testid="guest-kakao-rsvp-box">
          {showValidInviteBadge && (
            <div
              data-testid="valid-member-invite-badge"
              className="mb-3 rounded-[12px] border border-[#1B4332]/15 bg-[#EEF4F0] px-3.5 py-2.5 text-[12px] font-semibold text-[#1B4332] break-keep"
            >
              초대 링크로 입장했어요 · 참여 신청 시 정회원으로 자동 등록됩니다
            </div>
          )}

          {isMembersOnly && !hasMemberAccess && (
            <div
              data-testid="members-only-unauth-notice"
              className="mb-3 rounded-[14px] border border-[#121F18]/[0.08] bg-[#FAFBF9] p-3.5"
            >
              <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#121F18]">
                <Lock className="h-3.5 w-3.5 text-[#1B4332]" />
                정회원 전용 세션입니다
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#53635A] break-keep">
                이미 정회원이거나 정회원 신청을 원하시면 먼저 로그인해 주세요.
              </p>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              data-testid="invite-kakao-rsvp-btn"
              disabled={kakaoRedirecting}
              onClick={() => void handleKakaoOneSecLogin()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#FEE500] text-[14.5px] font-bold text-[#191919] transition-colors hover:bg-[#F5DC00] disabled:opacity-60"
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
              {isMembersOnly && !hasMemberAccess
                ? "카카오로 로그인하고 확인하기"
                : "카카오로 1초 참여하기"}
            </button>
          </div>

          {renderTrustGuide()}
        </div>
      );
    }

    // 4. AUTHENTICATED BUT MEMBERS-ONLY & NO ACCESS YET
    if (isMembersOnly && !hasMemberAccess) {
      if (myCrewMembership?.status === "pending") {
        return (
          <div
            data-testid="members-only-pending-card"
            className="space-y-3 rounded-[16px] border border-[#1B4332]/15 bg-[#F3F7F4] p-4"
          >
            <p className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#1B4332]">
              <Lock className="h-4 w-4 shrink-0" />
              정회원 승인 대기 중입니다
            </p>
            <p className="text-[12.5px] leading-relaxed text-[#53635A] break-keep">
              {host?.name || "호스트"} 호스트가 정회원 신청을 확인하고 있어요. 승인되면 바로 참여 신청할 수 있습니다.
            </p>
            {host && (
              <Link
                href={`/@${host.handle}`}
                className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#1B4332] underline decoration-[#1B4332]/35 underline-offset-4 hover:opacity-80"
              >
                호스트 페이지 보기 →
              </Link>
            )}
          </div>
        );
      }

      return (
        <div
          data-testid="members-only-gate-card"
          className="space-y-3 rounded-[16px] border border-[#121F18]/[0.08] bg-[#FAFBF9] p-4"
        >
          <p className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#121F18]">
            <Lock className="h-4 w-4 shrink-0 text-[#1B4332]" />
            정회원 전용 세션입니다
          </p>
          <p className="text-[12.5px] leading-relaxed text-[#53635A] break-keep">
            {host?.name || "호스트"} 정회원만 신청할 수 있어요. 아래에서 정회원 신청을 보내거나, 호스트에게 받은 전용 초대 링크로 접속해 주세요.
          </p>
          {host?.memberJoinQuestion && (
            <div className="space-y-1">
              <label
                htmlFor={`crew-join-answer-${scope}`}
                className="block text-[11.5px] font-bold text-[#53635A]"
              >
                {host.memberJoinQuestion}
              </label>
              <input
                id={`crew-join-answer-${scope}`}
                type="text"
                value={crewJoinAnswer}
                onChange={(e) => setCrewJoinAnswer(e.target.value)}
                placeholder="간단히 답변을 입력해 주세요"
                className="h-10 w-full rounded-[12px] border border-[#121F18]/[0.12] bg-white px-3 text-[13px] text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
              />
            </div>
          )}
          <button
            type="button"
            data-testid="members-only-apply-crew-btn"
            disabled={applyingCrew || !host}
            onClick={() => void handleApplyCrewMembership()}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#1B4332] text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-60"
          >
            {applyingCrew && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{applyingCrew ? "신청 중..." : "정회원 신청하기"}</span>
          </button>
        </div>
      );
    }

    // 5. AUTHENTICATED — 1-TAP RSVP FORM
    return (
      <div>
        {showValidInviteBadge && (
          <div
            data-testid="valid-member-invite-badge"
            className="mb-3 rounded-[12px] border border-[#1B4332]/15 bg-[#EEF4F0] px-3.5 py-2.5 text-[12px] font-semibold text-[#1B4332] break-keep"
          >
            초대 링크로 입장했어요 · 참여 신청 시 정회원으로 자동 등록됩니다
          </div>
        )}
        <form
          onSubmit={handleSubmitRsvp}
          data-testid="authenticated-rsvp-form"
          className="space-y-3.5"
        >
          {ticketTiers.length > 1 && (
            <div className="space-y-1.5">
              <p className="text-[11.5px] font-bold text-[#53635A]">참여 옵션</p>
              <div className="space-y-1.5">
                {ticketTiers.map((tier) => {
                  const selected = activeTier?.name === tier.name;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSelectedTierName(tier.name)}
                      className={`flex w-full items-center justify-between rounded-[14px] border px-3.5 py-2.5 text-left text-[13px] transition-colors ${
                        selected
                          ? "border-[#1B4332] bg-[#EEF4F0]/60 font-bold text-[#121F18]"
                          : "border-[#121F18]/[0.1] bg-white font-medium text-[#53635A] hover:border-[#1B4332]/35"
                      }`}
                    >
                      <span className="truncate">{tier.name}</span>
                      <span className="shrink-0 font-grotesk font-bold text-[#1B4332]">
                        {tier.priceKrw > 0
                          ? `${tier.priceKrw.toLocaleString("ko-KR")}원`
                          : "무료"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {isPaidOrDeposit && (
            <div className="space-y-2.5 rounded-[16px] border border-[#1B4332]/15 bg-[#F3F7F4] p-3.5">
              <p className="text-[11.5px] font-bold text-[#1B4332]">
                직접 송금 · 수수료 0원
              </p>
              {session.bankAccountNotice && (
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="flex w-full items-center justify-between gap-2 rounded-[12px] border border-[#121F18]/[0.1] bg-white px-3 py-2 text-left text-[12px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]"
                >
                  <span className="truncate">{session.bankAccountNotice}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[#1B4332]">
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
                  className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#1B4332] bg-white py-2 text-[12.5px] font-bold text-[#1B4332] transition-colors hover:bg-[#1B4332] hover:text-[#FAFBF9]"
                >
                  {detectTransferLinkLabel(session.paymentLink)}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <div>
                <label
                  htmlFor={`rsvp-depositor-${scope}`}
                  className="mb-1 block text-[11.5px] font-bold text-[#121F18]"
                >
                  송금자 이름 <span className="text-[#B84A32]">*</span>
                </label>
                <input
                  id={`rsvp-depositor-${scope}`}
                  data-testid="rsvp-depositor-input"
                  aria-label="송금자 이름"
                  type="text"
                  required
                  value={depositorName}
                  onChange={(e) => setDepositorName(e.target.value)}
                  placeholder="실제 송금할 이름을 직접 입력해 주세요"
                  className="w-full rounded-[12px] border border-[#121F18]/[0.1] bg-white px-3.5 py-2.5 text-[13px] text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#EEF4F0]"
                />
              </div>
            </div>
          )}

          <input
            id={`rsvp-phone-${scope}`}
            aria-label="연락처"
            type="tel"
            value={phone}
            onChange={(e) => setPhoneOverride(e.target.value)}
            placeholder="연락처 (010-1234-5678)"
            className="w-full rounded-[12px] border border-[#121F18]/[0.1] bg-[#FAFBF9] px-3.5 py-2.5 text-[13px] tabular-nums text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EEF4F0]"
          />

          {(session.customQuestionLabel ||
            (session.preQuestionOptions && session.preQuestionOptions.length > 0)) && (
            <div>
              <label
                htmlFor={`rsvp-custom-answer-${scope}`}
                className="mb-1.5 block text-[12px] font-bold text-[#121F18]"
              >
                {session.customQuestionLabel || "참여 옵션을 선택해 주세요"} *
              </label>
              {session.preQuestionOptions && session.preQuestionOptions.length > 0 ? (
                <div
                  role="radiogroup"
                  aria-label={session.customQuestionLabel || "사전 질문 선택지"}
                  data-testid={`rsvp-pre-question-chips-${scope}`}
                  className="flex flex-wrap gap-1.5"
                >
                  {session.preQuestionOptions.map((option) => {
                    const active = customAnswer === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setCustomAnswer(option)}
                        className={`inline-flex min-h-[36px] items-center rounded-full border px-3.5 py-1.5 text-[12.5px] transition-colors ${
                          active
                            ? "border-[#1B4332] bg-[#EEF4F0] font-bold text-[#1B4332]"
                            : "border-[#121F18]/[0.10] bg-[#FAFBF9] font-medium text-[#53635A] hover:border-[#1B4332]/35 hover:text-[#121F18]"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <input
                  id={`rsvp-custom-answer-${scope}`}
                  type="text"
                  required
                  value={customAnswer}
                  onChange={(e) => setCustomAnswer(e.target.value)}
                  placeholder="답변 입력"
                  className="w-full rounded-[12px] border border-[#121F18]/[0.1] bg-[#FAFBF9] px-3.5 py-2.5 text-[13px] text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EEF4F0]"
                />
              )}
            </div>
          )}

          {requireWaiver && (
            <div className="space-y-1.5">
              <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#121F18]">
                <input
                  type="checkbox"
                  checked={waiverChecked}
                  onChange={(e) => setWaiverChecked(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#1B4332]"
                />
                <span>
                  안전 면책 동의{" "}
                  <button
                    type="button"
                    onClick={() => setWaiverOpen((v) => !v)}
                    className="font-semibold text-[#53635A] underline underline-offset-2 hover:text-[#1B4332]"
                  >
                    {waiverOpen ? "접기" : "보기"}
                  </button>
                </span>
              </label>
              {waiverOpen && (
                <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-[12px] border border-[#121F18]/[0.08] bg-[#FAFBF9] p-3 font-sans text-[11px] leading-relaxed text-[#53635A]">
                  {session.waiverText || DEFAULT_WAIVER_TEXT}
                </pre>
              )}
            </div>
          )}

          <button
            type="submit"
            data-testid="submit-rsvp-btn"
            disabled={submitting || (counts.spotsLeft <= 0 && !session.allowWaitlist)}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] text-[14.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {counts.spotsLeft <= 0
              ? session.allowWaitlist
                ? "대기 등록하기"
                : "정원 마감"
              : isPaidOrDeposit
                ? "참여 신청하기"
                : session.approvalRequired && !(isMembersOnly && validMemberInvite)
                  ? "승인 요청하기"
                  : "참여 확정하기"}
          </button>
        </form>

        <p
          data-testid="guest-attendance-signal"
          className="mt-3 text-center text-[11.5px] font-medium text-[#1B4332] break-keep"
        >
          {currentUser.totalAttended >= 1 && currentUser.attendanceRate >= 80
            ? `내 출석률 ${currentUser.attendanceRate}% · 믿고 함께하는 멤버로 기록돼요`
            : "출석 기록이 내 공간에 쌓여 호스트 신뢰로 이어져요"}
        </p>

        {renderTrustGuide()}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAFBF9] text-[#121F18]">
      <div className="mx-auto max-w-[1060px] px-4 pb-32 pt-4 sm:px-7 sm:pt-5 lg:pb-20">
        {/* TOP UTILITY BAR */}
        <div className="mb-4 flex items-center justify-between gap-2 sm:mb-5">
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#53635A] transition-colors hover:text-[#1B4332]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
            <span>캘린더로 돌아가기</span>
          </Link>

          <div className="flex items-center gap-2">
            {isStaff && (
              <Link
                href={`/manage/${session.id}`}
                className="inline-flex h-9 items-center gap-1 rounded-full bg-[#EEF4F0] px-3.5 text-[12.5px] font-semibold text-[#1B4332] transition-colors hover:bg-[#DFECE4]"
              >
                호스트 콘솔 →
              </Link>
            )}
            <button
              type="button"
              data-testid="invite-share-btn"
              onClick={handleOpenShareModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#121F18]/[0.10] bg-white px-3.5 text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/30 hover:text-[#1B4332]"
            >
              <Share2 className="h-3.5 w-3.5" strokeWidth={2} />
              <span>초대 링크 공유</span>
            </button>
          </div>
        </div>

        {/* 12-COLUMN ASYMMETRIC LAYOUT */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT 7 COLUMNS: 3-SECOND TRUST SUMMARY + 3-TAB NAVIGATION */}
          <article className="lg:col-span-7">
            {/* 1. Clean Unadorned Cover Photo */}
            <div className="aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-[#E8EFEA] shadow-[0_18px_40px_-24px_rgba(18,31,24,0.28)] sm:aspect-[16/10] sm:rounded-[22px]">
              <img
                src={session.posterUrl || "/posters/run-club.jpg"}
                alt={session.title}
                className="h-full w-full object-cover"
              />
            </div>

            {/* 2. Meta Pills & Title */}
            <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4F0] px-2.5 py-1 font-grotesk text-[11px] font-bold text-[#1B4332]">
                <PillarIcon pillar={pillarId} size={13} />
                <span>
                  {pillarCfg.number} {pillarCfg.en}
                </span>
              </span>

              {session.region && (
                <span className="text-[12px] font-medium text-[#7C8C83]">
                  {session.region}
                </span>
              )}

              {session.scheduleType === "regular" && (
                <span className="rounded-full bg-[#EEF4F0] px-2.5 py-1 text-[11px] font-semibold text-[#1B4332]">
                  정기 세션
                </span>
              )}

              {session.visibility === "members_only" && (
                <span className="rounded-full bg-[#FDF2EF] px-2.5 py-1 text-[11px] font-semibold text-[#B84A32]">
                  정회원 전용
                </span>
              )}
            </div>

            <h1 className="mt-2.5 text-[23px] font-extrabold leading-[1.22] tracking-[-0.03em] text-[#121F18] break-keep sm:text-[32px]">
              {session.title}
            </h1>

            {session.subtitle && (
              <p className="mt-2 text-[13.5px] leading-[1.55] text-[#53635A] break-keep sm:text-[15px]">
                {session.subtitle}
              </p>
            )}

            {/* 3. Core Fact 2-Split Card (Date/Duration | Location/Map Shortcut) */}
            <div className="mt-4 grid grid-cols-1 divide-y divide-[#121F18]/[0.07] overflow-hidden rounded-[16px] border border-[#121F18]/[0.08] bg-white sm:mt-5 sm:grid-cols-2 sm:divide-x sm:divide-y-0 sm:rounded-[18px]">
              <div className="flex items-center gap-3 p-3.5 sm:p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#EEF4F0] text-[#1B4332]">
                  <Calendar className="h-4 w-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-bold tabular-nums text-[#121F18]">
                    {formatSessionDateLong(effectiveStart)}
                  </p>
                  <p className="mt-0.5 truncate text-[12px] text-[#53635A]">
                    약 {session.durationMin}분 소요 ·{" "}
                    {session.approvalRequired ? "호스트 승인제" : "선착순 확정"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 sm:p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#EEF4F0] text-[#1B4332]">
                  <MapPin className="h-4 w-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-bold text-[#121F18]">
                    {session.locationName}
                  </p>
                  <button
                    type="button"
                    data-testid="fact-map-shortcut"
                    onClick={handleJumpToLocation}
                    className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-semibold text-[#1B4332] hover:underline"
                  >
                    지도 보기 · 길찾기 →
                  </button>
                </div>
              </div>
            </div>

            {/* 4. Compact Host Trust Bar + 1-Line Fact Signal */}
            {host && (() => {
              const hostSessions = sessions.filter((s) => s.hostId === host.id);
              const hostSessionIds = new Set(hostSessions.map((s) => s.id));
              const hostSessionCount = Math.max(
                hostSessions.length,
                host.totalSessionsHosted || 0
              );
              const hostRegs = registrations.filter((r) =>
                hostSessionIds.has(r.sessionId)
              );
              const hostAttended = hostRegs.filter(
                (r) => r.status === "attended"
              ).length;
              const hostNoshow = hostRegs.filter(
                (r) => r.status === "noshow"
              ).length;
              const avgAttendanceRate =
                hostAttended + hostNoshow > 0
                  ? Math.round((hostAttended / (hostAttended + hostNoshow)) * 100)
                  : host.avgAttendanceRate > 0 && hostSessionCount > 0
                    ? Math.round(host.avgAttendanceRate)
                    : null;
              const hostReviews = reviews.filter((r) => r.hostId === host.id);
              const hostAvgRating =
                hostReviews.length > 0
                  ? (
                      hostReviews.reduce((acc, r) => acc + r.rating, 0) /
                      hostReviews.length
                    ).toFixed(1)
                  : null;

              return (
                <div
                  data-testid="host-trust-card"
                  className="mt-3 rounded-[16px] border border-[#121F18]/[0.08] bg-white px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={`/@${host.handle}`}
                      className="group flex min-w-0 items-center gap-3"
                    >
                      {host.avatarUrl ? (
                        <img
                          src={host.avatarUrl}
                          alt={host.name}
                          className="h-[38px] w-[38px] shrink-0 rounded-full border border-[#121F18]/[0.08] object-cover"
                        />
                      ) : (
                        <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-[#1B4332] font-grotesk text-[12.5px] font-bold text-[#FAFBF9]">
                          {host.avatarInitials}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-bold text-[#121F18] transition-colors group-hover:text-[#1B4332]">
                          {host.name}
                        </p>
                        <p className="truncate font-grotesk text-[12px] text-[#7C8C83]">
                          /@{host.handle} · 구독 {host.followerCount}
                        </p>
                      </div>
                    </Link>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="host-subscribe-btn"
                        onClick={() => void toggleFollowHost(host.id)}
                        className={`inline-flex h-8 shrink-0 items-center justify-center rounded-full px-3.5 text-[12px] font-bold transition-colors ${
                          isFollowingHost
                            ? "bg-[#1B4332] text-[#FAFBF9]"
                            : "bg-[#EEF4F0] text-[#1B4332] hover:bg-[#DFECE4]"
                        }`}
                      >
                        {isFollowingHost ? "구독 중" : "구독하기"}
                      </button>
                    </div>
                  </div>

                  {/* 1-Line Host Trust Signal */}
                  <div
                    data-testid="host-trust-signal"
                    className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#121F18]/[0.06] pt-2.5 text-[12px] text-[#53635A]"
                  >
                    <p className="inline-flex items-center gap-1.5 font-medium tabular-nums">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]"
                        aria-hidden="true"
                      />
                      {hostSessionCount > 0 ? (
                        <>
                          <span>누적 세션 {hostSessionCount}회</span>
                          {avgAttendanceRate !== null && (
                            <span>· 평균 출석 {avgAttendanceRate}%</span>
                          )}
                          {hostAvgRating && <span>· 만족도 {hostAvgRating}</span>}
                        </>
                      ) : (
                        <span>신규 웰니스 호스트 · 첫 세션을 열어가는 중</span>
                      )}
                    </p>
                    {session.sportMeta?.welcomeTags &&
                    session.sportMeta.welcomeTags.length > 0 ? (
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {session.sportMeta.welcomeTags.map((tag) => (
                          <span
                            key={tag}
                            data-testid={`session-welcome-tag-${tag}`}
                            className="inline-flex shrink-0 items-center rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332]"
                          >
                            {WELCOME_TAG_LABELS[tag]}
                          </span>
                        ))}
                      </div>
                    ) : session.visibility !== "members_only" ? (
                      <span className="inline-flex shrink-0 items-center rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332]">
                        첫 참여 환영
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })()}

            {/* 5. Intuitive 3-Tab Navigation Bar */}
            <div ref={tabsRef} className="mt-5 scroll-mt-20 sm:mt-6">
              <div
                role="tablist"
                aria-label="세션 상세 탐색"
                data-testid="session-detail-tabs"
                className="grid w-full grid-cols-3 items-center gap-1 rounded-full border border-[#121F18]/[0.06] bg-[#EEF2EF] p-1 sm:inline-flex sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "intro"}
                  data-testid="session-tab-intro"
                  onClick={() => setActiveTab("intro")}
                  className={`inline-flex h-[34px] items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] transition-all sm:px-4.5 sm:text-[13px] ${
                    activeTab === "intro"
                      ? "bg-[#1B4332] font-bold text-[#FAFBF9] shadow-[0_6px_14px_-8px_rgba(27,67,50,0.45)]"
                      : "font-semibold text-[#53635A] hover:text-[#121F18]"
                  }`}
                >
                  소개
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "location"}
                  data-testid="session-tab-location"
                  onClick={() => setActiveTab("location")}
                  className={`inline-flex h-[34px] items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] transition-all sm:px-4.5 sm:text-[13px] ${
                    activeTab === "location"
                      ? "bg-[#1B4332] font-bold text-[#FAFBF9] shadow-[0_6px_14px_-8px_rgba(27,67,50,0.45)]"
                      : "font-semibold text-[#53635A] hover:text-[#121F18]"
                  }`}
                >
                  장소 · 지도
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "photos"}
                  data-testid="session-tab-photos"
                  onClick={() => setActiveTab("photos")}
                  className={`inline-flex h-[34px] items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] transition-all sm:px-4.5 sm:text-[13px] ${
                    activeTab === "photos"
                      ? "bg-[#1B4332] font-bold text-[#FAFBF9] shadow-[0_6px_14px_-8px_rgba(27,67,50,0.45)]"
                      : "font-semibold text-[#53635A] hover:text-[#121F18]"
                  }`}
                >
                  <span>포토 앨범</span>
                  {photos.length > 0 && (
                    <span className="font-grotesk text-[11px] tabular-nums opacity-80">
                      {photos.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* TAB PANELS */}
            <div className="mt-4">
              {/* TAB 1: INTRO */}
              {activeTab === "intro" && (
                <div
                  role="tabpanel"
                  data-testid="session-panel-intro"
                  className="space-y-5"
                >
                  {session.hostAnnouncement && (
                    <div className="rounded-[14px] border border-[#1B4332]/15 bg-[#F3F7F4] px-4 py-3">
                      <p className="text-[11px] font-bold text-[#1B4332]">
                        호스트 공지
                      </p>
                      <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-[#24332B] break-keep">
                        {session.hostAnnouncement}
                      </p>
                    </div>
                  )}

                  {session.description && (
                    <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-5">
                      <div className="whitespace-pre-line text-[14px] leading-[1.72] text-[#24332B] break-keep sm:text-[14.5px]">
                        {session.description}
                      </div>

                      {metaChips.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#121F18]/[0.07] pt-4">
                          {metaChips.map((chip) => (
                            <span
                              key={chip}
                              className="rounded-full bg-[#EEF4F0] px-3 py-1 text-[11.5px] font-semibold text-[#1B4332]"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Attendees */}
                  <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="inline-flex items-center gap-1.5 text-[15.5px] font-bold text-[#121F18]">
                        <Users className="h-4 w-4 text-[#1B4332]" />
                        <span>함께하는 멤버</span>
                        <span className="font-grotesk text-[13.5px] font-bold tabular-nums text-[#2D6A4F]">
                          {counts.confirmed}
                        </span>
                      </h2>
                      {attendees.length > 8 && (
                        <button
                          type="button"
                          onClick={() => setShowAllAttendees((v) => !v)}
                          className="text-[12px] font-semibold text-[#53635A] hover:text-[#1B4332]"
                        >
                          {showAllAttendees ? "접기" : "전체 보기"}
                        </button>
                      )}
                    </div>

                    {attendees.length === 0 ? (
                      <p className="mt-3 text-[13px] text-[#7C8C83]">
                        첫 참여자가 되어보세요.
                      </p>
                    ) : (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(showAllAttendees
                          ? attendees
                          : attendees.slice(0, 8)
                        ).map((att, idx) => (
                          <div
                            key={`${att.displayName}-${idx}`}
                            className="inline-flex items-center gap-2 rounded-full border border-[#121F18]/[0.08] bg-[#FAFBF9] py-1 pl-1.5 pr-3 text-[12px]"
                          >
                            <span
                              className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-grotesk text-[9.5px] font-bold text-[#FAFBF9] ${
                                AVATAR_TONES[idx % AVATAR_TONES.length]
                              }`}
                            >
                              {att.avatarInitials}
                            </span>
                            <span className="font-semibold text-[#121F18]">
                              {att.displayName}
                            </span>
                            {att.totalAttended >= 2 && (
                              <span className="font-grotesk text-[10.5px] font-semibold tabular-nums text-[#7C8C83]">
                                {att.totalAttended}회
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Collapsible Cancel & Weather Guide */}
                  <div
                    data-testid="session-cancel-weather-guide"
                    className="overflow-hidden rounded-[18px] border border-[#121F18]/[0.08] bg-white"
                  >
                    <button
                      type="button"
                      aria-expanded={policyOpen}
                      data-testid="session-cancel-weather-toggle"
                      onClick={() => setPolicyOpen((v) => !v)}
                      className="flex w-full items-center justify-between gap-2 px-5 py-3.5 text-left transition-colors hover:bg-[#FAFBF9]"
                    >
                      <span className="text-[13.5px] font-bold text-[#121F18]">
                        취소 · 우천 안내
                      </span>
                      <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#53635A]">
                        <span>{policyOpen ? "접기" : "보기"}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${
                            policyOpen ? "rotate-180" : ""
                          }`}
                        />
                      </span>
                    </button>
                    {policyOpen && (
                      <div className="border-t border-[#121F18]/[0.06] px-5 py-3.5 text-[13px] leading-relaxed text-[#53635A] break-keep">
                        {session.refundPolicy?.trim() ? (
                          <p className="whitespace-pre-line">
                            {session.refundPolicy.trim()}
                          </p>
                        ) : (
                          <ul className="space-y-1.5">
                            <li>
                              취소 안내: 세션 시작 {session.cancelDeadlineHours ?? 24}시간
                              전까지 내 공간에서 직접 취소할 수 있어요.
                            </li>
                            <li>
                              우천 · 현장 변동: 기상 악화나 집결지 변경 시 호스트가 카카오
                              알림톡으로 사전 안내해 드립니다.
                            </li>
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: LOCATION & MAP */}
              {activeTab === "location" && (
                <div
                  role="tabpanel"
                  data-testid="session-panel-location"
                  className="space-y-4 rounded-[18px] border border-[#121F18]/[0.08] bg-white p-5"
                >
                  <div>
                    <h2 className="text-[16px] font-bold text-[#121F18]">
                      {session.locationName}
                    </h2>
                    {session.region && (
                      <p className="mt-0.5 text-[12.5px] text-[#53635A]">
                        {session.region}
                      </p>
                    )}
                  </div>

                  <MiniPinMap
                    lat={coords.lat}
                    lng={coords.lng}
                    label={session.locationName}
                    heightClassName="h-[240px] sm:h-[280px]"
                  />

                  {isConfirmed || isStaff ? (
                    session.exactMeetingNote && (
                      <div className="rounded-[14px] border border-[#1B4332]/15 bg-[#F3F7F4] px-4 py-3 text-[13px]">
                        <p className="text-[11px] font-bold text-[#1B4332]">
                          상세 집결 안내
                        </p>
                        <p className="mt-1 whitespace-pre-line leading-relaxed text-[#24332B] break-keep">
                          {session.exactMeetingNote}
                        </p>
                      </div>
                    )
                  ) : (
                    <div className="flex items-center gap-2 rounded-[14px] border border-[#121F18]/[0.07] bg-[#FAFBF9] px-3.5 py-3 text-[12.5px] text-[#53635A]">
                      <Lock className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" />
                      <span>
                        상세 집결지·오픈채팅은 참여 확정 후 바로 공개됩니다
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href={buildKakaoMapUrl(
                        session.locationName,
                        session.region
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.10] bg-white text-[13px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
                    >
                      <Navigation className="h-3.5 w-3.5 text-[#1B4332]" />
                      카카오맵 길찾기
                    </a>
                    <a
                      href={buildNaverMapUrl(
                        session.locationName,
                        session.region
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.10] bg-white text-[13px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
                    >
                      <Navigation className="h-3.5 w-3.5 text-[#1B4332]" />
                      네이버지도 보기
                    </a>
                  </div>
                </div>
              )}

              {/* TAB 3: PHOTO ALBUM (+ POST-SESSION 10-SEC REVIEW) */}
              {activeTab === "photos" && (() => {
                const isPastSession =
                  session.status === "completed" ||
                  new Date(effectiveStart).getTime() < nowMs;
                const sessionReviews = reviews.filter(
                  (r) => r.sessionId === session.id
                );
                const myReview = isAuthenticated
                  ? sessionReviews.find((r) => r.userId === currentUser.id)
                  : undefined;
                const canReview =
                  isPastSession &&
                  isAuthenticated &&
                  Boolean(
                    myRegistration &&
                      (myRegistration.status === "confirmed" ||
                        myRegistration.status === "attended")
                  );

                const handleReviewSubmit = async (e: React.FormEvent) => {
                  e.preventDefault();
                  if (submittingReview) return;
                  setSubmittingReview(true);
                  try {
                    await addReview(
                      session.id,
                      session.hostId,
                      reviewRating,
                      reviewContent.trim() ||
                        `만족도 ${reviewRating}점으로 참여했어요.`
                    );
                    setReviewContent("");
                  } finally {
                    setSubmittingReview(false);
                  }
                };

                const canAccessMembersOnly =
                  isStaff ||
                  isHostOwner ||
                  myCrewMembership?.status === "active";
                const nextHostSession = host
                  ? sessions
                      .filter((s) => {
                        if (s.id === session.id) return false;
                        if (s.hostId !== session.hostId) return false;
                        if (s.status !== "open") return false;
                        if (isPastSingleSession(s, nowMs)) return false;
                        if (s.visibility === "members_only" && !canAccessMembersOnly) {
                          return false;
                        }
                        return true;
                      })
                      .sort((a, b) =>
                        getEffectiveSessionStart(a, nowMs).localeCompare(
                          getEffectiveSessionStart(b, nowMs)
                        )
                      )[0]
                  : undefined;
                const nextHostCounts = nextHostSession
                  ? getSessionCounts(nextHostSession.id)
                  : null;

                return (
                  <div
                    role="tabpanel"
                    data-testid="session-panel-photos"
                    className="space-y-4"
                  >
                    {myReview ? (
                      <div
                        data-testid="session-review-completed"
                        className="flex items-center justify-between gap-2 rounded-[16px] border border-[#1B4332]/20 bg-[#EEF4F0] px-4 py-3 text-[13px] font-bold text-[#1B4332]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          소중한 후기를 남겨주셨어요
                        </span>
                        <span className="inline-flex items-center gap-1 font-grotesk tabular-nums">
                          <Star className="h-3.5 w-3.5 fill-[#1B4332] text-[#1B4332]" />
                          {myReview.rating}.0
                        </span>
                      </div>
                    ) : canReview ? (
                      <form
                        onSubmit={handleReviewSubmit}
                        data-testid="session-10sec-review-card"
                        className="rounded-[20px] border border-[#1B4332]/20 bg-white p-5 shadow-[0_12px_28px_-22px_rgba(18,31,24,0.16)]"
                      >
                        <p className="text-[11px] font-bold text-[#1B4332]">
                          세션 종료 · 10초 후기
                        </p>
                        <h3 className="mt-1 font-display text-[17px] font-extrabold text-[#121F18]">
                          오늘 세션은 어떠셨나요?
                        </h3>
                        <p className="mt-0.5 text-[12px] text-[#7C8C83]">
                          남겨주신 후기는 호스트 신뢰 지표에 바로 반영됩니다.
                        </p>

                        <div
                          role="radiogroup"
                          aria-label="별점 선택"
                          className="mt-3.5 grid grid-cols-5 gap-2"
                        >
                          {[1, 2, 3, 4, 5].map((star) => {
                            const active = star <= reviewRating;
                            return (
                              <button
                                key={star}
                                type="button"
                                role="radio"
                                aria-checked={reviewRating === star}
                                aria-label={`${star}점`}
                                data-testid={`review-star-${star}`}
                                onClick={() => setReviewRating(star)}
                                className={`flex h-11 items-center justify-center rounded-[12px] border transition-colors ${
                                  active
                                    ? "border-[#1B4332]/30 bg-[#EEF4F0] text-[#1B4332]"
                                    : "border-[#121F18]/[0.08] bg-[#FAFBF9] text-[#B3BFB8] hover:border-[#1B4332]/25"
                                }`}
                              >
                                <Star
                                  className={`h-5 w-5 ${
                                    active ? "fill-[#1B4332] text-[#1B4332]" : ""
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>

                        <input
                          type="text"
                          maxLength={200}
                          value={reviewContent}
                          onChange={(e) => setReviewContent(e.target.value)}
                          placeholder="함께했던 에너지나 좋았던 점을 한 줄로 남겨주세요 (선택)"
                          className="mt-3 h-11 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 text-[13px] text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                        />

                        <button
                          type="submit"
                          data-testid="review-submit-btn"
                          disabled={submittingReview}
                          className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#1B4332] text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-60"
                        >
                          {submittingReview && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          후기 남기기
                        </button>
                      </form>
                    ) : null}

                    <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-5">
                      <SessionPhotoAlbum
                        sessionId={session.id}
                        sessionTitle={session.title}
                        canUpload={canUploadPhoto}
                        canManageAll={isManager}
                        pillarId={pillarId}
                      />
                    </div>

                    {sessionReviews.length > 0 && (
                      <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-5">
                        <h3 className="font-display text-[14.5px] font-extrabold text-[#121F18]">
                          참가자 후기 ({sessionReviews.length})
                        </h3>
                        <div className="mt-3 space-y-2.5">
                          {sessionReviews.slice(0, 3).map((rev) => {
                            const masked =
                              rev.authorName.length <= 1
                                ? `${rev.authorName}*`
                                : `${rev.authorName.slice(0, Math.min(2, rev.authorName.length - 1))}*`;
                            return (
                              <div
                                key={rev.id}
                                className="rounded-[14px] border border-[#121F18]/[0.06] bg-[#FAFBF9] px-4 py-3"
                              >
                                <div className="flex items-center justify-between text-[12px]">
                                  <span className="font-bold text-[#121F18]">
                                    {masked}
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-grotesk font-bold tabular-nums text-[#1B4332]">
                                    <Star className="h-3 w-3 fill-[#1B4332] text-[#1B4332]" />
                                    {rev.rating}.0
                                  </span>
                                </div>
                                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#53635A] break-keep">
                                  {rev.content}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {host && nextHostSession && nextHostCounts && (
                      <Link
                        href={`/s/${encodeURIComponent(nextHostSession.slug)}`}
                        data-testid="host-next-session-card"
                        className="group flex items-center justify-between gap-3 rounded-[18px] border border-[#1B4332]/15 bg-[#F4F8F5] px-4 py-3.5 transition-colors hover:border-[#1B4332]/35 hover:bg-[#EEF4F0]"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#1B4332]">
                            {host.name}의 다음 세션
                          </p>
                          <p className="mt-0.5 truncate text-[14px] font-extrabold text-[#121F18] group-hover:text-[#1B4332]">
                            {nextHostSession.title}
                          </p>
                          <p className="mt-0.5 truncate text-[12px] tabular-nums text-[#53635A]">
                            {formatSessionDate(
                              getEffectiveSessionStart(nextHostSession, nowMs)
                            )}{" "}
                            · {nextHostSession.locationName} ·{" "}
                            {nextHostCounts.spotsLeft <= 0
                              ? nextHostSession.allowWaitlist
                                ? "대기 가능"
                                : "정원 마감"
                              : `잔여 ${nextHostCounts.spotsLeft}석`}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#1B4332] px-3.5 py-1.5 text-[12px] font-bold text-[#FAFBF9] transition-colors group-hover:bg-[#245741]">
                          바로 보기 →
                        </span>
                      </Link>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Single 1-Line Restrained Viral Hook */}
            <div className="mt-6 border-t border-[#121F18]/[0.07] pt-5">
              <Link
                href="/new"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#53635A] transition-colors hover:text-[#1B4332]"
              >
                내 세션도 30초 만에 열기 →
              </Link>
            </div>
          </article>

          {/* RIGHT 5 COLUMNS: DESKTOP STICKY DEEP PINE INVITATION TICKET */}
          <aside className="hidden lg:sticky lg:top-[84px] lg:col-span-5 lg:block">
            <div
              data-testid="mood2-ticket-card"
              className="rounded-[24px] border border-[#121F18]/[0.09] bg-white p-[22px] shadow-[0_20px_48px_-24px_rgba(18,31,24,0.16)]"
            >
              {renderTicketSummaryHeader()}
              <div className="mt-4.5">{renderRsvpBody("desktop")}</div>
            </div>
          </aside>
        </div>
      </div>

      {/* MOBILE FLOATING PILL ACTION BAR (SAFE ABOVE 54px MOBILE BOTTOM NAV) */}
      <div
        data-testid="invite-mobile-bar"
        className="fixed inset-x-3 bottom-[calc(64px+env(safe-area-inset-bottom))] z-40 sm:bottom-5 lg:hidden"
      >
        <div className="mx-auto flex max-w-[540px] items-center justify-between gap-3 rounded-full border border-[#121F18]/[0.12] bg-white py-2 pl-[18px] pr-2 shadow-[0_18px_40px_-12px_rgba(18,31,24,0.28)]">
          <div className="min-w-0">
            <p className="font-grotesk text-[15px] font-bold leading-tight tabular-nums text-[#121F18]">
              {priceLabel}
            </p>
            <p
              className={`mt-0.5 truncate text-[11.5px] font-semibold tabular-nums ${
                myRegistration
                  ? "text-[#1B4332]"
                  : isUrgent
                    ? "text-[#B84A32]"
                    : counts.spotsLeft > 0 || session.allowWaitlist
                      ? "text-[#1B4332]"
                      : "text-[#53635A]"
              }`}
            >
              {myRegistration && statusInfo
                ? `${statusInfo.label} · 패스 보기`
                : counts.spotsLeft > 0
                  ? `잔여 ${counts.spotsLeft}석 · ${counts.confirmed}/${session.capacity}명`
                  : session.allowWaitlist
                    ? "정원 마감 · 대기 가능"
                    : "정원 마감"}
            </p>
          </div>

          {myRegistration ? (
            <button
              type="button"
              data-testid="mobile-floating-cta"
              onClick={openMobileSheet}
              className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-[#1B4332] px-[18px] text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
            >
              <Ticket className="h-3.5 w-3.5" />
              내 패스 보기
            </button>
          ) : !isAuthenticated ? (
            <button
              type="button"
              data-testid="mobile-floating-cta"
              onClick={openMobileSheet}
              className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-[#FEE500] px-[18px] text-[13px] font-bold text-[#191919] transition-colors hover:bg-[#F5DC00]"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#191919"
                  d="M12 3C6.477 3 2 6.463 2 10.735c0 2.748 1.825 5.16 4.572 6.535-.199.742-.723 2.69-.828 3.106-.13.516.189.509.398.37.164-.109 2.607-1.771 3.662-2.487.705.1 1.437.152 2.196.152 5.523 0 10-3.463 10-7.676C22 6.463 17.523 3 12 3z"
                />
              </svg>
              카카오 1초 참여
            </button>
          ) : isMembersOnly && inviteParam && checkingInviteToken && !hasMemberAccess ? (
            <button
              type="button"
              disabled
              className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-[#EEF4F0] px-[18px] text-[13px] font-bold text-[#1B4332] opacity-80"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              확인 중...
            </button>
          ) : isMembersOnly && !hasMemberAccess ? (
            <button
              type="button"
              data-testid="mobile-floating-cta"
              onClick={openMobileSheet}
              className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-[#1B4332] px-[18px] text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
            >
              {myCrewMembership?.status === "pending"
                ? "정회원 승인 대기"
                : "정회원 신청하기"}
            </button>
          ) : (
            <button
              type="button"
              data-testid="mobile-floating-cta"
              onClick={openMobileSheet}
              className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-[#1B4332] px-[18px] text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
            >
              참여 신청하기
            </button>
          )}
        </div>
      </div>

      {/* MOBILE BOTTOM SHEET */}
      {mobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="세션 참여 신청"
          data-testid="invite-mobile-sheet"
          className="fixed inset-0 z-50 flex items-end bg-[#121F18]/45 backdrop-blur-xs lg:hidden"
          onClick={closeMobileSheet}
        >
          <div
            className="max-h-[86vh] w-full overflow-y-auto rounded-t-[28px] bg-white px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-3 shadow-[0_-20px_50px_-16px_rgba(18,31,24,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#121F18]/15"
              aria-hidden="true"
            />
            <div className="mb-4 flex items-center justify-between gap-2">
              <p className="truncate text-[16px] font-bold text-[#121F18]">
                {session.title}
              </p>
              <button
                type="button"
                data-testid="invite-mobile-sheet-close"
                onClick={closeMobileSheet}
                aria-label="닫기"
                className="rounded-full border border-[#121F18]/[0.1] p-1.5 text-[#53635A] transition-colors hover:border-[#1B4332]/30 hover:text-[#121F18]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {renderTicketSummaryHeader()}
            <div className="mt-4.5">{renderRsvpBody("mobile")}</div>
          </div>
        </div>
      )}

      {shareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="초대 링크 공유"
          data-testid="invite-share-modal"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#121F18]/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setShareModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-[26px] border border-[#121F18]/[0.10] bg-white p-5 pb-[calc(24px+env(safe-area-inset-bottom))] shadow-[0_28px_60px_-20px_rgba(18,31,24,0.36)] sm:rounded-[24px] sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#121F18]/15 sm:hidden"
              aria-hidden="true"
            />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[16px] font-extrabold tracking-[-0.02em] text-[#121F18]">
                  초대 링크 공유
                </p>
                <p className="mt-0.5 truncate text-[12.5px] text-[#53635A]">
                  {session.title}
                </p>
              </div>
              <button
                type="button"
                data-testid="invite-share-modal-close"
                aria-label="공유 창 닫기"
                onClick={() => setShareModalOpen(false)}
                className="rounded-full border border-[#121F18]/[0.10] p-1.5 text-[#53635A] transition-colors hover:border-[#1B4332]/30 hover:text-[#121F18]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Invite Link Copy Box */}
            <div className="mt-4 rounded-[16px] border border-[#121F18]/[0.09] bg-[#FAFBF9] p-3">
              <p className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#53635A]">
                <Link2 className="h-3.5 w-3.5 text-[#1B4332]" />
                세션 초대 링크
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  aria-label="초대 링크 주소"
                  data-testid="invite-share-url-input"
                  value={getInviteShareUrl()}
                  onFocus={(e) => e.currentTarget.select()}
                  className="h-10 min-w-0 flex-1 rounded-[10px] border border-[#121F18]/[0.09] bg-white px-3 font-grotesk text-[12.5px] font-medium text-[#121F18] focus:border-[#1B4332] focus:outline-none"
                />
                <button
                  type="button"
                  data-testid="invite-copy-link-btn"
                  onClick={() => void handleCopyInviteLink()}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#1B4332] px-4 text-[12.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      복사됨
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      링크 복사
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Secondary Share Actions */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="invite-copy-notice-btn"
                onClick={() => void handleCopyGroupNotice()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.10] bg-white px-3.5 text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
              >
                {copiedNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#1B4332]" />
                    공지 복사됨
                  </>
                ) : (
                  <>
                    <MessageSquareText className="h-3.5 w-3.5 text-[#1B4332]" />
                    단톡 공지 복사
                  </>
                )}
              </button>

              <button
                type="button"
                data-testid="invite-native-share-btn"
                onClick={() => void handleNativeShareSession()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.10] bg-white px-3.5 text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
              >
                <Share2 className="h-3.5 w-3.5 text-[#1B4332]" />
                다른 앱으로 공유
              </button>
            </div>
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
