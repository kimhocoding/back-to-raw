"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ShieldCheck,
  UserCheck,
  UserX,
  ClipboardList,
  Megaphone,
  Copy,
  ExternalLink,
  ArrowUpCircle,
  Repeat,
  Zap,
  UserPlus,
  Plus,
  Trash2,
  Lock,
  Globe,
  MessageSquare,
  Users,
  Calendar,
  Download,
  Upload,
  Send,
  Receipt,
  Bell,
  Loader2,
  Pencil,
  ChevronDown,
  MoreHorizontal,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { formatSessionDate, getStatusLabel } from "@/lib/format";
import {
  CohostRole,
  OccurrenceCheckinStatus,
  PILLAR_CONFIG,
  RegistrationStatus,
  SCHEDULE_TYPE_CONFIG,
} from "@/lib/types";
import { FlashEventModal } from "@/components/FlashEventModal";
import { AlimtalkCenterPanel } from "@/components/AlimtalkComposerModal";

type ConsoleTab = "roster" | "alimtalk" | "matrix" | "flash" | "cohosts";
type StatusFilter = "all" | "pending_payment" | "confirmed" | "waitlisted" | "attended";
type NoticeAudience = "all" | "confirmed" | "waitlisted";

interface ImportedGuestRow {
  id: string;
  name: string;
  option: string;
  contact: string;
  note: string;
}

