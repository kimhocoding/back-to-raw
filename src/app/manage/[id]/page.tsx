"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  QrCode,
  Search,
  Share2,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { CohostRole, RegistrationStatus } from "@/lib/types";
import {
  buildKakaoGroupShareText,
  formatPriceLabel,
  formatSessionDate,
  getEffectiveSessionStart,
  getStatusLabel,
} from "@/lib/format";
import { AlimtalkCenterPanel } from "@/components/AlimtalkComposerModal";
import { StoryPosterModal } from "@/components/StoryPosterModal";
import { SessionPhotoAlbum } from "@/components/SessionPhotoAlbum";

type ManageTab = "attendees" | "alimtalk" | "photos" | "cohosts";
type StatusFilter =
  | "all"
  | "pending_payment"
  | "confirmed"
  | "waitlisted"
  | "attended"
  | "noshow";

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
    registrations,
    getSessionById,
    getHostById,
    getSessionCounts,
    getCohostsBySessionId,
    getPhotosBySessionId,
    isSessionOwner,
    canManageSession,
    canStaffSession,
    updateRegistrationStatus,
    updateSessionAnnouncement,
    cloneSession,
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
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [checkinInput, setCheckinInput] = useState("");
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [posterModalOpen, setPosterModalOpen] = useState(false);
  const [busyRegId, setBusyRegId] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState("");
  const [savingNotice, setSavingNotice] = useState(false);

  // Co-host invite state
  const [cohostLabel, setCohostLabel] = useState("");
  const [cohostRole, setCohostRole] = useState<CohostRole>("staff");
  const [creatingCohost, setCreatingCohost] = useState(false);
  const [latestInviteToken, setLatestInviteToken] = useState<string | null>(null);

  const sessionRegs = useMemo(
    () =>
      registrations
        .filter((r) => r.sessionId === sessionId && r.status !== "cancelled")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [registrations, sessionId]
  );

  // Regular member frequency map across host's sessions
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

  if (!hydrated || (loadingLive && !session)) {
    return (
      <div className="mx-auto max-w-[1120px] px-4 py-20 text-center text-sm text-[#8E9298]">
        호스트 운영 룸을 불러오는 중...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8">
          <h1 className="font-display text-[19px] font-extrabold text-[#0E0F10]">
            세션을 찾을 수 없습니다
          </h1>
          <Link
            href="/my?tab=host"
            className="mt-5 inline-flex h-10 items-center rounded-[6px] bg-[#0E0F10] px-4 text-[13px] font-bold text-white"
          >
            내 호스트 공간으로
          </Link>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 space-y-4">
          <h1 className="font-display text-[19px] font-extrabold text-[#0E0F10]">
            호스트 로그인이 필요합니다
          </h1>
          <button
            type="button"
            onClick={() => openAuthModal("호스트 운영 룸에 접속하려면 로그인해 주세요.")}
            className="inline-flex h-11 items-center justify-center rounded-[6px] bg-[#FEE500] px-5 text-[13.5px] font-bold text-[#191919]"
          >
            카카오 1초 로그인
          </button>
        </div>
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 space-y-3">
          <h1 className="font-display text-[19px] font-extrabold text-[#0E0F10]">
            호스트 또는 공동 운영진 전용 화면입니다
          </h1>
          <Link
            href={`/s/${encodeURIComponent(session.slug)}`}
            className="inline-flex h-10 items-center rounded-[6px] bg-[#0E0F10] px-4 text-[13px] font-bold text-white"
          >
            세션 초대장으로 이동
          </Link>
        </div>
      </div>
    );
  }

  const counts = getSessionCounts(session.id);
  const photos = getPhotosBySessionId(session.id);
  const cohosts = getCohostsBySessionId(session.id);
  const inviteUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/s/${encodeURIComponent(session.slug)}?ref=host`
      : `https://backtoraw.kr/s/${encodeURIComponent(session.slug)}?ref=host`;

  const handleCopyInviteLink = () => {
    navigator.clipboard?.writeText(inviteUrl);
    showToast("초대 링크(?ref=host)를 복사했습니다!", "volt");
  };

  const handleShareKakao = async () => {
    const shareText = buildKakaoGroupShareText(session, host, inviteUrl);
    if (navigator.share) {
      try {
        await navigator.share({
          title: session.title,
          text: shareText,
          url: inviteUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    navigator.clipboard?.writeText(inviteUrl);
    showToast("카카오톡에 바로 붙여넣을 초대 링크를 복사했습니다!", "dark");
  };

  const handleCopyGroupText = () => {
    const summary = buildKakaoGroupShareText(session, host, inviteUrl);
    navigator.clipboard?.writeText(summary);
    showToast("카톡 단톡방 복붙용 요약 텍스트를 복사했습니다!", "volt");
  };

  const handleStatusChange = async (regId: string, next: RegistrationStatus) => {
    setBusyRegId(regId);
    try {
      await updateRegistrationStatus(regId, next);
    } finally {
      setBusyRegId(null);
    }
  };

  const handleQuickCodeCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = checkinInput.trim().toUpperCase();
    if (!cleaned) return;
    const matched = sessionRegs.find(
      (r) =>
        r.checkinCode.toUpperCase() === cleaned ||
        r.checkinCode.toUpperCase().endsWith(cleaned)
    );
    if (!matched) {
      showToast(`코드 '${cleaned}'와 일치하는 참가자가 없습니다.`, "error");
      return;
    }
    setCheckinInput("");
    await handleStatusChange(matched.id, "attended");
  };

  const handleDownloadCsv = () => {
    const header = [
      "이름",
      "상태",
      "입금자명",
      "연락처",
      "체크인코드",
      "사전질문답변",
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
        .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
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
    showToast("참가자 명단 CSV를 저장했습니다.", "dark");
  };

  const handleClone = async () => {
    setMoreMenuOpen(false);
    const cloned = await cloneSession(session.id);
    if (cloned) {
      router.push(`/manage/${cloned.id}?created=1`);
    }
  };

  const handleDelete = async () => {
    setMoreMenuOpen(false);
    if (!window.confirm("이 세션을 영구 삭제할까요? 되돌릴 수 없습니다.")) return;
    const res = await deleteSession(session.id);
    if (res.ok) {
      router.push("/my?tab=host");
    }
  };

  const handleCreateCohost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cohostLabel.trim()) return;
    setCreatingCohost(true);
    try {
      const res = await createCohostInvite(session.id, cohostRole, cohostLabel.trim());
      if (res.ok && res.inviteToken) {
        setLatestInviteToken(res.inviteToken);
        setCohostLabel("");
      }
    } finally {
      setCreatingCohost(false);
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
    <div className="mx-auto max-w-[1120px] px-4 py-6 pb-20 sm:px-6 sm:py-10">
      {/* HEADER (STRICTLY MAX 3 ACTION BUTTONS) */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#0E0F10] pb-5 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <Link
            href="/my?tab=host"
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5A5D62] hover:text-[#0E0F10]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            내 호스트 공간
          </Link>
          <h1 className="mt-1.5 font-display text-[22px] font-extrabold leading-snug tracking-[-0.03em] text-[#0E0F10] break-keep sm:text-[28px]">
            {session.title}
          </h1>
          <p className="mt-1 font-mono text-[12px] tabular-nums text-[#5A5D62]">
            {formatSessionDate(getEffectiveSessionStart(session))} · {session.locationName}
            {session.region ? ` (${session.region})` : ""} ·{" "}
            {formatPriceLabel(session.pricingType, session.priceKrw)}
          </p>
        </div>

        {/* Max 3 Header Buttons: 초대장 보기 / 수정 / 더보기 */}
        <div className="relative flex items-center gap-2 shrink-0">
          <Link
            href={`/s/${encodeURIComponent(session.slug)}`}
            target="_blank"
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12.5px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
          >
            초대장 보기
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          {isManager && (
            <Link
              href={`/new?edit=${encodeURIComponent(session.id)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12.5px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
            >
              <Pencil className="h-3.5 w-3.5" />
              수정
            </Link>
          )}

          <button
            type="button"
            aria-label="더보기 메뉴"
            onClick={() => setMoreMenuOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white text-[#0E0F10] hover:border-[#0E0F10]"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {moreMenuOpen && (
            <div className="absolute right-0 top-11 z-30 w-44 overflow-hidden rounded-[6px] border border-[#0E0F10] bg-white py-1 text-[12.5px]">
              <button
                type="button"
                onClick={() => void handleClone()}
                className="flex w-full items-center gap-2 px-3.5 py-2 text-left font-semibold text-[#0E0F10] hover:bg-[#F5F4F0]"
              >
                <Copy className="h-3.5 w-3.5" />
                다음 주로 1클릭 복제
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setActiveTab("cohosts");
                }}
                className="flex w-full items-center gap-2 px-3.5 py-2 text-left font-semibold text-[#0E0F10] hover:bg-[#F5F4F0]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                공동 호스트 초대
              </button>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  className="flex w-full items-center gap-2 border-t border-[#E6E5E0] px-3.5 py-2 text-left font-semibold text-[#E8451E] hover:bg-[#F5F4F0]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  세션 삭제
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* TOP 1-SECOND VIRAL SHARE KIT BAR */}
      <section
        data-testid="viral-share-kit-bar"
        className={`mt-5 rounded-[8px] border p-4 ${
          justCreated
            ? "border-[#0E0F10] bg-[#F5F4F0]"
            : "border-[#E6E5E0] bg-[#F5F4F0]/70"
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-[6px] w-[6px] bg-[#E8451E]" aria-hidden="true" />
            <p className="text-[13px] font-extrabold text-[#0E0F10]">
              {justCreated
                ? "세션이 발행되었습니다! 1초 공유 키트로 지금 바로 모집을 시작하세요"
                : "1초 바이럴 공유 키트"}
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#5A5D62] truncate max-w-xs">
            /s/{session.slug}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            data-testid="share-kit-link"
            onClick={handleCopyInviteLink}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3 text-[12.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
          >
            <Copy className="h-3.5 w-3.5" />
            초대 링크 복사
          </button>

          <button
            type="button"
            data-testid="share-kit-kakao"
            onClick={() => void handleShareKakao()}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-[6px] bg-[#FEE500] px-3 text-[12.5px] font-bold text-[#191919] transition-colors hover:bg-[#F5DC00]"
          >
            <Share2 className="h-3.5 w-3.5" />
            카카오톡 공유
          </button>

          <button
            type="button"
            data-testid="share-kit-poster"
            onClick={() => setPosterModalOpen(true)}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-[6px] border border-[#0E0F10] bg-white px-3 text-[12.5px] font-bold text-[#0E0F10] transition-colors hover:bg-[#0E0F10] hover:text-white"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            인스타 9:16 포스터
          </button>

          <button
            type="button"
            data-testid="share-kit-group-text"
            onClick={handleCopyGroupText}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            단톡방 요약 복사
          </button>
        </div>
      </section>

      {/* SLIM 1-LINE STATUS STRIP (NO BLOATED KPI CARDS) */}
      <div
        data-testid="manage-status-strip"
        className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-[#E6E5E0] py-3 font-grotesk text-[13px] tabular-nums"
      >
        <span>
          확정{" "}
          <strong className="font-bold text-[#0E0F10]">
            {counts.confirmed}/{session.capacity}
          </strong>
        </span>
        <span>
          입금·승인 대기{" "}
          <strong
            className={`font-bold ${
              counts.pending > 0 ? "text-[#E8451E]" : "text-[#0E0F10]"
            }`}
          >
            {counts.pending}
          </strong>
        </span>
        <span>
          대기열 <strong className="font-bold text-[#0E0F10]">{counts.waitlisted}</strong>
        </span>
        <span>
          출석 <strong className="font-bold text-[#0E0F10]">{counts.attended}</strong>
        </span>
        <span>
          포토 <strong className="font-bold text-[#0E0F10]">{photos.length}</strong>
        </span>
      </div>

      {/* SECTION TABS */}
      <div className="mt-5 flex items-center gap-1 overflow-x-auto border-b border-[#E6E5E0]">
        {(
          [
            { id: "attendees", label: `참가자 운영 (${sessionRegs.length})`, icon: Users },
            { id: "alimtalk", label: "알림톡 Blast 센터", icon: MessageSquare },
            { id: "photos", label: `포토 앨범 (${photos.length})`, icon: Camera },
            { id: "cohosts", label: `공동 호스트 (${cohosts.length})`, icon: UserPlus },
          ] as Array<{ id: ManageTab; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`manage-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 border-b-2 px-3.5 text-[13px] font-bold transition-colors ${
                active
                  ? "border-[#0E0F10] text-[#0E0F10]"
                  : "border-transparent text-[#5A5D62] hover:text-[#0E0F10]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ONE-TOUCH PARTICIPANT OPERATIONS (IMMEDIATELY VISIBLE ON LOAD) */}
      {activeTab === "attendees" && (
        <div className="mt-5 space-y-4">
          {/* Controls: Status Filters + Search + Quick QR Code Check-in + CSV */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: `전체 (${sessionRegs.length})` },
                  {
                    id: "pending_payment",
                    label: `입금·승인 대기 (${counts.pending})`,
                  },
                  { id: "confirmed", label: `확정 (${counts.confirmed})` },
                  { id: "waitlisted", label: `대기자 (${counts.waitlisted})` },
                  { id: "attended", label: `출석 (${counts.attended})` },
                ] as Array<{ id: StatusFilter; label: string }>
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setStatusFilter(chip.id)}
                  className={`min-h-[34px] rounded-[6px] border px-3 text-[12px] font-semibold tabular-nums transition-colors ${
                    statusFilter === chip.id
                      ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                      : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-48 sm:flex-none">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E9298]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="이름·입금자·코드"
                  className="h-9 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] pl-8 pr-3 text-[12.5px] text-[#0E0F10] focus:border-[#0E0F10] focus:bg-white focus:outline-none"
                />
              </div>

              <form onSubmit={handleQuickCodeCheckin} className="flex items-center gap-1">
                <div className="relative w-32">
                  <QrCode className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E9298]" />
                  <input
                    type="text"
                    value={checkinInput}
                    onChange={(e) => setCheckinInput(e.target.value)}
                    placeholder="RAW-XXXX"
                    className="h-9 w-full rounded-[6px] border border-[#DCDAD3] bg-white pl-8 pr-2 font-mono text-[12px] uppercase text-[#0E0F10] focus:border-[#0E0F10] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 rounded-[6px] bg-[#0E0F10] px-3 text-[12px] font-bold text-white hover:bg-[#E8451E]"
                >
                  출석
                </button>
              </form>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex h-9 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>

          {/* Participant Rows */}
          {filteredRegs.length === 0 ? (
            <div className="rounded-[6px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/60 py-12 text-center">
              <p className="text-[14px] font-bold text-[#0E0F10]">
                {sessionRegs.length === 0
                  ? "아직 신청한 참가자가 없습니다"
                  : "선택한 조건의 참가자가 없습니다"}
              </p>
              <p className="mt-1 text-[12.5px] text-[#5A5D62]">
                상단 1초 공유 키트로 초대 링크나 9:16 인스타 포스터를 공유해 보세요.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E5E0] overflow-hidden rounded-[6px] border border-[#E6E5E0] bg-white">
              {filteredRegs.map((reg) => {
                const st = getStatusLabel(reg.status, session);
                const visits = regularCountMap.get(reg.userId) ?? 1;
                const isBusy = busyRegId === reg.id;
                const isPaidSession =
                  (session.pricingType === "paid" || session.pricingType === "deposit") &&
                  session.priceKrw > 0;

                return (
                  <div
                    key={reg.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] bg-[#0E0F10] font-grotesk text-[10px] font-bold text-white">
                          {reg.applicantInitials}
                        </span>
                        <span className="text-[14px] font-bold text-[#0E0F10]">
                          {reg.applicantName}
                        </span>
                        <span
                          className={`rounded-[4px] px-2 py-0.5 text-[11px] font-bold ${
                            reg.status === "pending_payment"
                              ? "bg-[#E8451E]/12 text-[#B93212]"
                              : reg.status === "attended"
                                ? "bg-[#0E0F10] text-white"
                                : "bg-[#F5F4F0] text-[#0E0F10]"
                          }`}
                        >
                          {st.label}
                        </span>
                        {visits >= 2 && (
                          <span className="rounded-[4px] border border-[#DCDAD3] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#5A5D62]">
                            단골 {visits}회
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-[#5A5D62] tabular-nums">
                        {reg.depositorName && (
                          <span className="font-bold text-[#0E0F10]">
                            입금자: {reg.depositorName}
                          </span>
                        )}
                        <span>{reg.emergencyContact || "연락처 미입력"}</span>
                        <span className="font-mono text-[11px] text-[#8E9298]">
                          {reg.checkinCode}
                        </span>
                      </div>

                      {reg.customAnswer && (
                        <p className="text-[12px] text-[#5A5D62] break-keep">
                          답변: {reg.customAnswer}
                        </p>
                      )}
                    </div>

                    {/* 1-Tap Host Operations */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {reg.status === "pending_payment" && isManager && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(reg.id, "confirmed")}
                          className="inline-flex h-9 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-3.5 text-[12px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          {isPaidSession ? "입금 확인 · 확정" : "승인 · 확정"}
                        </button>
                      )}

                      {reg.status === "waitlisted" && isManager && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(reg.id, "confirmed")}
                          className="inline-flex h-9 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-3 text-[12px] font-bold text-white hover:bg-[#E8451E] disabled:opacity-50"
                        >
                          확정 승격
                        </button>
                      )}

                      {reg.status === "confirmed" && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusChange(reg.id, "attended")}
                            className="inline-flex h-9 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-3 text-[12px] font-bold text-white hover:bg-[#E8451E] disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" />
                            출석
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusChange(reg.id, "noshow")}
                            className="inline-flex h-9 items-center rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 text-[12px] font-semibold text-[#5A5D62] hover:border-[#E8451E] hover:text-[#E8451E]"
                          >
                            노쇼
                          </button>
                        </>
                      )}

                      {(reg.status === "attended" || reg.status === "noshow") &&
                        isManager && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusChange(reg.id, "confirmed")}
                            className="inline-flex h-9 items-center rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 text-[12px] font-semibold text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                          >
                            확정으로 복구
                          </button>
                        )}

                      {isManager && reg.status !== "attended" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            if (window.confirm(`${reg.applicantName}님 신청을 취소할까요?`)) {
                              void handleStatusChange(reg.id, "cancelled");
                            }
                          }}
                          className="inline-flex h-9 items-center rounded-[6px] border border-[#E6E5E0] px-2.5 text-[12px] text-[#8E9298] hover:border-[#E8451E] hover:text-[#E8451E]"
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
        </div>
      )}

      {/* TAB 2: KAKAO ALIMTALK (SOLAPI) BLAST CENTER */}
      {activeTab === "alimtalk" && (
        <div className="mt-6 space-y-8">
          <AlimtalkCenterPanel session={session} registrations={sessionRegs} />

          {/* Live Invite Page Pinned Announcement */}
          {isManager && (
            <form
              onSubmit={handleSaveAnnouncement}
              className="space-y-2.5 border-t border-[#E6E5E0] pt-6"
            >
              <label
                htmlFor="pinned-announcement"
                className="block font-display text-[15px] font-extrabold text-[#0E0F10]"
              >
                초대장 상단 고정 공지
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="pinned-announcement"
                  type="text"
                  value={noticeText}
                  onChange={(e) => setNoticeText(e.target.value)}
                  placeholder={
                    session.hostAnnouncement ||
                    "초대장 페이지에 상시 노출할 공지 (예: 우천 시에도 정상 진행합니다)"
                  }
                  className="h-10 flex-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 text-[13px] text-[#0E0F10] focus:border-[#0E0F10] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savingNotice}
                  className="h-10 shrink-0 rounded-[6px] bg-[#0E0F10] px-4 text-[12.5px] font-bold text-white hover:bg-[#E8451E] disabled:opacity-50"
                >
                  {savingNotice ? "저장 중..." : "고정 공지 저장"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 3: SHARED PHOTO ALBUM MANAGEMENT */}
      {activeTab === "photos" && (
        <div className="mt-6">
          <SessionPhotoAlbum
            sessionId={session.id}
            sessionTitle={session.title}
            canUpload={true}
            canManageAll={isManager}
            compactHeader
          />
        </div>
      )}

      {/* TAB 4: CO-HOSTS (1-TIME INVITE LINK) */}
      {activeTab === "cohosts" && (
        <div className="mt-6 space-y-6">
          {isManager && (
            <form
              onSubmit={handleCreateCohost}
              className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 space-y-3"
            >
              <p className="font-display text-[15px] font-extrabold text-[#0E0F10]">
                공동 호스트 · 페이서 1회용 초대 링크 생성
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                <input
                  type="text"
                  required
                  value={cohostLabel}
                  onChange={(e) => setCohostLabel(e.target.value)}
                  placeholder="역할·호칭 (예: 5:30 페이서, 보조 강사)"
                  className="h-10 sm:col-span-2 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[13px] text-[#0E0F10]"
                />
                <select
                  value={cohostRole}
                  onChange={(e) => setCohostRole(e.target.value as CohostRole)}
                  className="h-10 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[13px] font-semibold text-[#0E0F10]"
                >
                  <option value="staff">스태프 · 출석 체크</option>
                  <option value="manager">매니저 · 전체 운영</option>
                </select>
                <button
                  type="submit"
                  disabled={creatingCohost}
                  className="h-10 rounded-[6px] bg-[#0E0F10] text-[13px] font-bold text-white hover:bg-[#E8451E] disabled:opacity-50"
                >
                  {creatingCohost ? "생성 중..." : "초대 링크 생성"}
                </button>
              </div>

              {latestInviteToken && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#0E0F10] bg-white px-3.5 py-2.5 text-[12px]">
                  <code className="truncate font-mono text-[#0E0F10]">
                    {typeof window !== "undefined" ? window.location.origin : "https://backtoraw.kr"}
                    /invite/{latestInviteToken}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      const link = `${window.location.origin}/invite/${latestInviteToken}`;
                      navigator.clipboard?.writeText(link);
                      showToast("공동 호스트 초대 링크를 복사했습니다!", "volt");
                    }}
                    className="inline-flex items-center gap-1 rounded-[4px] bg-[#0E0F10] px-2.5 py-1 text-[11.5px] font-bold text-white"
                  >
                    <Copy className="h-3 w-3" />
                    복사
                  </button>
                </div>
              )}
            </form>
          )}

          <div className="divide-y divide-[#E6E5E0] rounded-[6px] border border-[#E6E5E0] bg-white">
            {cohosts.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-[#8E9298]">
                등록된 공동 호스트가 없습니다. 페이서나 보조 강사를 초대해 함께 운영해 보세요.
              </p>
            ) : (
              cohosts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]"
                >
                  <div>
                    <p className="font-bold text-[#0E0F10]">
                      {c.displayName || c.invitedLabel || "초대 대기"}
                    </p>
                    <p className="text-[11.5px] text-[#5A5D62]">
                      {c.role === "manager" ? "매니저" : "스태프"} ·{" "}
                      {c.status === "accepted" ? "수락 완료" : "수락 대기"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {c.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => {
                          const link = `${window.location.origin}/invite/${c.inviteToken}`;
                          navigator.clipboard?.writeText(link);
                          showToast("초대 링크를 복사했습니다.", "dark");
                        }}
                        className="rounded-[6px] border border-[#DCDAD3] px-2.5 py-1 text-[11.5px] font-semibold text-[#0E0F10]"
                      >
                        링크 복사
                      </button>
                    )}
                    {isManager && (
                      <button
                        type="button"
                        onClick={() => void revokeCohost(c.id)}
                        className="rounded-[6px] border border-[#E6E5E0] px-2.5 py-1 text-[11.5px] text-[#8E9298] hover:border-[#E8451E] hover:text-[#E8451E]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 9:16 INSTAGRAM STORY POSTER GENERATOR MODAL */}
      {posterModalOpen && (
        <StoryPosterModal
          session={session}
          host={host}
          onClose={() => setPosterModalOpen(false)}
        />
      )}
    </div>
  );
}

export default function ManageSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1120px] px-4 py-20 text-center text-sm text-[#8E9298]">
          운영 룸을 불러오는 중...
        </div>
      }
    >
      <ManageRoomContent />
    </Suspense>
  );
}
