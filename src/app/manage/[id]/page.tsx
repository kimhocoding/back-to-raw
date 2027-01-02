"use client";

import React, { Suspense, useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Loader2,
  Megaphone,
  MessageSquareText,
  MoreHorizontal,
  Pencil,
  ScanBarcode,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  CohostRole,
  getPillarConfig,
  getPillarForCategory,
  RegistrationStatus,
} from "@/lib/types";
import {
  buildHostSessionInviteUrl,
  buildKakaoGroupShareText,
  formatPriceLabel,
  formatSessionDate,
  getEffectiveSessionStart,
  getSessionSharePath,
  getStatusLabel,
} from "@/lib/format";
import {
  AlimtalkCenterPanel,
  ComposerEventType,
} from "@/components/AlimtalkComposerModal";
import { StoryPosterModal } from "@/components/StoryPosterModal";
import { SessionPhotoAlbum } from "@/components/SessionPhotoAlbum";
import {
  BarcodeScannerModal,
  BarcodeScanResult,
} from "@/components/BarcodeScannerModal";
import { ManageReportPanel } from "@/components/ManageReportPanel";
import { PillarIcon } from "@/components/PineIcons";
import {
  RawPebbleCharacter,
  RawPebbleLogoMark,
} from "@/components/RawPebbleCharacter";

type ManageTab = "attendees" | "alimtalk" | "photos" | "cohosts" | "report";
type StatusFilter =
  | "all"
  | "pending_payment"
  | "confirmed"
  | "waitlisted"
  | "attended";

const inputCls =
  "h-10 w-full min-w-0 rounded-[11px] border border-[#121F18]/[0.10] bg-[#F7F9F7] px-3.5 text-[13px] font-medium text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20";

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback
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
}

function ManageRoomContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = params.id;
  const justCreated = searchParams.get("created") === "1";

  const {
    hydrated,
    loadingLive,
    isAuthenticated,
    currentUser,
    sessions,
    cohosts: allCohosts,
    registrations,
    crewMembers,
    getSessionById,
    getHostById,
    getSessionCounts,
    getCohostsBySessionId,
    getPhotosBySessionId,
    isSessionOwner,
    canManageSession,
    canStaffSession,
    updateRegistrationStatus,
    reviewCrewMember,
    updateSessionAnnouncement,
    deleteSession,
    createCohostInvite,
    revokeCohost,
    openAuthModal,
    showToast,
  } = useApp();

  const session = getSessionById(sessionId);
  const host = session ? getHostById(session.hostId) : undefined;
  const isOwner = session ? isSessionOwner(session.id) : false;
  const isManager = session ? canManageSession(session.id) : false;
  const isStaff = session ? canStaffSession(session.id) : false;

  const [activeTab, setActiveTab] = useState<ManageTab>("attendees");
  const [alimtalkInitialEventType, setAlimtalkInitialEventType] =
    useState<ComposerEventType>("host_notice");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [checkinInput, setCheckinInput] = useState("");
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [posterModalOpen, setPosterModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [busyRegId, setBusyRegId] = useState<string | null>(null);
  const [busyCrewId, setBusyCrewId] = useState<string | null>(null);
  const [importingPrevCohosts, setImportingPrevCohosts] = useState(false);
  const [pinnedNoticeOpen, setPinnedNoticeOpen] = useState(false);

  // Notice draft derived from existing session.hostAnnouncement
  const [noticeDraft, setNoticeDraft] = useState<string | null>(null);
  const [savingNotice, setSavingNotice] = useState(false);

  // 2-step confirmation states (Zero window.confirm)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingSession, setDeletingSession] = useState(false);
  const [issuingStaffLink, setIssuingStaffLink] = useState(false);
  const [confirmCancelRegId, setConfirmCancelRegId] = useState<string | null>(
    null
  );

  // Co-host invite state
  const [cohostLabel, setCohostLabel] = useState("");
  const [cohostRole, setCohostRole] = useState<CohostRole>("staff");
  const [creatingCohost, setCreatingCohost] = useState(false);
  const [latestInviteToken, setLatestInviteToken] = useState<string | null>(
    null
  );
  const [latestInviteLabel, setLatestInviteLabel] = useState("");
  const [latestInviteRole, setLatestInviteRole] = useState<CohostRole>("staff");
  const [confirmRevokeCohostId, setConfirmRevokeCohostId] = useState<
    string | null
  >(null);
  const [revokingCohostId, setRevokingCohostId] = useState<string | null>(
    null
  );

  const pendingCrewMembers = useMemo(() => {
    if (
      !session ||
      session.visibility !== "members_only" ||
      !host ||
      host.ownerId !== currentUser.id
    ) {
      return [];
    }
    return crewMembers.filter(
      (m) => m.hostId === session.hostId && m.status === "pending"
    );
  }, [session, host, currentUser.id, crewMembers]);

  const handleReviewPendingCrew = async (
    memberId: string,
    status: "active" | "rejected"
  ) => {
    setBusyCrewId(memberId);
    try {
      await reviewCrewMember(memberId, {
        status,
        sessionId: status === "active" && session ? session.id : undefined,
      });
    } finally {
      setBusyCrewId(null);
    }
  };

  const sessionRegs = useMemo(
    () =>
      registrations
        .filter((r) => r.sessionId === sessionId && r.status !== "cancelled")
        .sort((a, b) => {
          if (a.status === "pending_payment" && b.status !== "pending_payment") {
            return -1;
          }
          if (a.status !== "pending_payment" && b.status === "pending_payment") {
            return 1;
          }
          return b.createdAt.localeCompare(a.createdAt);
        }),
    [registrations, sessionId]
  );

  const regularCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of registrations) {
      if (r.status === "attended" || r.status === "confirmed") {
        map.set(r.userId, (map.get(r.userId) ?? 0) + 1);
      }
    }
    return map;
  }, [registrations]);

  const filteredRegs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessionRegs.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.applicantName} ${r.depositorName ?? ""} ${
          r.emergencyContact
        } ${r.checkinCode} ${r.customAnswer ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sessionRegs, statusFilter, searchQuery]);

  const visiblePendingCrew = useMemo(() => {
    if (statusFilter !== "all" && statusFilter !== "pending_payment") {
      return [];
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return pendingCrewMembers;
    return pendingCrewMembers.filter((m) => {
      const hay = `${m.memberName} ${m.joinAnswer ?? ""} ${
        m.emergencyContact ?? ""
      }`.toLowerCase();
      return hay.includes(q);
    });
  }, [pendingCrewMembers, statusFilter, searchQuery]);

  const handleStatusChange = useCallback(
    async (regId: string, next: RegistrationStatus) => {
      setBusyRegId(regId);
      try {
        await updateRegistrationStatus(regId, next);
        setConfirmCancelRegId((prev) => (prev === regId ? null : prev));
      } finally {
        setBusyRegId(null);
      }
    },
    [updateRegistrationStatus]
  );

  const handleDetectBarcodeCode = useCallback(
    async (rawCode: string): Promise<BarcodeScanResult> => {
      const cleaned = rawCode.trim().toUpperCase();
      if (!cleaned) {
        return { ok: false, message: "체크인 코드를 입력해 주세요." };
      }

      const matched = sessionRegs.find(
        (r) =>
          r.checkinCode.toUpperCase() === cleaned ||
          r.checkinCode.toUpperCase().endsWith(cleaned)
      );

      if (!matched) {
        showToast(`일치하는 체크인 코드가 없습니다: ${cleaned}`, "error");
        return {
          ok: false,
          message: `일치하는 체크인 코드가 없습니다: ${cleaned}`,
        };
      }

      if (matched.status === "attended") {
        return {
          ok: true,
          attendeeName: matched.applicantName,
          statusLabel: "이미 출석 완료",
          message: `${matched.applicantName} 님은 이미 출석 완료 상태입니다 (${matched.checkinCode})`,
        };
      }

      await handleStatusChange(matched.id, "attended");
      return {
        ok: true,
        attendeeName: matched.applicantName,
        statusLabel: "출석 완료",
        message: `${matched.applicantName} 님 출석 완료 (${matched.checkinCode})`,
      };
    },
    [sessionRegs, handleStatusChange, showToast]
  );

  // LOADING STATE
  if (!hydrated || (loadingLive && !session)) {
    return (
      <div className="flex min-h-[72vh] items-center justify-center bg-[#FAFBF9] px-4 py-20 text-center text-sm text-[#53635A]">
        불러오는 중...
      </div>
    );
  }

  // NOT FOUND STATE
  if (!session) {
    return (
      <div className="flex min-h-[72vh] items-center justify-center bg-[#FAFBF9] px-4 py-16">
        <div
          data-testid="manage-not-found"
          className="w-full max-w-md rounded-[24px] border border-[#121F18]/[0.08] bg-white p-8 text-center shadow-[0_18px_42px_-26px_rgba(18,31,24,0.18)]"
        >
          <div className="mx-auto flex justify-center">
            <RawPebbleCharacter variant="default" size={64} />
          </div>
          <h1 className="mt-4 font-display text-[20px] font-extrabold text-[#121F18]">
            세션을 찾을 수 없어요
          </h1>
          <p className="mt-1.5 text-[13px] text-[#53635A]">
            삭제되었거나 주소가 잘못된 세션입니다.
          </p>
          <Link
            href="/my?tab=host"
            className="mt-5 inline-flex h-10 items-center rounded-full bg-[#1B4332] px-5 text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
          >
            호스트 관리로 이동
          </Link>
        </div>
      </div>
    );
  }

  // UNAUTHENTICATED GATE
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[72vh] items-center justify-center bg-[#FAFBF9] px-4 py-16">
        <div
          data-testid="manage-unauth-gate"
          className="w-full max-w-md rounded-[24px] border border-[#121F18]/[0.08] bg-white p-8 text-center shadow-[0_18px_42px_-26px_rgba(18,31,24,0.18)]"
        >
          <div className="mx-auto flex justify-center">
            <RawPebbleCharacter variant="default" size={64} interactive />
          </div>
          <h1 className="mt-4 font-display text-[20px] font-extrabold text-[#121F18]">
            호스트 로그인이 필요해요
          </h1>
          <p className="mt-1.5 text-[13px] text-[#53635A]">
            카카오 1초 로그인 후 운영 룸을 열어보세요.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal("로그인 후 운영 룸을 열어보세요.")}
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#FEE500] text-[14px] font-bold text-[#191919] transition-colors hover:bg-[#F5DC00]"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#191919"
                d="M12 3C6.477 3 2 6.463 2 10.735c0 2.748 1.825 5.16 4.572 6.535-.199.742-.723 2.69-.828 3.106-.13.516.189.509.398.37.164-.109 2.607-1.771 3.662-2.487.705.1 1.437.152 2.196.152 5.523 0 10-3.463 10-7.676C22 6.463 17.523 3 12 3z"
              />
            </svg>
            카카오로 1초 로그인
          </button>
        </div>
      </div>
    );
  }

  // FORBIDDEN (NON-STAFF) GATE
  if (!isStaff) {
    return (
      <div className="flex min-h-[72vh] items-center justify-center bg-[#FAFBF9] px-4 py-16">
        <div
          data-testid="manage-forbidden-gate"
          className="w-full max-w-md rounded-[24px] border border-[#121F18]/[0.08] bg-white p-8 text-center shadow-[0_18px_42px_-26px_rgba(18,31,24,0.18)]"
        >
          <div className="mx-auto flex justify-center">
            <RawPebbleCharacter variant="default" size={64} />
          </div>
          <h1 className="mt-4 font-display text-[20px] font-extrabold text-[#121F18]">
            운영진 전용 공간이에요
          </h1>
          <p className="mt-1.5 text-[13px] text-[#53635A]">
            호스트 또는 초대받은 운영진만 접근할 수 있습니다.
          </p>
          <Link
            href={`/s/${encodeURIComponent(session.slug)}`}
            className="mt-5 inline-flex h-10 items-center rounded-full bg-[#1B4332] px-5 text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
          >
            초대장 보러 가기
          </Link>
        </div>
      </div>
    );
  }

  const noticeText = noticeDraft ?? session.hostAnnouncement ?? "";
  const counts = getSessionCounts(session.id);
  const totalPendingCount = counts.pending + pendingCrewMembers.length;
  const photos = getPhotosBySessionId(session.id);
  const cohosts = getCohostsBySessionId(session.id);

  // P1-6: Previous cohosts from other sessions owned by the same host (deduplicated)
  const previousCohosts = (() => {
    const sameHostOtherSessionIds = new Set(
      sessions
        .filter((s) => s.hostId === session.hostId && s.id !== session.id)
        .map((s) => s.id)
    );
    const currentKeys = new Set(
      cohosts.map(
        (c) =>
          `${c.role}::${(c.invitedLabel || c.displayName || "").trim().toLowerCase()}`
      )
    );
    const seen = new Set<string>();
    const list: Array<{ role: CohostRole; label: string }> = [];
    for (const c of allCohosts) {
      if (c.status === "revoked" || !sameHostOtherSessionIds.has(c.sessionId)) {
        continue;
      }
      const label = (c.invitedLabel || c.displayName || "").trim();
      if (!label) continue;
      const key = `${c.role}::${label.toLowerCase()}`;
      if (currentKeys.has(key) || seen.has(key)) continue;
      seen.add(key);
      list.push({ role: c.role, label });
    }
    return list;
  })();

  const handleImportPreviousCohosts = async () => {
    if (previousCohosts.length === 0) return;
    setImportingPrevCohosts(true);
    let createdCount = 0;
    try {
      for (const prev of previousCohosts) {
        const res = await createCohostInvite(session.id, prev.role, prev.label);
        if (res.ok) createdCount += 1;
      }
      if (createdCount > 0) {
        showToast(
          `이전 운영진 ${createdCount}명의 초대 링크를 불러왔습니다.`,
          "volt"
        );
      }
    } finally {
      setImportingPrevCohosts(false);
    }
  };
  const pillarId = getPillarForCategory(session.sportCategory);
  const pillarCfg = getPillarConfig(pillarId);
  const sharePath = getSessionSharePath(session);
  const sharePathDisplay = getSessionSharePath(session, { encodeSlug: false });
  const inviteUrl = buildHostSessionInviteUrl(
    session,
    typeof window !== "undefined" ? window.location.origin : "https://backtoraw.kr"
  );

  const handleCopyInviteLink = async () => {
    const ok = await copyTextSafely(inviteUrl);
    showToast(
      ok ? "초대 링크 복사 완료" : "복사에 실패했습니다.",
      ok ? "volt" : "error"
    );
  };

  const handleCopyGroupText = async () => {
    setMoreMenuOpen(false);
    const summary = buildKakaoGroupShareText(session, host, inviteUrl);
    const ok = await copyTextSafely(summary);
    showToast(
      ok ? "초대 문구 복사 완료" : "복사에 실패했습니다.",
      ok ? "volt" : "error"
    );
  };

  const handleCopyStaffCheckinLink = async () => {
    if (issuingStaffLink) return;
    setIssuingStaffLink(true);
    try {
      const res = await fetch("/api/checkin/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: session.id }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        message?: string;
      };
      if (!res.ok || !json.ok || !json.url) {
        showToast(
          json.message || "스태프 체크인 링크 생성에 실패했습니다.",
          "error"
        );
        return;
      }
      const fullUrl = `${window.location.origin}${json.url}`;
      const copied = await copyTextSafely(fullUrl);
      setMoreMenuOpen(false);
      showToast(
        copied
          ? "체크인 전용 스태프 링크가 복사되었습니다. (출석 체크만 허용)"
          : `스태프 링크: ${fullUrl}`,
        copied ? "volt" : "dark"
      );
    } catch {
      showToast("스태프 링크 생성 중 오류가 발생했습니다.", "error");
    } finally {
      setIssuingStaffLink(false);
    }
  };

  const handleQuickCodeCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = checkinInput.trim().toUpperCase();
    if (!cleaned) return;
    const res = await handleDetectBarcodeCode(cleaned);
    if (res.ok) {
      setCheckinInput("");
    }
  };

  const handleDownloadCsv = () => {
    const header = [
      "이름",
      "상태",
      "입금자명",
      "연락처",
      "코드",
      "답변",
      "신청일시",
    ];
    const rows = sessionRegs.map((r) => [
      r.applicantName,
      getStatusLabel(r.status, session).label,
      r.depositorName || "",
      r.emergencyContact,
      r.checkinCode,
      (r.customAnswer || "").replace(/[\r\n,]+/g, " "),
      formatSessionDate(r.createdAt),
    ]);
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((cols) =>
          cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")
        )
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backtoraw-roster-${session.slug || "session"}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("CSV 저장 완료", "dark");
  };

  const handleConfirmDeleteSession = async () => {
    setDeletingSession(true);
    try {
      const res = await deleteSession(session.id);
      if (res.ok) {
        setConfirmDeleteOpen(false);
        router.push("/my?tab=host");
      }
    } finally {
      setDeletingSession(false);
    }
  };

  const handleCreateCohost = async (e: React.FormEvent) => {
    e.preventDefault();
    const labelText = cohostLabel.trim();
    if (!labelText) return;
    setCreatingCohost(true);
    try {
      const res = await createCohostInvite(
        session.id,
        cohostRole,
        labelText
      );
      if (res.ok && res.inviteToken) {
        setLatestInviteToken(res.inviteToken);
        setLatestInviteLabel(labelText);
        setLatestInviteRole(cohostRole);
        setCohostLabel("");
      }
    } finally {
      setCreatingCohost(false);
    }
  };

  const handleRevokeCohost = async (cohostId: string) => {
    setRevokingCohostId(cohostId);
    try {
      await revokeCohost(cohostId);
      setConfirmRevokeCohostId((prev) => (prev === cohostId ? null : prev));
    } finally {
      setRevokingCohostId(null);
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNotice(true);
    try {
      await updateSessionAnnouncement(session.id, noticeText.trim());
    } finally {
      setSavingNotice(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBF9]">
      <div className="mx-auto max-w-[1040px] px-4 py-5 pb-24 sm:px-7 sm:py-7 lg:pb-16">
        {/* TOP UTILITY BAR */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <Link
            href="/my?tab=host"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#53635A] transition-colors hover:text-[#1B4332]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>호스트 관리</span>
          </Link>

          <div className="relative flex shrink-0 items-center gap-2">
            <Link
              href={sharePath}
              target="_blank"
              className="inline-flex h-9 items-center gap-1 rounded-full border border-[#121F18]/[0.11] bg-white px-3.5 text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
            >
              초대장 보기
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            {isManager && (
              <Link
                href={`/new?edit=${encodeURIComponent(session.id)}`}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-[#121F18]/[0.11] bg-white px-3.5 text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
              >
                <Pencil className="h-3.5 w-3.5" />
                수정
              </Link>
            )}

            <button
              type="button"
              data-testid="manage-more-menu-btn"
              aria-label="더보기"
              aria-expanded={moreMenuOpen}
              onClick={() => setMoreMenuOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#121F18]/[0.11] bg-white text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {/* MORE DROPDOWN MENU (초대 문구 복사 · 스태프 체크인 링크 · 운영진 초대 · 세션 삭제) */}
            {moreMenuOpen && (
              <div
                data-testid="manage-more-menu"
                className="absolute right-0 top-11 z-30 w-52 overflow-hidden rounded-[16px] border border-[#121F18]/[0.10] bg-white py-1.5 text-[12.5px] text-[#121F18] shadow-xl"
              >
                <button
                  type="button"
                  data-testid="share-kit-group-text"
                  onClick={() => void handleCopyGroupText()}
                  className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left font-semibold text-[#121F18] transition-colors hover:bg-[#FAFBF9] hover:text-[#1B4332]"
                >
                  <MessageSquareText className="h-3.5 w-3.5 text-[#1B4332]" />
                  초대 문구 복사
                </button>
                <button
                  type="button"
                  data-testid="more-menu-staff-checkin-btn"
                  disabled={issuingStaffLink}
                  onClick={() => void handleCopyStaffCheckinLink()}
                  className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left font-semibold text-[#121F18] transition-colors hover:bg-[#FAFBF9] hover:text-[#1B4332] disabled:opacity-50"
                >
                  <Link2 className="h-3.5 w-3.5 text-[#1B4332]" />
                  스태프 체크인 링크 복사
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setActiveTab("cohosts");
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left font-semibold text-[#121F18] transition-colors hover:bg-[#FAFBF9] hover:text-[#1B4332]"
                >
                  <UserPlus className="h-3.5 w-3.5 text-[#53635A]" />
                  운영진 초대
                </button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setConfirmDeleteOpen(true);
                    }}
                    className="flex w-full items-center gap-2 border-t border-[#121F18]/[0.06] px-3.5 py-2.5 text-left font-semibold text-[#B84A32] transition-colors hover:bg-[#FDF2EF]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    세션 삭제
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* UNIFIED SESSION HERO CARD (THUMBNAIL + INFO + 4 KPI + OPTION A 2-BUTTON SHARE BAR) */}
        <section
          data-testid="manage-hero-card"
          className="overflow-hidden rounded-[22px] border border-[#121F18]/[0.08] bg-white shadow-[0_14px_36px_-24px_rgba(18,31,24,0.18)]"
        >
          {justCreated && (
            <div className="flex items-center gap-2 bg-[#EEF4F0] px-5 py-2.5 text-[12.5px] font-bold text-[#1B4332]">
              <RawPebbleLogoMark size={18} className="shrink-0" />
              <span>
                세션이 발행되었어요! 아래 초대 링크를 공유해 첫 참가자를 모아보세요.
              </span>
            </div>
          )}

          {/* Upper Body: Poster + Session Meta + 4 KPI Box */}
          <div className="flex flex-col justify-between gap-4 p-4 sm:p-5 lg:flex-row lg:items-center">
            <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
              <Link
                href={`/s/${encodeURIComponent(session.slug)}`}
                target="_blank"
                className="h-[54px] w-[72px] shrink-0 overflow-hidden rounded-[12px] border border-[#121F18]/[0.08] bg-[#EEF2EF] sm:h-[81px] sm:w-[108px] sm:rounded-[14px]"
              >
                <img
                  src={session.posterUrl || "/posters/print-move-01.jpg"}
                  alt={session.title}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4F0] px-2.5 py-0.5 font-grotesk text-[11px] font-bold text-[#1B4332]">
                    <PillarIcon pillar={pillarId} size={12} />
                    <span>
                      {pillarCfg.number} {pillarCfg.en}
                    </span>
                  </span>
                  {session.visibility === "members_only" ? (
                    <span className="rounded-full bg-[#1B4332] px-2.5 py-0.5 text-[10.5px] font-bold text-[#FAFBF9]">
                      정회원 전용
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#EEF2EF] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#53635A]">
                      {session.isPublicExplore === false ? "링크 전용" : "공개 캘린더"}
                    </span>
                  )}
                </div>

                <h1 className="mt-1.5 font-display text-[19px] font-extrabold leading-snug tracking-[-0.03em] text-[#121F18] break-keep sm:text-[23px]">
                  {session.title}
                </h1>
                <p className="mt-1 truncate text-[12.5px] tabular-nums text-[#53635A]">
                  {formatSessionDate(getEffectiveSessionStart(session))} ·{" "}
                  {session.locationName} ·{" "}
                  {formatPriceLabel(session.pricingType, session.priceKrw)}
                </p>
              </div>
            </div>

            {/* 4-KPI Summary Box */}
            <div
              data-testid="manage-status-strip"
              className="grid shrink-0 grid-cols-4 divide-x divide-[#121F18]/[0.07] rounded-[16px] border border-[#121F18]/[0.07] bg-[#FAFBF9] py-2.5 text-center"
            >
              <div className="px-3 sm:px-4">
                <p className="font-grotesk text-[16px] font-extrabold tabular-nums text-[#1B4332] sm:text-[18px]">
                  {counts.confirmed}/{session.capacity}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#7C8C83]">
                  확정
                </p>
              </div>
              <div className="px-3 sm:px-4">
                <p
                  className={`font-grotesk text-[16px] font-extrabold tabular-nums sm:text-[18px] ${
                    totalPendingCount > 0 ? "text-[#B84A32]" : "text-[#121F18]"
                  }`}
                >
                  {totalPendingCount}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#7C8C83]">
                  승인 대기
                </p>
              </div>
              <div className="px-3 sm:px-4">
                <p className="font-grotesk text-[16px] font-extrabold tabular-nums text-[#121F18] sm:text-[18px]">
                  {counts.attended}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#7C8C83]">
                  출석
                </p>
              </div>
              <div className="px-3 sm:px-4">
                <p className="font-grotesk text-[16px] font-extrabold tabular-nums text-[#121F18] sm:text-[18px]">
                  {photos.length}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#7C8C83]">
                  포토
                </p>
              </div>
            </div>
          </div>

          {/* Lower Integrated Share Bar — OPTION A (EXACTLY 2 BUTTONS!) */}
          <div
            data-testid="viral-share-kit-bar"
            className="flex flex-col justify-between gap-2.5 border-t border-[#121F18]/[0.06] bg-[#F6F9F7] px-4 py-3 sm:flex-row sm:items-center sm:px-5"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-[#1B4332]"
                aria-hidden="true"
              />
              <span className="shrink-0 text-[12.5px] font-bold text-[#121F18]">
                1초 공유
              </span>
              <span className="hidden truncate font-mono text-[11.5px] text-[#7C8C83] sm:inline">
                {sharePathDisplay}
              </span>
            </div>

            <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:items-center">
              <button
                type="button"
                data-testid="share-kit-link"
                onClick={() => void handleCopyInviteLink()}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-4 text-[12.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
              >
                <Copy className="h-3.5 w-3.5" />
                초대 링크 복사
              </button>

              <button
                type="button"
                data-testid="share-kit-poster"
                onClick={() => setPosterModalOpen(true)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.11] bg-white px-4 text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332] hover:text-[#1B4332]"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[#1B4332]" />
                9:16 포스터
              </button>
            </div>
          </div>
          {session.visibility === "members_only" && (
            <div
              data-testid="members-only-share-hint"
              className="border-t border-[#121F18]/[0.05] bg-[#F6F9F7]/70 px-4 py-2 text-[11.5px] text-[#53635A] sm:px-5"
            >
              정회원 전용 초대 링크가 자동 포함돼요. 이 링크로 신청한 멤버는 별도 승인 없이 정회원 자동 등록과 함께 바로 확정됩니다.
            </div>
          )}
        </section>

        {/* 5-TAB SEGMENTED PILL NAVIGATION */}
        <div
          role="tablist"
          aria-label="운영 룸 메뉴"
          className="mt-5 flex w-full items-center justify-between gap-0.5 rounded-full border border-[#121F18]/[0.06] bg-[#EEF2EF] p-1 sm:inline-flex sm:w-auto sm:gap-1 print:hidden"
        >
          {(
            [
              {
                id: "attendees",
                label: "참가자",
                count: sessionRegs.length + pendingCrewMembers.length,
                dot: totalPendingCount > 0,
              },
              { id: "alimtalk", label: "알림톡 · 공지", mobileLabel: "알림톡" },
              { id: "photos", label: "포토", count: photos.length },
              { id: "cohosts", label: "운영진", count: cohosts.length },
              { id: "report", label: "결과 리포트", mobileLabel: "리포트" },
            ] as Array<{
              id: ManageTab;
              label: string;
              mobileLabel?: string;
              count?: number;
              dot?: boolean;
            }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`manage-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex h-[36px] flex-auto items-center justify-center gap-0.5 whitespace-nowrap rounded-full px-2 text-[11.5px] transition-all sm:flex-none sm:gap-1 sm:px-4 sm:text-[13px] ${
                  active
                    ? "bg-[#1B4332] font-bold text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.5)]"
                    : "font-semibold text-[#53635A] hover:text-[#121F18]"
                }`}
              >
                {tab.mobileLabel ? (
                  <>
                    <span className="sm:hidden">{tab.mobileLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </>
                ) : (
                  <span>{tab.label}</span>
                )}
                {typeof tab.count === "number" && (
                  <span className="font-grotesk text-[10.5px] tabular-nums opacity-85 sm:text-[11px]">
                    {tab.count}
                  </span>
                )}
                {tab.dot && (
                  <span
                    aria-label="승인 대기 있음"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B84A32]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* ============================================================
            TAB 1: 참가자 (2-ROW TOOLBAR + BARCODE SCAN + ROSTER)
        ============================================================ */}
        {activeTab === "attendees" && (
          <div className="mt-5 space-y-4">
            {/* ROW 1: STATUS FILTER PILLS + CSV */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    {
                      id: "all",
                      label: `전체 ${sessionRegs.length + pendingCrewMembers.length}`,
                    },
                    {
                      id: "pending_payment",
                      label: `승인 대기 ${totalPendingCount}`,
                      urgent: totalPendingCount > 0,
                    },
                    { id: "confirmed", label: `확정 ${counts.confirmed}` },
                    { id: "waitlisted", label: `대기열 ${counts.waitlisted}` },
                    { id: "attended", label: `출석 ${counts.attended}` },
                  ] as Array<{
                    id: StatusFilter;
                    label: string;
                    urgent?: boolean;
                  }>
                ).map((chip) => {
                  const active = statusFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setStatusFilter(chip.id)}
                      className={`h-8 rounded-full border px-3 text-[12px] font-semibold tabular-nums transition-colors ${
                        active
                          ? "border-[#1B4332] bg-[#1B4332] font-bold text-[#FAFBF9]"
                          : chip.urgent
                            ? "border-[#B84A32]/25 bg-[#FDF2EF] font-bold text-[#B84A32] hover:border-[#B84A32]/50"
                            : "border-[#121F18]/[0.09] bg-white text-[#53635A] hover:border-[#1B4332]/35 hover:text-[#121F18]"
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#121F18]/[0.11] bg-white px-3.5 text-[12px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
                >
                  <Download className="h-3.5 w-3.5 text-[#53635A]" />
                  CSV 저장
                </button>
              </div>
            </div>

            {/* ROW 2: SEARCH BAR (6) + DEEP PINE QUICK CHECK-IN & BARCODE SCAN BAR (6) */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <div className="relative sm:col-span-6">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8C83]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="이름 · 입금자명 · 연락처 · 체크인 코드 검색"
                  className="h-[44px] w-full rounded-[14px] border border-[#121F18]/[0.09] bg-white pl-10 pr-3.5 text-[13px] text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                />
              </div>

              <form
                onSubmit={handleQuickCodeCheckin}
                className="flex h-[44px] items-center gap-1.5 rounded-[14px] border border-[#1B4332]/16 bg-[#F3F7F4] p-1.5 pl-2 sm:col-span-6"
              >
                <button
                  type="button"
                  data-testid="open-barcode-scanner-btn"
                  onClick={() => setScannerOpen(true)}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#1B4332]/20 bg-white px-3 text-[12px] font-bold text-[#1B4332] transition-colors hover:bg-[#EEF4F0]"
                >
                  <ScanBarcode className="h-3.5 w-3.5" />
                  바코드 스캔
                </button>

                <input
                  type="text"
                  aria-label="체크인 코드 입력"
                  value={checkinInput}
                  onChange={(e) => setCheckinInput(e.target.value)}
                  placeholder="RAW-XXXX"
                  className="min-w-0 flex-1 bg-transparent px-1.5 font-mono text-[12.5px] font-semibold uppercase text-[#121F18] placeholder:text-[#7C8C83] focus:outline-none"
                />

                <button
                  type="submit"
                  className="h-8 shrink-0 rounded-full bg-[#1B4332] px-3.5 text-[12px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                >
                  출석 처리
                </button>
              </form>
            </div>

            {/* ATTENDEE ROSTER LIST */}
            {filteredRegs.length === 0 && visiblePendingCrew.length === 0 ? (
              <div className="rounded-[20px] border border-[#121F18]/[0.08] bg-white px-6 py-12 text-center shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)]">
                <div className="mx-auto flex justify-center">
                  <RawPebbleCharacter variant={pillarId} size={56} />
                </div>
                <p className="mt-3 text-[14px] font-bold text-[#121F18]">
                  {sessionRegs.length === 0 && pendingCrewMembers.length === 0
                    ? "아직 신청한 참가자가 없어요."
                    : "조건에 맞는 참가자가 없어요."}
                </p>
                {sessionRegs.length === 0 && pendingCrewMembers.length === 0 && (
                  <p className="mt-1 text-[12.5px] text-[#7C8C83]">
                    초대 링크를 공유해 첫 멤버를 맞아보세요.
                  </p>
                )}
              </div>
            ) : (
              <div className="divide-y divide-[#121F18]/[0.06] overflow-hidden rounded-[20px] border border-[#121F18]/[0.08] bg-white shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)]">
                {visiblePendingCrew.map((member) => {
                  const busy = busyCrewId === member.id;
                  return (
                    <div
                      key={`pending-crew-${member.id}`}
                      data-testid={`pending-crew-row-${member.id}`}
                      className="flex flex-col justify-between gap-3.5 bg-gradient-to-r from-[#FDF2EF]/60 via-white to-white p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1B4332] font-grotesk text-[12px] font-bold text-[#FAFBF9]">
                          {member.memberInitials}
                        </span>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[14.5px] font-extrabold text-[#121F18]">
                              {member.memberName}
                            </span>
                            <span className="rounded-full bg-[#FDF2EF] px-2.5 py-0.5 text-[10.5px] font-bold text-[#B84A32]">
                              정회원 승인 대기
                            </span>
                          </div>

                          {member.joinAnswer?.trim() && (
                            <p className="mt-1 inline-block rounded-[9px] bg-[#F7F9F7] px-2.5 py-1 text-[12px] text-[#24332B] break-keep">
                              {member.joinAnswer.trim()}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          data-testid={`pending-crew-approve-${member.id}`}
                          onClick={() =>
                            void handleReviewPendingCrew(member.id, "active")
                          }
                          className="inline-flex h-8 items-center justify-center rounded-full bg-[#1B4332] px-3.5 text-[12px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-50"
                        >
                          {busy ? "처리 중" : "승인"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          data-testid={`pending-crew-reject-${member.id}`}
                          onClick={() =>
                            void handleReviewPendingCrew(member.id, "rejected")
                          }
                          className="inline-flex h-8 items-center justify-center rounded-full border border-[#121F18]/[0.12] bg-white px-3 text-[12px] font-semibold text-[#53635A] transition-colors hover:border-[#B84A32]/40 hover:text-[#B84A32] disabled:opacity-50"
                        >
                          거절
                        </button>
                      </div>
                    </div>
                  );
                })}

                {filteredRegs.map((reg) => {
                  const st = getStatusLabel(reg.status, session);
                  const visits = regularCountMap.get(reg.userId) ?? 1;
                  const isBusy = busyRegId === reg.id;
                  const isPending = reg.status === "pending_payment";
                  const isPaidSession =
                    (session.pricingType === "paid" ||
                      session.pricingType === "deposit") &&
                    session.priceKrw > 0;
                  const isConfirmingCancel = confirmCancelRegId === reg.id;

                  return (
                    <div
                      key={reg.id}
                      className={`flex flex-col justify-between gap-3.5 p-4 sm:flex-row sm:items-center ${
                        isPending
                          ? "bg-gradient-to-r from-[#FDF2EF]/60 via-white to-white"
                          : "bg-white"
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1B4332] font-grotesk text-[12px] font-bold text-[#FAFBF9]">
                          {reg.applicantInitials}
                        </span>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[14.5px] font-extrabold text-[#121F18]">
                              {reg.applicantName}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                isPending
                                  ? "bg-[#FDF2EF] text-[#B84A32]"
                                  : reg.status === "attended"
                                    ? "bg-[#1B4332] text-[#FAFBF9]"
                                    : "bg-[#EEF4F0] text-[#1B4332]"
                              }`}
                            >
                              {st.label}
                            </span>
                            {visits >= 2 && (
                              <span className="rounded-full bg-[#EEF2EF] px-2 py-0.5 font-grotesk text-[10.5px] font-semibold text-[#53635A]">
                                단골 {visits}회
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] tabular-nums text-[#53635A]">
                            {reg.depositorName && (
                              <span className="font-bold text-[#121F18]">
                                입금자: {reg.depositorName}
                              </span>
                            )}
                            <span>{reg.emergencyContact || "연락처 미입력"}</span>
                            <span className="font-mono text-[11.5px] text-[#7C8C83]">
                              {reg.checkinCode}
                            </span>
                          </div>

                          {reg.customAnswer && (
                            <p
                              className={`mt-1 inline-block px-2.5 py-1 text-[12px] break-keep ${
                                session.preQuestionOptions &&
                                session.preQuestionOptions.length > 0
                                  ? "rounded-full border border-[#1B4332]/20 bg-[#EEF4F0] font-semibold text-[#1B4332]"
                                  : "rounded-[9px] bg-[#F7F9F7] text-[#24332B]"
                              }`}
                            >
                              {reg.customAnswer}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                        {isConfirmingCancel ? (
                          <div className="flex items-center gap-1.5 rounded-full border border-[#B84A32]/30 bg-[#FDF2EF] px-3 py-1 text-[12px]">
                            <span className="font-bold text-[#B84A32]">
                              취소할까요?
                            </span>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelRegId(null)}
                              className="rounded-full border border-[#121F18]/[0.12] bg-white px-2.5 py-0.5 font-semibold text-[#53635A] hover:text-[#121F18]"
                            >
                              닫기
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleStatusChange(reg.id, "cancelled")
                              }
                              className="rounded-full bg-[#B84A32] px-2.5 py-0.5 font-bold text-white disabled:opacity-50"
                            >
                              취소 확정
                            </button>
                          </div>
                        ) : (
                          <>
                            {reg.status === "pending_payment" && isManager && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleStatusChange(reg.id, "confirmed")
                                }
                                className="inline-flex h-9 items-center gap-1 rounded-full bg-[#1B4332] px-4 text-[12px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                                {isPaidSession ? "입금 확정" : "승인"}
                              </button>
                            )}

                            {reg.status === "waitlisted" && isManager && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleStatusChange(reg.id, "confirmed")
                                }
                                className="inline-flex h-9 items-center rounded-full bg-[#1B4332] px-3.5 text-[12px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-50"
                              >
                                확정 승격
                              </button>
                            )}

                            {reg.status === "confirmed" && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleStatusChange(reg.id, "attended")
                                  }
                                  className="inline-flex h-9 items-center gap-1 rounded-full bg-[#1B4332] px-3.5 text-[12px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-50"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  출석
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleStatusChange(reg.id, "noshow")
                                  }
                                  className="inline-flex h-9 items-center rounded-full border border-[#121F18]/[0.11] bg-white px-3 text-[12px] font-semibold text-[#53635A] transition-colors hover:border-[#B84A32]/40 hover:text-[#B84A32]"
                                >
                                  노쇼
                                </button>
                              </>
                            )}

                            {(reg.status === "attended" ||
                              reg.status === "noshow") &&
                              isManager && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleStatusChange(reg.id, "confirmed")
                                  }
                                  className="inline-flex h-9 items-center rounded-full border border-[#121F18]/[0.11] bg-white px-3.5 text-[12px] font-semibold text-[#53635A] transition-colors hover:border-[#1B4332]/40 hover:text-[#121F18]"
                                >
                                  복구
                                </button>
                              )}

                            {isManager && reg.status !== "attended" && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmCancelRegId(reg.id)}
                                className="inline-flex h-9 items-center rounded-full border border-[#121F18]/[0.10] bg-white px-3 text-[12px] font-semibold text-[#7C8C83] transition-colors hover:border-[#B84A32]/40 hover:text-[#B84A32]"
                              >
                                취소
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 2: 알림톡 · 공지
        ============================================================ */}
        {activeTab === "alimtalk" && (
          <div className="mt-5 space-y-3.5">
            {isManager && (
              <div
                data-testid="pinned-announcement-card"
                className="overflow-hidden rounded-[16px] border border-[#121F18]/[0.08] bg-white shadow-[0_8px_22px_-18px_rgba(18,31,24,0.14)]"
              >
                <button
                  type="button"
                  aria-expanded={pinnedNoticeOpen}
                  data-testid="pinned-announcement-toggle"
                  onClick={() => setPinnedNoticeOpen((v) => !v)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#FAFBF9]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] bg-[#EEF4F0] text-[#1B4332]">
                      <Megaphone className="h-3.5 w-3.5" />
                    </span>
                    <span className="shrink-0 font-display text-[13px] font-extrabold text-[#121F18]">
                      초대장 상단 고정 공지
                    </span>
                    <span className="truncate text-[12px] font-medium text-[#7C8C83]">
                      {noticeText.trim()
                        ? noticeText.trim()
                        : "미설정 · 클릭해서 작성"}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#53635A] transition-transform ${
                      pinnedNoticeOpen ? "rotate-180 text-[#1B4332]" : ""
                    }`}
                  />
                </button>

                {pinnedNoticeOpen && (
                  <form
                    onSubmit={handleSaveAnnouncement}
                    className="flex flex-col gap-2.5 border-t border-[#121F18]/[0.06] bg-[#FAFBF9] px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <input
                      id="pinned-announcement"
                      aria-label="초대장 상단 고정 공지"
                      type="text"
                      value={noticeText}
                      onChange={(e) => setNoticeDraft(e.target.value)}
                      placeholder="초대장 상단에 고정할 현장 안내를 입력해 주세요"
                      className={`${inputCls} flex-1 bg-white`}
                    />
                    <button
                      type="submit"
                      disabled={savingNotice}
                      className="h-10 shrink-0 rounded-full bg-[#EEF4F0] px-5 text-[13px] font-bold text-[#1B4332] transition-colors hover:bg-[#1B4332] hover:text-[#FAFBF9] disabled:opacity-50"
                    >
                      {savingNotice ? "저장 중" : "공지 저장"}
                    </button>
                  </form>
                )}
              </div>
            )}

            <AlimtalkCenterPanel
              key={alimtalkInitialEventType}
              session={session}
              registrations={sessionRegs}
              pinnedAnnouncement={noticeText}
              initialEventType={alimtalkInitialEventType}
              onSyncAnnouncement={
                isManager
                  ? async (text: string) => {
                      setNoticeDraft(text);
                      await updateSessionAnnouncement(session.id, text);
                    }
                  : undefined
              }
            />
          </div>
        )}

        {/* ============================================================
            TAB 3: 포토
        ============================================================ */}
        {activeTab === "photos" && (
          <div className="mt-5 space-y-3">
            {photos.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[#1B4332]/15 bg-[#F4F8F5] px-4 py-3">
                <span className="text-[12.5px] font-semibold text-[#121F18] break-keep">
                  업로드된 포토 {photos.length}장 · 세션 종료 후 포토 앨범과 한줄평 안내를 보내보세요
                </span>
                <button
                  type="button"
                  data-testid="photos-send-recap-alimtalk-btn"
                  onClick={() => {
                    setAlimtalkInitialEventType("post_session_recap");
                    setActiveTab("alimtalk");
                  }}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#1B4332] px-3.5 text-[12px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                >
                  참가자에게 포토 · 한줄평 알림톡 보내기 →
                </button>
              </div>
            )}
            <div className="rounded-[20px] border border-[#121F18]/[0.08] bg-white p-5 shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)]">
              <SessionPhotoAlbum
                sessionId={session.id}
                sessionTitle={session.title}
                canUpload={true}
                canManageAll={isManager}
                pillarId={pillarId}
                compactHeader
              />
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 4: 운영진 (REDESIGNED DEEP PINE CO-HOST CENTER)
        ============================================================ */}
        {activeTab === "cohosts" && (
          <div data-testid="manage-cohosts-panel" className="mt-5 space-y-5">
            {/* CARD 1: 공동 운영진 초대하기 (isManager only) */}
            {isManager && (
              <form
                onSubmit={handleCreateCohost}
                data-testid="cohost-invite-card"
                className="space-y-4 rounded-[22px] border border-[#121F18]/[0.08] bg-white p-5 shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)] sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#EEF4F0] text-[#1B4332]">
                      <UserPlus className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-[16px] font-extrabold tracking-[-0.02em] text-[#121F18]">
                        공동 운영진 초대하기
                      </h2>
                      <p className="mt-0.5 text-[12.5px] text-[#53635A] break-keep">
                        역할을 고르고 1회용 초대 링크를 만들어 카톡으로 전달하세요
                      </p>
                    </div>
                  </div>
                  {previousCohosts.length > 0 && (
                    <button
                      type="button"
                      data-testid="cohost-import-previous-btn"
                      disabled={importingPrevCohosts}
                      onClick={() => void handleImportPreviousCohosts()}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#1B4332]/25 bg-[#F4F8F5] px-3.5 text-[12px] font-bold text-[#1B4332] transition-colors hover:bg-[#EEF4F0] disabled:opacity-50"
                    >
                      {importingPrevCohosts ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <UserPlus className="h-3.5 w-3.5" />
                      )}
                      <span>이전 운영진 불러오기 ({previousCohosts.length}명)</span>
                    </button>
                  )}
                </div>

                {/* 2-Column Visual Role Selector Cards */}
                <div
                  role="radiogroup"
                  aria-label="운영진 역할 선택"
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                >
                  {(
                    [
                      {
                        id: "staff",
                        title: "스태프 · 현장 체크인",
                        badge: "현장 체크인",
                        desc: "참가자 명단 확인 · 바코드 스캔 및 원터치 현장 출석 체크 · 포토 업로드",
                      },
                      {
                        id: "manager",
                        title: "매니저 · 전체 운영",
                        badge: "전체 권한",
                        desc: "입금·신청 승인 · 알림톡/공지 발송 · 포토 관리 · 세션 정보 수정",
                      },
                    ] as Array<{
                      id: CohostRole;
                      title: string;
                      badge: string;
                      desc: string;
                    }>
                  ).map((roleOption) => {
                    const active = cohostRole === roleOption.id;
                    return (
                      <button
                        key={roleOption.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`cohost-role-${roleOption.id}`}
                        onClick={() => setCohostRole(roleOption.id)}
                        className={`flex flex-col justify-between rounded-[16px] p-4 text-left transition-all ${
                          active
                            ? "border-[1.5px] border-[#1B4332] bg-[#1B4332] text-[#FAFBF9] shadow-[0_14px_28px_-16px_rgba(27,67,50,0.52)]"
                            : "border border-[#121F18]/[0.09] bg-[#FAFBF9] text-[#121F18] hover:border-[#1B4332]/35 hover:bg-white"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-[14px] font-extrabold tracking-[-0.015em]">
                            {roleOption.title}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                              active
                                ? "bg-white/15 text-[#FAFBF9]"
                                : "bg-[#EEF2EF] text-[#53635A]"
                            }`}
                          >
                            {active ? "선택됨" : roleOption.badge}
                          </span>
                        </div>
                        <p
                          className={`mt-2 text-[12px] leading-[1.55] break-keep ${
                            active ? "text-[#D4E6DC]" : "text-[#53635A]"
                          }`}
                        >
                          {roleOption.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Role Label Input + Generate Button */}
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    required
                    aria-label="운영진 역할 이름"
                    data-testid="cohost-label-input"
                    value={cohostLabel}
                    onChange={(e) => setCohostLabel(e.target.value)}
                    placeholder="예: 5분 페이스메이커, 현장 체크인 스태프"
                    className={`${inputCls} flex-1`}
                  />
                  <button
                    type="submit"
                    data-testid="cohost-create-link-btn"
                    disabled={creatingCohost || !cohostLabel.trim()}
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-5 text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-50"
                  >
                    {creatingCohost && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>
                      {creatingCohost ? "생성 중..." : "+ 1회용 링크 생성"}
                    </span>
                  </button>
                </div>

                {/* Newly Generated Deep Pine Invite Ticket Box */}
                {latestInviteToken && (
                  <div
                    data-testid="cohost-latest-invite-box"
                    className="flex flex-col justify-between gap-3 rounded-[16px] border border-[#1B4332]/20 bg-[#F2F7F4] px-4 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[12px] font-extrabold text-[#1B4332] break-keep">
                        1회용 {latestInviteRole === "manager" ? "매니저" : "스태프"} 초대 링크 생성 완료
                        {latestInviteLabel ? ` · "${latestInviteLabel}"` : ""}
                      </p>
                      <code className="block truncate font-mono text-[11.5px] text-[#53635A]">
                        {typeof window !== "undefined"
                          ? window.location.origin
                          : "https://backtoraw.kr"}
                        /invite/{latestInviteToken}
                      </code>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-testid="cohost-copy-link-btn"
                        onClick={async () => {
                          const link = `${window.location.origin}/invite/${latestInviteToken}`;
                          const ok = await copyTextSafely(link);
                          showToast(
                            ok ? "초대 링크 복사 완료" : "복사에 실패했습니다.",
                            ok ? "volt" : "error"
                          );
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-[#1B4332] px-3.5 text-[11.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                      >
                        <Copy className="h-3 w-3" />
                        링크 복사
                      </button>
                      <button
                        type="button"
                        data-testid="cohost-copy-message-btn"
                        onClick={async () => {
                          const origin = window.location.origin;
                          const roleKo =
                            latestInviteRole === "manager" ? "매니저" : "스태프";
                          const labelPart = latestInviteLabel
                            ? `(${latestInviteLabel})`
                            : "";
                          const inviteMsg = `[Back to Raw 운영진 초대]\n'${session.title}' 세션의 ${roleKo}${labelPart}로 초대합니다.\n아래 1회용 링크로 합류해 주세요:\n${origin}/invite/${latestInviteToken}`;
                          const ok = await copyTextSafely(inviteMsg);
                          showToast(
                            ok ? "초대 문구 복사 완료" : "복사에 실패했습니다.",
                            ok ? "volt" : "error"
                          );
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-[#121F18]/[0.12] bg-white px-3.5 text-[11.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
                      >
                        <MessageSquareText className="h-3 w-3 text-[#53635A]" />
                        초대 문구 복사
                      </button>
                    </div>
                  </div>
                )}
              </form>
            )}

            {/* CARD 2: 함께 운영하는 팀 명단 */}
            <div
              data-testid="cohost-team-card"
              className="overflow-hidden rounded-[22px] border border-[#121F18]/[0.08] bg-white shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#121F18]/[0.07] px-5 py-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-[15.5px] font-extrabold text-[#121F18]">
                    함께 운영하는 팀
                  </h3>
                  <span className="font-grotesk text-[12px] font-bold tabular-nums text-[#53635A]">
                    총 {1 + cohosts.length}명
                  </span>
                </div>
                <span className="text-[11.5px] font-medium text-[#7C8C83]">
                  언제든 권한을 해제할 수 있어요
                </span>
              </div>

              <div className="divide-y divide-[#121F18]/[0.06]">
                {/* Pinned Top Row: Representative Host */}
                <div
                  data-testid="cohost-owner-row"
                  className="flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {host?.avatarUrl ? (
                      <img
                        src={host.avatarUrl}
                        alt={host.name}
                        className="h-9 w-9 shrink-0 rounded-full border border-[#121F18]/[0.08] object-cover"
                      />
                    ) : (
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1B4332] font-grotesk text-[12px] font-bold text-[#FAFBF9]">
                        {host?.avatarInitials ||
                          (host?.name ? host.name.slice(0, 1) : "호")}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-[14px] font-extrabold text-[#121F18]">
                          {host?.name || "대표 호스트"}
                        </span>
                        <span className="rounded-full bg-[#1B4332] px-2.5 py-0.5 text-[10.5px] font-bold text-[#FAFBF9]">
                          대표 호스트
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#53635A]">
                        세션 생성 · 전체 권한 · 세션 삭제 가능
                      </p>
                    </div>
                  </div>
                </div>

                {/* Co-Host Rows */}
                {cohosts.length === 0 ? (
                  <div className="flex items-center gap-3 bg-[#FAFBF9]/70 px-5 py-5">
                    <RawPebbleCharacter variant={pillarId} size={44} />
                    <p className="text-[13px] font-medium text-[#53635A] break-keep">
                      함께 현장을 운영할 스태프나 매니저를 초대해 보세요.
                    </p>
                  </div>
                ) : (
                  cohosts.map((c) => {
                    const isAccepted = c.status === "accepted";
                    const isConfirming = confirmRevokeCohostId === c.id;
                    const isRevoking = revokingCohostId === c.id;
                    const primaryName =
                      c.displayName || c.invitedLabel || "운영진 초대";
                    const roleText =
                      c.role === "manager"
                        ? "매니저 · 전체 운영"
                        : "스태프 · 현장 체크인";
                    const subDetail = isAccepted
                      ? c.invitedLabel && c.invitedLabel !== c.displayName
                        ? `${roleText} (${c.invitedLabel})`
                        : roleText
                      : `${roleText} · 1회용 링크 대기 중`;

                    return (
                      <div
                        key={c.id}
                        data-testid="cohost-member-row"
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-[13px]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {isAccepted ? (
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF4F0] font-grotesk text-[12px] font-bold text-[#1B4332]">
                              {primaryName.slice(0, 1)}
                            </span>
                          ) : (
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-dashed border-[#D3B686] bg-[#FBF4E7] font-grotesk text-[13px] font-bold text-[#9A6B2F]">
                              ?
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate font-extrabold text-[#121F18]">
                                {primaryName}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                  isAccepted
                                    ? "bg-[#EEF4F0] text-[#1B4332]"
                                    : "bg-[#FBF4E7] text-[#9A6B2F]"
                                }`}
                              >
                                {isAccepted ? "합류 완료" : "수락 대기"}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[12px] text-[#53635A]">
                              {subDetail}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {isConfirming ? (
                            <div className="flex items-center gap-1.5 rounded-full border border-[#B84A32]/30 bg-[#FDF2EF] px-3 py-1 text-[12px]">
                              <span className="font-bold text-[#B84A32]">
                                해제할까요?
                              </span>
                              <button
                                type="button"
                                disabled={isRevoking}
                                onClick={() => setConfirmRevokeCohostId(null)}
                                className="rounded-full border border-[#121F18]/[0.12] bg-white px-2.5 py-0.5 font-semibold text-[#53635A] hover:text-[#121F18]"
                              >
                                닫기
                              </button>
                              <button
                                type="button"
                                disabled={isRevoking}
                                onClick={() => void handleRevokeCohost(c.id)}
                                className="rounded-full bg-[#B84A32] px-2.5 py-0.5 font-bold text-white disabled:opacity-50"
                              >
                                {isRevoking ? "처리 중" : "해제"}
                              </button>
                            </div>
                          ) : (
                            <>
                              {c.status === "pending" && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const link = `${window.location.origin}/invite/${c.inviteToken}`;
                                    const ok = await copyTextSafely(link);
                                    showToast(
                                      ok ? "초대 링크 복사 완료" : "복사에 실패했습니다.",
                                      ok ? "volt" : "error"
                                    );
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[#121F18]/[0.12] bg-white px-3 text-[11.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
                                >
                                  링크 복사
                                </button>
                              )}
                              {isManager && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmRevokeCohostId(c.id)}
                                  aria-label="권한 해제"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#121F18]/[0.10] bg-[#FAFBF9] text-[#7C8C83] transition-colors hover:border-[#B84A32]/40 hover:bg-[#FDF2EF] hover:text-[#B84A32]"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 5: 결과 리포트
        ============================================================ */}
        {activeTab === "report" && (
          <div className="mt-5">
            <ManageReportPanel
              sessionId={session.id}
              sessionTitle={session.title}
              attendeeCount={sessionRegs.length}
            />
          </div>
        )}

        {/* 2-STEP DELETE SESSION MODAL */}
        {confirmDeleteOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="세션 삭제 확인"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#121F18]/55 p-4 backdrop-blur-xs"
            onClick={() => !deletingSession && setConfirmDeleteOpen(false)}
          >
            <div
              className="w-full max-w-sm space-y-4 rounded-[24px] border border-[#121F18]/[0.10] bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
                세션을 삭제할까요?
              </h2>
              <p className="text-[13px] text-[#53635A] break-keep">
                삭제된 세션은 복구할 수 없습니다.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={deletingSession}
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="h-9 rounded-full border border-[#121F18]/[0.12] bg-white px-4 text-[12.5px] font-semibold text-[#53635A] hover:text-[#121F18]"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={deletingSession}
                  onClick={() => void handleConfirmDeleteSession()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#B84A32] px-4 text-[12.5px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {deletingSession && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  삭제 확정
                </button>
              </div>
            </div>
          </div>
        )}

        {posterModalOpen && (
          <StoryPosterModal
            session={session}
            host={host}
            onClose={() => setPosterModalOpen(false)}
          />
        )}

        {scannerOpen && (
          <BarcodeScannerModal
            sessionTitle={session.title}
            onDetectCode={handleDetectBarcodeCode}
            onClose={() => setScannerOpen(false)}
          />
        )}
      </div>
    </div>
  );
}

export default function ManageSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[72vh] items-center justify-center bg-[#FAFBF9] px-4 py-20 text-center text-sm text-[#53635A]">
          불러오는 중...
        </div>
      }
    >
      <ManageRoomContent />
    </Suspense>
  );
}