function CoachNoteInlineEditor({
  registrationId,
  initialNote,
  initialVideoUrl,
  defaultOpen,
  onSave,
}: {
  registrationId: string;
  initialNote: string;
  initialVideoUrl: string;
  defaultOpen: boolean;
  onSave: (registrationId: string, note: string, videoUrl: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(defaultOpen || Boolean(initialNote || initialVideoUrl));
  const [note, setNote] = useState(initialNote);
  const [videoUrl, setVideoUrl] = useState(initialVideoUrl);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(registrationId, note, videoUrl);
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <div className="pl-10 pt-1">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1 rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2.5 py-1 text-[11px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
        >
          + 1:1 코칭 노트 작성
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="coach-note-editor"
      className="ml-10 mt-2.5 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3.5 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.05em] text-[#0E0F10]">
          <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
          1:1 코칭 노트 (수강생 내 일정에 즉시 반영)
        </p>
        {!defaultOpen && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-[11px] font-medium text-[#8E9298] hover:text-[#0E0F10]"
          >
            접기
          </button>
        )}
      </div>
      <textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="착지·페이스·자세 피드백 및 홈루틴을 남겨주세요..."
        className="w-full rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-2 text-[12px] text-[#0E0F10] placeholder:text-[#8E9298] focus:border-[#0E0F10] focus:outline-none"
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="url"
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
          placeholder="주법 · 동작 분석 영상 URL (선택 · 유튜브/구글드라이브 등)"
          className="flex-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[12px] text-[#0E0F10] placeholder:text-[#8E9298] focus:border-[#0E0F10] focus:outline-none"
        />
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="shrink-0 rounded-[6px] bg-[#0E0F10] px-3.5 py-1.5 text-[12px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-50"
        >
          {saving ? "저장 중..." : "코칭 노트 저장"}
        </button>
      </div>
    </div>
  );
}

export default function HostSessionConsolePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const sessionId = params.id;

  const {
    isLiveMode,
    isAuthenticated,
    openAuthModal,
    registrations,
    getSessionById,
    getOccurrencesBySessionId,
    getCheckinsBySessionId,
    getCohostsBySessionId,
    getFlashEventsByParentId,
    isSessionOwner,
    canManageSession,
    canStaffSession,
    getWaitlistPosition,
    getSessionCounts,
    updateRegistrationStatus,
    updateSessionAnnouncement,
    deleteSession,
    saveCoachNote,
    sendSessionReminder,
    addOccurrence,
    toggleOccurrenceCheckin,
    createCohostInvite,
    revokeCohost,
    showToast,
  } = useApp();

  const session = getSessionById(sessionId);

  // ALL React Hooks MUST execute unconditionally before any early return (fixes React Error #310)
  const [activeTab, setActiveTab] = useState<ConsoleTab>("roster");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [groupByOption, setGroupByOption] = useState(false);
  const [announcementDraft, setAnnouncementDraft] = useState<string | null>(null);
  const [noticeAudience, setNoticeAudience] = useState<NoticeAudience>("all");
  const [showNoticePreview, setShowNoticePreview] = useState(false);

  // Imported CSV guests (migrated from Google Forms / Excel without breaking auth.users FK)
  const [importedGuests, setImportedGuests] = useState<ImportedGuestRow[]>([]);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  // Add occurrence form state
  const [newOccTitle, setNewOccTitle] = useState("");
  const [newOccDate, setNewOccDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    d.setHours(19, 30, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}`;
  });
  const [newOccLoc, setNewOccLoc] = useState("");

  // Co-host invite form state
  const [inviteRole, setInviteRole] = useState<CohostRole>("manager");
  const [inviteLabel, setInviteLabel] = useState("");
  const [lastInviteUrl, setLastInviteUrl] = useState("");

  // Flash modal, D-Day reminder, dropdowns & session delete state
  const [flashModalOpen, setFlashModalOpen] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingSession, setDeletingSession] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [announcementOpen, setAnnouncementOpen] = useState(false);

  const sessionRegs = useMemo(
    () =>
      registrations
        .filter((r) => r.sessionId === sessionId && r.status !== "cancelled")
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [registrations, sessionId]
  );

  // Count how many sessions each user has participated in (for NEW vs N회차 단골 badge)
  const userVisitCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of registrations) {
      if (r.status === "cancelled") continue;
      map.set(r.userId, (map.get(r.userId) ?? 0) + 1);
    }
    return map;
  }, [registrations]);

  const filtered = useMemo(
    () =>
      sessionRegs.filter((r) => {
        if (filter === "all") return true;
        if (filter === "confirmed") {
          return r.status === "confirmed" || r.status === "attended";
        }
        return r.status === filter;
      }),
    [sessionRegs, filter]
  );

  const groupedByOption = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const r of filtered) {
      const key = r.selectedOption || "일반 참여";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(r);
    }
    return Array.from(map.entries());
  }, [filtered]);

  if (!session) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-lg font-bold text-[#0E0F10]">
          세션을 찾을 수 없습니다.
        </h1>
        <Link
          href="/studio"
          className="mt-4 inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E8451E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> 스튜디오로 돌아가기
        </Link>
      </div>
    );
  }

  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 pb-24 sm:px-6 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 sm:p-10">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
            호스트 · 운영진 전용 콘솔
          </p>
          <h1 className="mt-3 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep">
            로그인이 필요한 페이지입니다
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#5A5D62] break-keep">
            세션 명단과 출석부, 정산 내역은 호스트 또는 초대된 공동 운영진만 확인할 수 있습니다.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => openAuthModal("호스트 운영 콘솔에 접근하려면 로그인해 주세요.")}
              className="inline-flex items-center justify-center rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              5초 로그인하기
            </button>
            <Link
              href={`/s/${session.slug}`}
              className="inline-flex items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
            >
              세션 상세 보기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const effectiveAnnouncement = announcementDraft ?? session.hostAnnouncement ?? "";
  const owner = isSessionOwner(session.id);
  const manager = canManageSession(session.id);
  const staff = canStaffSession(session.id);

  if (!staff) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 pb-24 sm:px-6 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 sm:p-10">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#E8451E]">
            <Lock className="h-3 w-3" /> 접근 권한 제한
          </p>
          <h1 className="mt-3 font-display text-[20px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep">
            이 세션의 호스트 또는 공동 운영진만 접근할 수 있습니다.
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[#5A5D62] break-keep">
            공동 운영진으로 초대받으셨다면 호스트에게 받은 초대 링크를 먼저 수락해 주세요.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> 내 스튜디오로
            </Link>
            <Link
              href={`/s/${session.slug}`}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
            >
              세션 상세 페이지 <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }
  const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
  const schedule = SCHEDULE_TYPE_CONFIG[session.scheduleType ?? "short"];
  const isRegular = session.scheduleType === "regular";

  const counts = getSessionCounts(session.id);
  const occurrences = getOccurrencesBySessionId(session.id);
  const checkins = getCheckinsBySessionId(session.id);
  const cohosts = getCohostsBySessionId(session.id);
  const flashEvents = getFlashEventsByParentId(session.id);

  const confirmedRegs = sessionRegs.filter(
    (r) => r.status === "confirmed" || r.status === "attended"
  );
  const hostLinkCount = sessionRegs.filter((r) => r.refType === "host_link").length;
  const discoverCount = sessionRegs.filter((r) => r.refType !== "host_link").length;
  const expectedHostPayout =
    session.pricingType === "paid" ? confirmedRegs.length * session.priceKrw : 0;

  const audienceCount =
    noticeAudience === "all"
      ? sessionRegs.length
      : noticeAudience === "confirmed"
        ? confirmedRegs.length
        : counts.waitlisted;

  const copyKakaoNotice = () => {
    const url = `${window.location.origin}/s/${session.slug}?ref=host`;
    const lines = [
      `🔥 [Back to Raw · ${pillar.label}] ${session.title}`,
      `📅 일시: ${session.recurrenceLabel || formatSessionDate(session.startsAt)}`,
      `📍 장소: ${session.locationName} (${session.region})`,
      `👥 정원: ${counts.confirmed}/${session.capacity}명`,
      ...(effectiveAnnouncement ? [`📢 공지: ${effectiveAnnouncement}`] : []),
      "",
      session.pricingType === "paid"
        ? `👉 공유 링크 신청 (공유 우대 7%): ${url}`
        : `👉 5초 만에 참여 신청: ${url}`,
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    showToast("카톡 단톡방 공지 양식이 복사되었습니다!", "volt");
  };

  const copyGroupedRoster = () => {
    const groupMap = new Map<string, typeof confirmedRegs>();
    for (const r of confirmedRegs) {
      const k = r.selectedOption || "일반";
      if (!groupMap.has(k)) groupMap.set(k, []);
      groupMap.get(k)!.push(r);
    }
    const lines = [
      `📋 [${session.title}] 확정 조 편성표 (총 ${confirmedRegs.length + importedGuests.length}명)`,
      `일시: ${formatSessionDate(session.startsAt)}`,
      "──────────────────",
    ];
    for (const [grp, members] of groupMap.entries()) {
      lines.push(`\n▶ ${grp} (${members.length}명)`);
      members.forEach((m, i) => {
        lines.push(`  ${i + 1}. ${m.applicantName} [${m.checkinCode}]`);
      });
    }
    if (importedGuests.length > 0) {
      lines.push(`\n▶ 이관 명단 (${importedGuests.length}명)`);
      importedGuests.forEach((g, i) => {
        lines.push(`  ${i + 1}. ${g.name} (${g.option || "일반"})`);
      });
    }
    navigator.clipboard?.writeText(lines.join("\n"));
    showToast("페이스/그룹별 조 편성표가 카톡 공유용으로 복사되었습니다!", "dark");
  };

  const handleExportCsv = () => {
    const headers = [
      "이름",
      "상태",
      "그룹/옵션",
      "유입경로",
      "비상연락처",
      "체크인코드",
      "출석률",
      "응답",
    ];
    const rows = sessionRegs.map((r) => [
      r.applicantName,
      getStatusLabel(r.status, session, getWaitlistPosition(r.id)).label,
      r.selectedOption,
      r.refType === "host_link"
        ? `공유링크(${r.feeRatePct || 7}%)`
        : `플랫폼탐색(${r.feeRatePct || 10}%)`,
      r.emergencyContact,
      r.checkinCode,
      `${r.applicantAttendanceRate}%`,
      r.customAnswer ?? "",
    ]);
    importedGuests.forEach((g) => {
      rows.push([g.name, "CSV 이관", g.option, "기존이관", g.contact, "-", "-", g.note]);
    });
    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((cols) =>
          cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")
        )
        .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${session.slug}-roster.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("참가자 명단이 CSV 파일로 다운로드되었습니다.", "volt");
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) return;
      const startIdx = lines[0].includes("이름") || lines[0].toLowerCase().includes("name") ? 1 : 0;
      const parsed: ImportedGuestRow[] = [];
      for (let i = startIdx; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
        if (!cols[0]) continue;
        parsed.push({
          id: `csv-${Date.now()}-${i}`,
          name: cols[0],
          option: cols[1] || "일반 참여",
          contact: cols[2] || "",
          note: cols[3] || "",
        });
      }
      if (parsed.length === 0) {
        showToast("가져올 유효한 명단 행을 찾지 못했습니다. (형식: 이름,옵션,연락처)", "error");
        return;
      }
      setImportedGuests((prev) => [...parsed, ...prev]);
      showToast(`기존 명단 ${parsed.length}명을 무마찰 이관했습니다!`, "volt");
    } finally {
      e.target.value = "";
    }
  };

  const handleCopyReinvite = () => {
    const url = `${window.location.origin}/s/${session.slug}?ref=host`;
    const names = confirmedRegs.map((r) => `${r.applicantName}님`).slice(0, 5).join(", ");
    const feePitch =
      session.pricingType === "paid"
        ? "다음 회차도 공유 링크(공유 우대 7%)로 바로 합류하세요."
        : "다음 회차도 아래 링크로 5초 만에 합류하세요.";
    const msg = `[Back to Raw] 지난 세션 함께해 주셔서 감사했습니다! 🙌\n${feePitch}\n${session.title}\n👉 ${url}${
      names ? `\n(대상: ${names}${confirmedRegs.length > 5 ? ` 외 ${confirmedRegs.length - 5}명` : ""})` : ""
    }`;
    navigator.clipboard?.writeText(msg);
    showToast("기존 참여자 1클릭 재초대 메시지가 복사되었습니다!", "volt");
  };

  const handleCancelParticipant = (
    regId: string,
    applicantName: string,
    regStatus: RegistrationStatus
  ) => {
    if (
      (session.pricingType === "paid" || session.pricingType === "deposit") &&
      (regStatus === "confirmed" || regStatus === "attended")
    ) {
      const ok = window.confirm(
        `${applicantName}님의 참여를 취소하고 ${
          session.pricingType === "deposit" ? "보증금" : "참가비"
        } 환불 처리로 전환할까요?\n(대기자가 있으면 1순위가 결제·승인 대기로 자동 승격됩니다.)`
      );
      if (!ok) return;
    }
    void updateRegistrationStatus(regId, "cancelled");
  };

  const handleSaveAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    void updateSessionAnnouncement(session.id, effectiveAnnouncement);
  };

  const handleAddOccurrence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOccTitle.trim()) return;
    const ok = await addOccurrence(
      session.id,
      newOccTitle.trim(),
      new Date(newOccDate).toISOString(),
      newOccLoc.trim() || session.locationName
    );
    if (ok) {
      setNewOccTitle("");
      setNewOccLoc("");
    }
  };

  const cycleCheckin = (occurrenceId: string, registrationId: string) => {
    const current = checkins.find(
      (c) => c.occurrenceId === occurrenceId && c.registrationId === registrationId
    );
    const next: OccurrenceCheckinStatus | "clear" = !current
      ? "present"
      : current.status === "present"
        ? "absent"
        : current.status === "absent"
          ? "noshow"
          : "clear";
    void toggleOccurrenceCheckin(occurrenceId, registrationId, next);
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createCohostInvite(session.id, inviteRole, inviteLabel);
    if (res.ok && res.inviteToken) {
      const url = `${window.location.origin}/invite/${res.inviteToken}`;
      setLastInviteUrl(url);
      setInviteLabel("");
      navigator.clipboard?.writeText(url);
    }
  };

  const handleSendReminder = async () => {
    setSendingReminder(true);
    try {
      await sendSessionReminder(session.id);
    } finally {
      setSendingReminder(false);
    }
  };

  const handleConfirmDeleteSession = async () => {
    setDeletingSession(true);
    try {
      const res = await deleteSession(session.id);
      if (res.ok) {
        setDeleteModalOpen(false);
        router.push("/studio");
      }
    } finally {
      setDeletingSession(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-7 pb-24 sm:px-6 md:pb-12 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 border-b border-[#0E0F10] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <Link
            href="/studio"
            aria-label="호스트 스튜디오로 돌아가기"
            className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2 py-0.5 text-[10.5px] font-semibold text-[#0E0F10]">
                <span className="h-[4px] w-[4px] bg-[#E8451E]" aria-hidden="true" />
                {pillar.label}
              </span>
              <span className="rounded-[4px] border border-[#E6E5E0] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#5A5D62]">
                {schedule.badge}
              </span>
              {!owner && staff && (
                <span className="rounded-[4px] bg-[#0E0F10] px-2 py-0.5 text-[10.5px] font-semibold text-white">
                  공동 운영진 ({manager ? "매니저" : "스태프"})
                </span>
              )}
            </div>
            <h1 className="mt-1.5 break-keep font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10]">
              {session.title}
            </h1>
          </div>
        </div>

        {/* Header 2-Control Dropdown Bar (공유·알림 ▾ + ⋯ 더보기) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* 1. Share & Notify Dropdown */}
          <div className="relative">
            <button
              type="button"
              data-testid="console-share-menu-btn"
              aria-expanded={shareMenuOpen}
              onClick={() => {
                setShareMenuOpen((v) => !v);
                setMoreMenuOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
            >
              <Bell className="h-3.5 w-3.5" />
              공유 · 알림
              <ChevronDown className="h-3.5 w-3.5 opacity-80" />
            </button>

            {shareMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShareMenuOpen(false)}
                />
                <div className="absolute right-0 z-40 mt-1.5 w-52 overflow-hidden rounded-[6px] border border-[#DCDAD3] bg-white py-1 shadow-[0_12px_28px_-12px_rgba(14,15,16,0.22)]">
                  <button
                    type="button"
                    data-testid="open-alimtalk-center-btn"
                    onClick={() => {
                      setShareMenuOpen(false);
                      setActiveTab("alimtalk");
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[12px] font-bold text-[#0E0F10] transition-colors hover:bg-[#FEE500]/35"
                  >
                    <Send className="h-3.5 w-3.5 text-[#E8451E]" /> 카카오톡 알림톡 보내기
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShareMenuOpen(false);
                      copyKakaoNotice();
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[12px] font-semibold text-[#0E0F10] transition-colors hover:bg-[#F5F4F0]"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#5A5D62]" /> 카톡 공지 복사
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShareMenuOpen(false);
                      copyGroupedRoster();
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[12px] font-semibold text-[#0E0F10] transition-colors hover:bg-[#F5F4F0]"
                  >
                    <ClipboardList className="h-3.5 w-3.5 text-[#5A5D62]" /> 조 편성표 복사
                  </button>
                  <button
                    type="button"
                    data-testid="send-dday-reminder-btn"
                    disabled={sendingReminder}
                    onClick={() => {
                      setShareMenuOpen(false);
                      void handleSendReminder();
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[12px] font-semibold text-[#0E0F10] transition-colors hover:bg-[#F5F4F0] disabled:opacity-50"
                  >
                    {sendingReminder ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5A5D62]" />
                    ) : (
                      <Bell className="h-3.5 w-3.5 text-[#E8451E]" />
                    )}
                    D-Day 리마인더 발송
                  </button>
                  <div className="my-1 border-t border-[#E6E5E0]" />
                  <Link
                    href={`/s/${session.slug}`}
                    onClick={() => setShareMenuOpen(false)}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[12px] font-semibold text-[#5A5D62] transition-colors hover:bg-[#F5F4F0] hover:text-[#0E0F10]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> 세션 페이지 보기
                  </Link>
                </div>
              </>
            )}
          </div>

          {/* 2. More Overflow Dropdown (Edit / Delete) */}
          {(manager || owner) && (
            <div className="relative">
              <button
                type="button"
                data-testid="console-more-menu-btn"
                aria-label="세션 관리 더보기"
                aria-expanded={moreMenuOpen}
                onClick={() => {
                  setMoreMenuOpen((v) => !v);
                  setShareMenuOpen(false);
                }}
                className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>

              {moreMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setMoreMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-40 mt-1.5 w-40 overflow-hidden rounded-[6px] border border-[#DCDAD3] bg-white py-1 shadow-[0_12px_28px_-12px_rgba(14,15,16,0.22)]">
                    {manager && (
                      <Link
                        href={`/studio/new?edit=${session.id}`}
                        data-testid="console-edit-session-btn"
                        onClick={() => setMoreMenuOpen(false)}
                        className="flex w-full items-center gap-2 px-3.5 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:bg-[#F5F4F0]"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#5A5D62]" /> 세션 수정
                      </Link>
                    )}
                    {owner && (
                      <button
                        type="button"
                        data-testid="console-delete-session-btn"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          setDeleteModalOpen(true);
                        }}
                        className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-[12px] font-semibold text-[#5A5D62] transition-colors hover:bg-[#E8451E]/[0.08] hover:text-[#E8451E]"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> 세션 삭제
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Slim 1-Line Horizontal KPI Metric Strip */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-[#E6E5E0] pb-5 sm:grid-cols-4">
        <div>
          <p className="text-[11px] font-medium text-[#8E9298]">확정</p>
          <p className="mt-0.5 font-display text-[22px] font-extrabold tabular-nums text-[#0E0F10]">
            {counts.confirmed}
            <span className="text-[14px] font-medium text-[#8E9298]">/{session.capacity}</span>
          </p>
          <p className="mt-0.5 text-[11px] tabular-nums text-[#8E9298]">
            공유 {hostLinkCount} · 탐색 <span className="text-[#E8451E]">+{discoverCount}</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#8E9298]">
            {session.approvalRequired && (session.pricingType === "free" || session.pricingType === "sponsor")
              ? "승인 대기 · 대기자"
              : "확인 대기 · 대기자"}
          </p>
          <p
            className={`mt-0.5 font-display text-[22px] font-extrabold tabular-nums ${
              counts.pending > 0 ? "text-[#E8451E]" : "text-[#0E0F10]"
            }`}
          >
            {counts.pending}
            <span className="text-[13px] font-medium text-[#8E9298]">
              {" "}· 대기 {counts.waitlisted}
            </span>
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#8E9298]">현장 출석</p>
          <p className="mt-0.5 font-display text-[22px] font-extrabold tabular-nums text-[#0E0F10]">
            {counts.attended}명
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#8E9298]">
            {session.pricingType === "paid" ? "예상 정산 (100%)" : "정산"}
          </p>
          <p className="mt-0.5 font-display text-[20px] font-extrabold tabular-nums text-[#0E0F10]">
            {session.pricingType === "paid"
              ? `${expectedHostPayout.toLocaleString("ko-KR")}원`
              : session.pricingType === "deposit"
                ? "보증금 환급형"
                : "무료 운영"}
          </p>
          {session.pricingType === "paid" && (
            <p className="mt-0.5 text-[10.5px] text-[#8E9298]">
              수수료 게스트 부담
            </p>
          )}
        </div>
      </div>

      {/* Class Ticket Tiers Breakdown Strip */}
      {session.pillar === "class" &&
        session.ticketTiers &&
        session.ticketTiers.length > 0 && (
          <div
            data-testid="console-tier-breakdown"
            className="rounded-[8px] border border-[#E6E5E0] bg-white p-4 space-y-2.5"
          >
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#5A5D62]">
              수강권 · 티켓 티어별 신청 현황
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {session.ticketTiers.map((tier) => {
                const tierCount = sessionRegs.filter(
                  (r) =>
                    r.selectedOption === tier.name &&
                    (r.status === "confirmed" ||
                      r.status === "attended" ||
                      r.status === "pending_payment")
                ).length;
                return (
                  <div
                    key={tier.id}
                    className="flex items-center justify-between gap-2 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-3.5 py-2.5 text-[12px] tabular-nums"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#0E0F10]">{tier.name}</p>
                      <p className="text-[11px] text-[#5A5D62]">
                        {tier.priceKrw.toLocaleString("ko-KR")}원
                      </p>
                    </div>
                    <span className="shrink-0 font-display text-[14px] font-extrabold text-[#0E0F10]">
                      {tierCount}
                      {tier.capacity > 0 ? (
                        <span className="text-[12px] font-medium text-[#8E9298]">
                          /{tier.capacity}명
                        </span>
                      ) : (
                        "명"
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      {/* Console Primary Text Tabs + 2px #0E0F10 Underline */}
      <div className="flex items-center gap-6 overflow-x-auto border-b border-[#E6E5E0] no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab("roster")}
          className={`relative shrink-0 inline-flex items-center gap-1.5 pb-3 text-[13.5px] transition-colors ${
            activeTab === "roster"
              ? "font-bold text-[#0E0F10]"
              : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>참여자 관리</span>
          <span className="font-grotesk text-[11.5px] tabular-nums text-[#8E9298]">
            {sessionRegs.length + importedGuests.length}
          </span>
          {activeTab === "roster" && (
            <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#0E0F10]" />
          )}
        </button>

        <button
          type="button"
          data-testid="console-tab-alimtalk"
          onClick={() => setActiveTab("alimtalk")}
          className={`relative shrink-0 inline-flex items-center gap-1.5 pb-3 text-[13.5px] transition-colors ${
            activeTab === "alimtalk"
              ? "font-bold text-[#0E0F10]"
              : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
          }`}
        >
          <Bell className="h-4 w-4" />
          <span>알림톡 발송</span>
          {activeTab === "alimtalk" && (
            <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#0E0F10]" />
          )}
        </button>

        {isRegular && (
          <button
            type="button"
            onClick={() => setActiveTab("matrix")}
            className={`relative shrink-0 inline-flex items-center gap-1.5 pb-3 text-[13.5px] transition-colors ${
              activeTab === "matrix"
                ? "font-bold text-[#0E0F10]"
                : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
            }`}
          >
            <Repeat className="h-4 w-4" />
            <span>회차별 출석부</span>
            <span className="font-grotesk text-[11.5px] tabular-nums text-[#8E9298]">
              {occurrences.length}회
            </span>
            {activeTab === "matrix" && (
              <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#0E0F10]" />
            )}
          </button>
        )}

        {isRegular && (
          <button
            type="button"
            onClick={() => setActiveTab("flash")}
            className={`relative shrink-0 inline-flex items-center gap-1.5 pb-3 text-[13.5px] transition-colors ${
              activeTab === "flash"
                ? "font-bold text-[#0E0F10]"
                : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
            }`}
          >
            <Zap className="h-4 w-4" />
            <span>번개 모임</span>
            <span className="font-grotesk text-[11.5px] tabular-nums text-[#8E9298]">
              {flashEvents.length}
            </span>
            {activeTab === "flash" && (
              <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#0E0F10]" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab("cohosts")}
          className={`relative shrink-0 inline-flex items-center gap-1.5 pb-3 text-[13.5px] transition-colors ${
            activeTab === "cohosts"
              ? "font-bold text-[#0E0F10]"
              : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
          }`}
        >
          <UserPlus className="h-4 w-4" />
          <span>공동 운영진</span>
          <span className="font-grotesk text-[11.5px] tabular-nums text-[#8E9298]">
            {cohosts.length}
          </span>
          {activeTab === "cohosts" && (
            <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#0E0F10]" />
          )}
        </button>
      </div>

      {/* ============================================================ */}
      {/* TAB 1.5: HOST ALIMTALK CENTER (카카오톡 알림톡 발송 센터)      */}
      {/* ============================================================ */}
      {activeTab === "alimtalk" && (
        <AlimtalkCenterPanel session={session} registrations={sessionRegs} />
      )}

      {/* ============================================================ */}
      {/* TAB 1: ROSTER, CSV MIGRATION, TARGETED NOTICE, RE-INVITE     */}
      {/* ============================================================ */}
      {activeTab === "roster" && (
        <div className="space-y-5">
          {/* Collapsible 1-Line Announcement Bar (Default Collapsed -> Roster Immediately Above-the-Fold) */}
          {manager && (
            <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0]/70">
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div className="flex items-center gap-2 min-w-0 text-[12.5px]">
                  <Megaphone className="h-3.5 w-3.5 shrink-0 text-[#E8451E]" />
                  <span className="shrink-0 font-bold text-[#0E0F10]">현장 공지:</span>
                  <span className="truncate text-[#5A5D62]">
                    {session.hostAnnouncement || "등록된 현장 공지가 없습니다."}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAnnouncementOpen((v) => !v)}
                  className="shrink-0 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                >
                  {announcementOpen
                    ? "닫기"
                    : session.hostAnnouncement
                      ? "공지 수정"
                      : "공지 작성"}
                </button>
              </div>

              {announcementOpen && (
                <form
                  onSubmit={(e) => {
                    void handleSaveAnnouncement(e);
                  }}
                  className="border-t border-[#E6E5E0] bg-white p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-[#5A5D62]">
                      일괄 공지 · 알림톡/푸시 대상 선택
                    </span>
                    <div className="inline-flex items-center gap-1 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-0.5 text-[11.5px] font-semibold">
                      {(
                        [
                          { id: "all", label: "전체" },
                          { id: "confirmed", label: "확정자만" },
                          { id: "waitlisted", label: "대기자만" },
                        ] as Array<{ id: NoticeAudience; label: string }>
                      ).map((aud) => (
                        <button
                          key={aud.id}
                          type="button"
                          onClick={() => setNoticeAudience(aud.id)}
                          className={`rounded-[4px] px-2.5 py-1 transition-colors ${
                            noticeAudience === aud.id
                              ? "bg-[#0E0F10] text-white"
                              : "text-[#5A5D62] hover:text-[#0E0F10]"
                          }`}
                        >
                          {aud.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={effectiveAnnouncement}
                      onChange={(e) => setAnnouncementDraft(e.target.value)}
                      placeholder="참가자들에게 띄울 현장 공지(우천 여부, 집결 팁 등)를 입력하세요..."
                      className="flex-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNoticePreview((v) => !v)}
                      className="shrink-0 rounded-[6px] border border-[#DCDAD3] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                    >
                      미리보기
                    </button>
                    <button
                      type="submit"
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12px] font-semibold tabular-nums text-white transition-colors hover:bg-[#E8451E]"
                    >
                      <Send className="h-3.5 w-3.5" /> 공지 반영 ({audienceCount}명)
                    </button>
                  </div>

                  {showNoticePreview && (
                    <div className="rounded-r-[6px] border border-[#E6E5E0] border-l-2 border-l-[#E8451E] bg-[#F5F4F0] p-3.5 text-[12px] text-[#0E0F10] space-y-1">
                      <p className="text-[11px] font-bold tabular-nums text-[#5A5D62]">
                        알림톡 · 웹 푸시 발송 미리보기 (대상:{" "}
                        {noticeAudience === "all"
                          ? "전체 신청자"
                          : noticeAudience === "confirmed"
                            ? "확정자"
                            : "대기자"}{" "}
                        {audienceCount}명)
                      </p>
                      <p className="font-bold">[Back to Raw] {session.title}</p>
                      <p className="text-[#5A5D62]">
                        {effectiveAnnouncement || "공지 내용을 입력하면 여기에 발송 문구가 표시됩니다."}
                      </p>
                    </div>
                  )}
                </form>
              )}
            </div>
          )}

          {/* Filter Text Tabs + CSV Import/Export + Re-invite + Group Toggle */}
          <div className="flex flex-col gap-3 border-b border-[#E6E5E0] pb-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: "all", label: "전체", count: sessionRegs.length },
                  { id: "pending_payment", label: "대기·확인", count: counts.pending },
                  { id: "confirmed", label: "확정", count: counts.confirmed },
                  { id: "waitlisted", label: "대기자", count: counts.waitlisted },
                  { id: "attended", label: "현장 출석", count: counts.attended },
                ] as Array<{ id: StatusFilter; label: string; count: number }>
              ).map((t) => {
                const active = filter === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilter(t.id)}
                    className={`relative shrink-0 pb-2 text-[12.5px] transition-colors ${
                      active
                        ? "font-bold text-[#0E0F10]"
                        : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
                    }`}
                  >
                    <span>{t.label}</span>
                    <span className="ml-1 font-grotesk text-[11px] tabular-nums text-[#8E9298]">
                      {t.count}
                    </span>
                    {active && (
                      <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#0E0F10]" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleImportCsv}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => setGroupByOption((v) => !v)}
                className={`rounded-[6px] border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  groupByOption
                    ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                    : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                }`}
              >
                {groupByOption ? "✓ 조별 보기" : "조별 보기"}
              </button>

              <div className="relative">
                <button
                  type="button"
                  aria-expanded={toolsMenuOpen}
                  onClick={() => setToolsMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                >
                  도구 <ChevronDown className="h-3.5 w-3.5 text-[#5A5D62]" />
                </button>

                {toolsMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setToolsMenuOpen(false)}
                    />
                    <div className="absolute right-0 z-40 mt-1.5 w-44 overflow-hidden rounded-[6px] border border-[#DCDAD3] bg-white py-1 shadow-[0_12px_28px_-12px_rgba(14,15,16,0.22)]">
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          csvInputRef.current?.click();
                        }}
                        className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-[12px] font-semibold text-[#0E0F10] transition-colors hover:bg-[#F5F4F0]"
                      >
                        <Upload className="h-3.5 w-3.5 text-[#5A5D62]" /> CSV 가져오기
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          handleExportCsv();
                        }}
                        className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-[12px] font-semibold text-[#0E0F10] transition-colors hover:bg-[#F5F4F0]"
                      >
                        <Download className="h-3.5 w-3.5 text-[#5A5D62]" /> CSV 내보내기
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          handleCopyReinvite();
                        }}
                        className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-[12px] font-semibold text-[#0E0F10] transition-colors hover:bg-[#F5F4F0]"
                      >
                        <UserPlus className="h-3.5 w-3.5 text-[#5A5D62]" /> 1클릭 재초대 복사
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Imported CSV Guests List */}
          {importedGuests.length > 0 && (
            <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-bold tabular-nums text-[#0E0F10]">
                  구글폼·엑셀 CSV 이관 명단 ({importedGuests.length}명)
                </p>
                <button
                  type="button"
                  onClick={() => setImportedGuests([])}
                  className="text-[11.5px] font-semibold text-[#5A5D62] hover:text-[#E8451E]"
                >
                  목록 비우기
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {importedGuests.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between rounded-[6px] border border-[#E6E5E0] bg-white px-3 py-2 text-[12px]"
                  >
                    <div>
                      <span className="font-bold text-[#0E0F10]">{g.name}</span>
                      <span className="ml-2 text-[#5A5D62]">{g.option}</span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#8E9298]">
                      {g.contact}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/50 p-10 text-center text-sm text-[#5A5D62]">
              해당 상태의 참가자가 아직 없습니다.
            </div>
          ) : groupByOption ? (
            <div className="space-y-4">
              {groupedByOption.map(([groupName, items]) => (
                <div
                  key={groupName}
                  className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white"
                >
                  <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#F5F4F0] px-4 py-2.5">
                    <span className="text-[13px] font-bold text-[#0E0F10]">
                      {groupName}
                    </span>
                    <span className="rounded-[4px] border border-[#DCDAD3] bg-white px-2 py-0.5 font-grotesk text-[11px] font-bold tabular-nums text-[#0E0F10]">
                      {items.length}명
                    </span>
                  </div>
                  <div className="divide-y divide-[#E6E5E0]">
                    {items.map((reg) => {
                      const st = getStatusLabel(
                        reg.status,
                        session,
                        getWaitlistPosition(reg.id)
                      );
                      return (
                        <div
                          key={reg.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#0E0F10] font-display text-[10px] font-bold text-white">
                              {reg.applicantInitials}
                            </span>
                            <span className="text-[14px] font-bold text-[#0E0F10]">
                              {reg.applicantName}
                            </span>
                            <span className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2 py-0.5 text-[11px] font-semibold text-[#5A5D62]">
                              {st.label}
                            </span>
                            <span className="font-mono text-[11px] tabular-nums text-[#8E9298]">
                              {reg.checkinCode}
                            </span>
                          </div>
                          {staff && (
                            <div className="flex items-center gap-1.5">
                              {reg.status === "confirmed" && (
                                <button
                                  type="button"
                                  onClick={() => updateRegistrationStatus(reg.id, "attended")}
                                  className="rounded-[6px] bg-[#0E0F10] px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                                >
                                  출석 ✓
                                </button>
                              )}
                              {reg.status === "pending_payment" && manager && (
                                <button
                                  type="button"
                                  onClick={() => updateRegistrationStatus(reg.id, "confirmed")}
                                  className="rounded-[6px] bg-[#0E0F10] px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                                >
                                  확정
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((reg) => {
                const st = getStatusLabel(reg.status, session, getWaitlistPosition(reg.id));
                const setStatus = (next: RegistrationStatus) =>
                  void updateRegistrationStatus(reg.id, next);
                const visitCount = userVisitCounts.get(reg.userId) ?? 1;
                const isHostLink = reg.refType === "host_link";

                return (
                  <div
                    key={reg.id}
                    className="rounded-[8px] border border-[#E6E5E0] bg-white p-4 sm:p-5 transition-colors hover:border-[#0E0F10] space-y-3"
                  >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-[#0E0F10] font-display text-[11px] font-bold text-white">
                          {reg.applicantInitials}
                        </span>
                        <span className="text-[15px] font-bold text-[#0E0F10]">
                          {reg.applicantName}
                        </span>
                        <span
                          className={`rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${
                            st.tone === "volt" || st.tone === "dark"
                              ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                              : st.tone === "amber" || st.tone === "red"
                                ? "border-[#E8451E]/30 bg-[#E8451E]/[0.08] text-[#E8451E]"
                                : "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62]"
                          }`}
                        >
                          {st.label}
                        </span>
                        <span
                          className={`rounded-[4px] border px-2 py-0.5 text-[10.5px] font-semibold ${
                            isHostLink
                              ? "border-[#0E0F10]/20 bg-[#F5F4F0] text-[#0E0F10]"
                              : "border-[#E6E5E0] bg-white text-[#5A5D62]"
                          }`}
                        >
                          {isHostLink
                            ? `내 공유 링크 ${reg.feeRatePct || 7}%`
                            : `플랫폼 탐색 ${reg.feeRatePct || 10}%`}
                        </span>
                        <span className="rounded-[4px] border border-[#E6E5E0] bg-[#F5F4F0] px-2 py-0.5 text-[10.5px] font-semibold tabular-nums text-[#0E0F10]">
                          {visitCount <= 1 ? "첫 참여 NEW" : `${visitCount}회차 단골`}
                        </span>
                        <span className="rounded-[4px] bg-[#F5F4F0] px-2 py-0.5 font-grotesk text-[11px] font-medium tabular-nums text-[#5A5D62]">
                          출석 {reg.applicantAttendanceRate}% · 노쇼 {reg.applicantNoshowCount}
                        </span>
                        {reg.refundStatus === "refunded" && (
                          <span className="rounded-[4px] border border-[#0E0F10] bg-[#F5F4F0] px-2 py-0.5 text-[10.5px] font-bold text-[#0E0F10]">
                            {session.pricingType === "deposit"
                              ? "보증금 환급 완료"
                              : "환불 완료"}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-10 text-[12px] tabular-nums text-[#5A5D62]">
                        <span>
                          옵션:{" "}
                          <strong className="font-semibold text-[#0E0F10]">
                            {reg.selectedOption}
                          </strong>
                        </span>
                        {reg.customAnswer && (
                          <span>
                            응답:{" "}
                            <strong className="font-semibold text-[#0E0F10]">
                              {reg.customAnswer}
                            </strong>
                          </span>
                        )}
                        <span className="font-mono">비상: {reg.emergencyContact}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0E0F10]">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#5A5D62]" /> 면책 ✓
                        </span>
                        <span className="font-mono font-semibold text-[#0E0F10]">
                          {reg.checkinCode}
                        </span>
                        {reg.receiptUrl && (
                          <a
                            href={reg.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#0E0F10] underline underline-offset-2 hover:text-[#E8451E]"
                          >
                            <Receipt className="h-3 w-3" /> 영수증
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pl-10 lg:pl-0 shrink-0">
                      {reg.status === "pending_payment" && manager && (
                        <button
                          type="button"
                          onClick={() => setStatus("confirmed")}
                          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                        >
                          <Check className="h-3.5 w-3.5" /> 승인·입금 확정
                        </button>
                      )}
                      {reg.status === "waitlisted" && manager && (
                        <button
                          type="button"
                          onClick={() => setStatus("confirmed")}
                          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                        >
                          <ArrowUpCircle className="h-3.5 w-3.5" /> 대기자 승격
                        </button>
                      )}
                      {(reg.status === "confirmed" || reg.status === "noshow") && staff && (
                        <button
                          type="button"
                          onClick={() => setStatus("attended")}
                          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                        >
                          <UserCheck className="h-3.5 w-3.5" /> 현장 출석
                        </button>
                      )}
                      {reg.status === "confirmed" && staff && (
                        <button
                          type="button"
                          onClick={() => setStatus("noshow")}
                          className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-2 text-[12px] font-semibold text-[#5A5D62] transition-colors hover:border-[#E8451E] hover:text-[#E8451E]"
                        >
                          <UserX className="h-3.5 w-3.5" /> 노쇼
                        </button>
                      )}
                      {manager && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCancelParticipant(reg.id, reg.applicantName, reg.status)
                          }
                          className="rounded-[6px] px-2.5 py-2 text-[12px] font-medium text-[#8E9298] transition-colors hover:bg-[#E8451E]/[0.08] hover:text-[#E8451E]"
                        >
                          {session.pricingType === "paid" || session.pricingType === "deposit"
                            ? "취소·환불"
                            : "제외"}
                        </button>
                      )}
                    </div>
                  </div>
                  {staff && (
                    <CoachNoteInlineEditor
                      key={`${reg.id}-${reg.coachNoteUpdatedAt ?? ""}`}
                      registrationId={reg.id}
                      initialNote={reg.coachNote ?? ""}
                      initialVideoUrl={reg.coachVideoUrl ?? ""}
                      defaultOpen={session.pillar === "class"}
                      onSave={async (id, note, video) => {
                        await saveCoachNote(id, note, video);
                      }}
                    />
                  )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: REGULAR COURSE WEEKLY ATTENDANCE MATRIX               */}
      {/* ============================================================ */}
      {activeTab === "matrix" && isRegular && (
        <div className="space-y-5">
          <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-5 space-y-4">
            <div>
              <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
                회차별 출석 체크 매트릭스
              </h2>
              <p className="mt-1 text-[12px] text-[#5A5D62]">
                각 셀을 클릭해 전환: <strong className="text-[#0E0F10]">✓ 출석</strong> →{" "}
                <strong className="text-[#5A5D62]">결석 (사전결석 · 노쇼 패널티 없음)</strong> →{" "}
                <strong className="text-[#E8451E]">✕ 노쇼</strong> → 미체크
              </p>
            </div>

            {occurrences.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#5A5D62]">
                등록된 회차가 없습니다. 아래에서 1주차 일정을 추가해 주세요.
              </p>
            ) : confirmedRegs.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#5A5D62]">
                아직 확정된 참가자가 없습니다. 참여자가 확정되면 회차별 출석부가 자동으로 열립니다.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-[#0E0F10] bg-[#F5F4F0]">
                      <th className="py-2.5 pl-3 pr-4 font-bold text-[#0E0F10]">
                        참가자
                      </th>
                      {occurrences.map((occ) => (
                        <th
                          key={occ.id}
                          className="px-2.5 py-2.5 text-center font-grotesk font-bold tabular-nums text-[#0E0F10]"
                        >
                          <div>W{occ.weekNumber}</div>
                          <div className="text-[10px] font-medium text-[#8E9298]">
                            {new Date(occ.startsAt).getMonth() + 1}/
                            {new Date(occ.startsAt).getDate()}
                          </div>
                        </th>
                      ))}
                      <th className="py-2.5 pl-3 pr-3 text-right font-bold text-[#0E0F10]">
                        출석률
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E5E0]">
                    {confirmedRegs.map((reg) => {
                      const eligible = occurrences.filter((o) => o.startsAt >= reg.createdAt);
                      const presentCnt = checkins.filter(
                        (c) => c.registrationId === reg.id && c.status === "present"
                      ).length;
                      const denom = Math.max(1, eligible.length);
                      const pct = Math.min(100, Math.round((presentCnt / denom) * 100));

                      return (
                        <tr key={reg.id} className="hover:bg-[#F5F4F0]/60">
                          <td className="py-3 pl-3 pr-4 font-bold text-[#0E0F10]">
                            <div>{reg.applicantName}</div>
                            <div className="text-[10.5px] font-normal text-[#8E9298]">
                              {reg.selectedOption}
                            </div>
                          </td>
                          {occurrences.map((occ) => {
                            const isPreJoin = occ.startsAt < reg.createdAt;
                            const ck = checkins.find(
                              (c) =>
                                c.occurrenceId === occ.id && c.registrationId === reg.id
                            );
                            return (
                              <td key={occ.id} className="px-2 py-2 text-center">
                                {isPreJoin && !ck ? (
                                  <span
                                    title="가입 이전 회차 (출석률 모수 제외)"
                                    className="inline-flex h-8 w-12 items-center justify-center rounded-[4px] bg-[#F5F4F0] text-[10px] text-[#8E9298]"
                                  >
                                    -
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={!staff}
                                    onClick={() => cycleCheckin(occ.id, reg.id)}
                                    className={`inline-flex h-8 w-14 items-center justify-center rounded-[4px] text-[11px] font-bold transition-colors ${
                                      ck?.status === "present"
                                        ? "bg-[#0E0F10] text-white"
                                        : ck?.status === "absent"
                                          ? "bg-[#EEEDE8] text-[#5A5D62]"
                                          : ck?.status === "noshow"
                                            ? "bg-[#E8451E] text-white"
                                            : "border border-dashed border-[#DCDAD3] bg-white text-[#8E9298] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                                    }`}
                                  >
                                    {ck?.status === "present"
                                      ? "출석 ✓"
                                      : ck?.status === "absent"
                                        ? "결석"
                                        : ck?.status === "noshow"
                                          ? "노쇼 ✕"
                                          : "체크"}
                                  </button>
                                )}
                              </td>
                            );
                          })}
                          <td className="py-3 pl-3 pr-3 text-right font-grotesk font-bold tabular-nums text-[#0E0F10]">
                            {presentCnt}/{eligible.length} ({pct}%)
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {manager && (
            <form
              onSubmit={handleAddOccurrence}
              className="rounded-[8px] border border-[#E6E5E0] bg-white p-5 space-y-3"
            >
              <h3 className="inline-flex items-center gap-1.5 text-[14px] font-bold tabular-nums text-[#0E0F10]">
                <Calendar className="h-4 w-4 text-[#5A5D62]" />
                + 다음 회차(W{occurrences.length + 1}) 일정 추가
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={newOccTitle}
                  onChange={(e) => setNewOccTitle(e.target.value)}
                  placeholder={`예: ${occurrences.length + 1}주차 · 10K 템포런 & 피드백`}
                  className="rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
                />
                <input
                  type="datetime-local"
                  required
                  value={newOccDate}
                  onChange={(e) => setNewOccDate(e.target.value)}
                  className="rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] tabular-nums text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newOccLoc}
                    onChange={(e) => setNewOccLoc(e.target.value)}
                    placeholder="장소 메모 (선택)"
                    className="flex-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                  >
                    추가
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: FLASH SUB-EVENTS (번개 모임 관리)                     */}
      {/* ============================================================ */}
      {activeTab === "flash" && isRegular && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-[8px] border border-[#E6E5E0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
                정기 코스 내 번개 모임 관리
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#5A5D62]">
                멤버 전용 회복 조깅·커피런 번개 또는 외부 게스트 체험용 오픈 번개를 10초 만에 열어보세요.
              </p>
            </div>
            {manager && (
              <button
                type="button"
                onClick={() => setFlashModalOpen(true)}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-[6px] bg-[#0E0F10] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#E8451E] sm:self-auto"
              >
                <Zap className="h-4 w-4" /> 새 번개 모임 열기
              </button>
            )}
          </div>

          {flashEvents.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/50 p-10 text-center text-sm text-[#5A5D62]">
              아직 개설된 번개 모임이 없습니다.
            </div>
          ) : (
            <div className="space-y-2.5">
              {flashEvents.map((fe) => {
                const fc = getSessionCounts(fe.id);
                return (
                  <div
                    key={fe.id}
                    className="flex flex-col gap-3 rounded-[8px] border border-[#E6E5E0] bg-white p-4 transition-colors hover:border-[#0E0F10] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${
                            fe.visibility === "members_only"
                              ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                              : "border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10]"
                          }`}
                        >
                          {fe.visibility === "members_only" ? (
                            <>
                              <Lock className="h-3 w-3" /> 멤버 전용 번개
                            </>
                          ) : (
                            <>
                              <Globe className="h-3 w-3" /> 외부 오픈 번개
                            </>
                          )}
                        </span>
                        <span className="font-grotesk text-[12px] tabular-nums text-[#5A5D62]">
                          {formatSessionDate(fe.startsAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 font-display text-[15.5px] font-bold text-[#0E0F10]">
                        {fe.title}
                      </p>
                      <p className="text-[12px] tabular-nums text-[#5A5D62]">
                        {fe.locationName} · 확정 {fc.confirmed}/{fe.capacity}명
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/s/${fe.slug}`}
                        className="rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                      >
                        페이지 보기
                      </Link>
                      <Link
                        href={`/studio/sessions/${fe.id}`}
                        className="rounded-[6px] bg-[#0E0F10] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                      >
                        참여자 관리
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 4: CO-HOST INVITES (ALL 3 PILLARS — SECURE TOKEN LINK)   */}
      {/* ============================================================ */}
      {activeTab === "cohosts" && (
        <div className="space-y-5">
          {owner ? (
            <form
              onSubmit={handleCreateInvite}
              className="rounded-[8px] border border-[#E6E5E0] bg-white p-5 space-y-4"
            >
              <div>
                <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
                  공동 운영진 1회용 초대 링크 만들기
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#5A5D62]">
                  이벤트 스태프 · 보조 코치 · 크루 부운영진/페이서에게 링크를 카톡으로 보내세요. 수락 즉시 안전하게 권한이 부여됩니다.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-[11.5px] font-semibold text-[#5A5D62]">
                    역할 선택
                  </label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as CohostRole)}
                    className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2.5 text-[13px] text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
                  >
                    <option value="manager">매니저 (승인·입금·출석·공지·번개)</option>
                    <option value="staff">스태프 / 페이서 (명단 조회·출석 체크)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[11.5px] font-semibold text-[#5A5D62]">
                    초대 메모 (선택)
                  </label>
                  <input
                    type="text"
                    value={inviteLabel}
                    onChange={(e) => setInviteLabel(e.target.value)}
                    placeholder="예: 5:00 페이서 민수님"
                    className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2.5 text-[13px] text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                  >
                    <Plus className="h-4 w-4" /> 초대 링크 생성 & 복사
                  </button>
                </div>
              </div>

              {lastInviteUrl && (
                <div className="flex items-center justify-between gap-2 rounded-[6px] border border-[#0E0F10] bg-[#F5F4F0] px-3.5 py-2.5 text-[12px]">
                  <span className="truncate font-mono font-semibold text-[#0E0F10]">
                    {lastInviteUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(lastInviteUrl);
                      showToast("초대 링크가 다시 복사되었습니다.", "dark");
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-[4px] bg-[#0E0F10] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                  >
                    <Copy className="h-3 w-3" /> 복사
                  </button>
                </div>
              )}
            </form>
          ) : (
            <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 text-[13px] text-[#5A5D62]">
              공동 운영진 초대 및 해제는 대표 호스트만 수행할 수 있습니다.
            </div>
          )}

          <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white">
            <div className="border-b border-[#E6E5E0] bg-[#F5F4F0] px-5 py-3 text-[13px] font-bold tabular-nums text-[#0E0F10]">
              등록된 공동 운영진 & 대기 중인 초대 ({cohosts.length})
            </div>
            {cohosts.length === 0 ? (
              <p className="p-8 text-center text-[13px] text-[#5A5D62]">
                아직 초대된 공동 운영진이 없습니다.
              </p>
            ) : (
              <div className="divide-y divide-[#E6E5E0]">
                {cohosts.map((c) => {
                  const link =
                    typeof window !== "undefined"
                      ? `${window.location.origin}/invite/${c.inviteToken}`
                      : `/invite/${c.inviteToken}`;
                  return (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-bold text-[#0E0F10]">
                            {c.status === "accepted"
                              ? c.displayName || "운영진"
                              : c.invitedLabel || "수락 대기 중 초대"}
                          </span>
                          <span className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2 py-0.5 text-[10.5px] font-semibold text-[#0E0F10]">
                            {c.role === "manager" ? "매니저" : "스태프/페이서"}
                          </span>
                          <span
                            className={`rounded-[4px] border px-2 py-0.5 text-[10.5px] font-semibold ${
                              c.status === "accepted"
                                ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                                : "border-[#E8451E]/30 bg-[#E8451E]/[0.08] text-[#E8451E]"
                            }`}
                          >
                            {c.status === "accepted" ? "활동 중" : "초대 대기"}
                          </span>
                        </div>
                        {c.invitedLabel && c.status === "accepted" && (
                          <p className="mt-0.5 text-[11.5px] text-[#8E9298]">
                            메모: {c.invitedLabel}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {c.status === "pending" && owner && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(link);
                              showToast("1회용 초대 링크가 복사되었습니다.", "dark");
                            }}
                            className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                          >
                            <Copy className="h-3 w-3" /> 링크 복사
                          </button>
                        )}
                        {owner && (
                          <button
                            type="button"
                            onClick={() => void revokeCohost(c.id)}
                            className="inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#8E9298] transition-colors hover:bg-[#E8451E]/[0.08] hover:text-[#E8451E]"
                          >
                            <Trash2 className="h-3 w-3" /> 해제
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {flashModalOpen && (
        <FlashEventModal
          parentSession={session}
          onClose={() => setFlashModalOpen(false)}
        />
      )}

      {deleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="console-delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => {
            if (!deletingSession) setDeleteModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-[420px] rounded-[8px] border border-[#0E0F10] bg-white p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E6E5E0] pb-4">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#E8451E]">
                  <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                  PERMANENT DELETE
                </p>
                <h2
                  id="console-delete-modal-title"
                  className="mt-1.5 font-display text-[18px] font-extrabold tracking-[-0.02em] text-[#0E0F10] break-keep"
                >
                  &ldquo;{session.title}&rdquo;을(를) 영구 삭제할까요?
                </h2>
              </div>
              <button
                type="button"
                aria-label="닫기"
                disabled={deletingSession}
                onClick={() => setDeleteModalOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#E6E5E0] text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10] disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3.5 text-[12.5px] leading-relaxed text-[#5A5D62] break-keep">
              삭제 후에는 세션 정보·회차 일정·초대 링크를 복구할 수 없습니다. 활성 참여자나 결제 완료 건이 있으면 안전을 위해 삭제가 차단됩니다.
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingSession}
                onClick={() => setDeleteModalOpen(false)}
                className="rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-2 text-[12.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="button"
                data-testid="console-confirm-delete-btn"
                disabled={deletingSession}
                onClick={() => void handleConfirmDeleteSession()}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#E8451E] px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-[#0E0F10] disabled:opacity-50"
              >
                {deletingSession ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                {deletingSession ? "삭제 중..." : "영구 삭제"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
