"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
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
  Wallet,
  TrendingUp,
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

type ConsoleTab = "roster" | "matrix" | "flash" | "cohosts";
type StatusFilter = "all" | "pending_payment" | "confirmed" | "waitlisted" | "attended";
type NoticeAudience = "all" | "confirmed" | "waitlisted";

interface ImportedGuestRow {
  id: string;
  name: string;
  option: string;
  contact: string;
  note: string;
}

export default function HostSessionConsolePage() {
  const params = useParams<{ id: string }>();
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

  // Flash modal
  const [flashModalOpen, setFlashModalOpen] = useState(false);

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
        <h1 className="text-lg font-semibold">세션을 찾을 수 없습니다.</h1>
        <Link
          href="/studio"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-4 py-2 text-xs font-medium text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> 스튜디오로 돌아가기
        </Link>
      </div>
    );
  }

  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 sm:px-6 text-center">
        <div className="rounded-[24px] border border-black/[0.06] bg-white p-8 sm:p-10 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-1 text-[11px] font-semibold text-[#696D73]">
            <Lock className="h-3 w-3" /> 호스트 · 운영진 전용 콘솔
          </span>
          <h1 className="mt-4 text-[22px] font-semibold tracking-tight text-[#131517]">
            로그인이 필요한 페이지입니다
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#696D73]">
            세션 명단과 출석부, 정산 내역은 호스트 또는 초대된 공동 운영진만 확인할 수 있습니다.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => openAuthModal("호스트 운영 콘솔에 접근하려면 로그인해 주세요.")}
              className="inline-flex items-center justify-center rounded-xl bg-[#131517] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#2C2F33]"
            >
              5초 로그인하기
            </button>
            <Link
              href={`/s/${session.slug}`}
              className="inline-flex items-center justify-center rounded-xl border border-black/[0.1] bg-white px-4 py-2.5 text-[13px] font-medium text-[#131517] hover:border-black/25"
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
      <div className="mx-auto max-w-xl px-4 pt-16 sm:px-6 text-center">
        <div className="rounded-[24px] border border-black/[0.06] bg-white p-8 sm:p-10 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700">
            <Lock className="h-3 w-3" /> 접근 권한 제한
          </span>
          <h1 className="mt-4 text-[20px] font-semibold tracking-tight text-[#131517]">
            이 세션의 호스트 또는 공동 운영진만 접근할 수 있습니다.
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[#696D73]">
            공동 운영진으로 초대받으셨다면 호스트에게 받은 초대 링크를 먼저 수락해 주세요.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#2C2F33]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> 내 스튜디오로
            </Link>
            <Link
              href={`/s/${session.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.1] bg-white px-4 py-2.5 text-[13px] font-medium text-[#131517] hover:border-black/25"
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
  const isHostFeeAbsorbed = session.feePayer === "host";
  const expectedHostPayout =
    session.pricingType === "paid"
      ? confirmedRegs.reduce((sum, r) => {
          if (!isHostFeeAbsorbed) return sum + session.priceKrw;
          const fee =
            r.platformFeeKrw && r.platformFeeKrw > 0
              ? r.platformFeeKrw
              : Math.round(
                  (session.priceKrw * (r.refType === "host_link" ? 5 : 9)) / 100
                );
          return sum + Math.max(0, session.priceKrw - fee);
        }, 0)
      : 0;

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
        ? `👉 공유 링크 신청 (공유 우대 5%): ${url}`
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
      r.refType === "host_link" ? "공유링크(5%)" : "플랫폼탐색(9%)",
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
        ? "다음 회차도 공유 링크(공유 우대 5%)로 바로 합류하세요."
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

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/studio"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-[#131517] hover:bg-black/[0.1]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${pillar.pillClass}`}>
                {pillar.label}
              </span>
              <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${schedule.badgeClass}`}>
                {schedule.badge}
              </span>
              {!owner && staff && (
                <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                  공동 운영진 ({manager ? "매니저" : "스태프"})
                </span>
              )}
            </div>
            <h1 className="mt-1 break-keep text-[20px] font-semibold tracking-tight text-[#131517]">
              {session.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copyKakaoNotice}
            className="inline-flex items-center gap-1.5 rounded-xl bg-black/[0.05] px-3 py-2 text-[12px] font-medium text-[#131517] hover:bg-black/[0.09]"
          >
            <MessageSquare className="h-3.5 w-3.5" /> 카톡 공지
          </button>
          <button
            type="button"
            onClick={copyGroupedRoster}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
          >
            <ClipboardList className="h-3.5 w-3.5" /> 조 편성표 복사
          </button>
          <Link
            href={`/s/${session.slug}`}
            className="inline-flex items-center gap-1 rounded-xl border border-black/[0.08] bg-white px-3 py-2 text-[12px] font-medium text-[#474B52] hover:text-[#131517]"
          >
            세션 보기 <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* KPI Row: Confirmed / Pending / Waitlist / Attribution / Expected Host Payout (Host Fee 0%) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-black/[0.06] bg-white p-4">
          <p className="text-[12px] text-[#696D73]">확정</p>
          <p className="mt-1 text-[22px] font-semibold text-[#131517]">
            {counts.confirmed}
            <span className="text-[14px] font-normal text-[#959AA1]">/{session.capacity}</span>
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4">
          <p className="text-[12px] text-amber-800">
            {session.approvalRequired && (session.pricingType === "free" || session.pricingType === "sponsor")
              ? "승인 대기"
              : "입금·승인 대기"}
          </p>
          <p className="mt-1 text-[22px] font-semibold text-amber-900">{counts.pending}</p>
        </div>
        <div className="rounded-2xl border border-black/[0.06] bg-white p-4">
          <p className="text-[12px] text-[#696D73]">대기자</p>
          <p className="mt-1 text-[22px] font-semibold text-sky-600">{counts.waitlisted}</p>
        </div>
        <div className="rounded-2xl border border-black/[0.06] bg-white p-4">
          <p className="inline-flex items-center gap-1 text-[12px] text-[#696D73]">
            <TrendingUp className="h-3.5 w-3.5" /> 유입 출처
          </p>
          <p className="mt-1.5 text-[13px] font-semibold text-[#131517]">
            공유 {hostLinkCount} · 탐색{" "}
            <span className="text-emerald-700">+{discoverCount}</span>
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-emerald-200/70 bg-emerald-50/50 p-4">
          <p className="inline-flex items-center gap-1 text-[12px] text-emerald-800">
            <Wallet className="h-3.5 w-3.5" />{" "}
            {session.pricingType === "paid"
              ? isHostFeeAbsorbed
                ? "예상 순정산 (호스트 부담)"
                : "예상 정산 (100%)"
              : "정산 방식"}
          </p>
          <p className="mt-1 text-[18px] font-semibold text-emerald-950">
            {session.pricingType === "paid"
              ? `${expectedHostPayout.toLocaleString("ko-KR")}원`
              : session.pricingType === "deposit"
                ? "보증금 환급형"
                : "무료 운영"}
          </p>
          {session.pricingType === "paid" && (
            <p className="mt-0.5 text-[10px] font-medium text-emerald-800/80">
              {isHostFeeAbsorbed ? "호스트 수수료 부담 반영" : "티켓가 100% 정산"}
            </p>
          )}
        </div>
      </div>

      {/* Console Primary Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-black/[0.07] pb-3 no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab("roster")}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold transition ${
            activeTab === "roster"
              ? "bg-[#131517] text-white"
              : "bg-black/[0.04] text-[#696D73] hover:text-[#131517]"
          }`}
        >
          <Users className="h-4 w-4" /> 참여자 관리 ({sessionRegs.length + importedGuests.length})
        </button>

        {isRegular && (
          <button
            type="button"
            onClick={() => setActiveTab("matrix")}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold transition ${
              activeTab === "matrix"
                ? "bg-[#131517] text-white"
                : "bg-black/[0.04] text-[#696D73] hover:text-[#131517]"
            }`}
          >
            <Repeat className="h-4 w-4" /> 회차별 출석부 ({occurrences.length}회)
          </button>
        )}

        {isRegular && (
          <button
            type="button"
            onClick={() => setActiveTab("flash")}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold transition ${
              activeTab === "flash"
                ? "bg-[#131517] text-white"
                : "bg-black/[0.04] text-[#696D73] hover:text-[#131517]"
            }`}
          >
            <Zap className="h-4 w-4" /> 번개 모임 ({flashEvents.length})
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab("cohosts")}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold transition ${
            activeTab === "cohosts"
              ? "bg-[#131517] text-white"
              : "bg-black/[0.04] text-[#696D73] hover:text-[#131517]"
          }`}
        >
          <UserPlus className="h-4 w-4" /> 공동 운영진 ({cohosts.length})
        </button>
      </div>

      {/* ============================================================ */}
      {/* TAB 1: ROSTER, CSV MIGRATION, TARGETED NOTICE, RE-INVITE     */}
      {/* ============================================================ */}
      {activeTab === "roster" && (
        <div className="space-y-4">
          {/* Targeted Bulk Announcement + Alimtalk/Push Preview */}
          {manager && (
            <form
              onSubmit={handleSaveAnnouncement}
              className="rounded-2xl border border-black/[0.06] bg-white p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#131517]">
                  <Megaphone className="h-4 w-4 text-[#696D73]" />
                  일괄 공지 · 알림톡/푸시 발송
                </div>
                <div className="inline-flex items-center gap-1 rounded-lg bg-black/[0.04] p-0.5 text-[11px] font-medium">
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
                      className={`rounded-md px-2.5 py-1 transition ${
                        noticeAudience === aud.id
                          ? "bg-white text-[#131517] shadow-sm"
                          : "text-[#696D73]"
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
                  className="flex-1 rounded-xl border border-black/[0.08] bg-[#FAFAFA] px-3.5 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowNoticePreview((v) => !v)}
                  className="shrink-0 rounded-xl border border-black/[0.08] bg-white px-3 py-2 text-[12px] font-medium text-[#474B52] hover:text-[#131517]"
                >
                  미리보기
                </button>
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#131517] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
                >
                  <Send className="h-3.5 w-3.5" /> 공지 반영 ({audienceCount}명)
                </button>
              </div>

              {showNoticePreview && (
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 text-[12px] text-[#131517] space-y-1">
                  <p className="text-[11px] font-semibold text-amber-900">
                    알림톡 · 웹 푸시 발송 미리보기 (대상:{" "}
                    {noticeAudience === "all"
                      ? "전체 신청자"
                      : noticeAudience === "confirmed"
                        ? "확정자"
                        : "대기자"}{" "}
                    {audienceCount}명)
                  </p>
                  <p className="font-semibold">[Back to Raw] {session.title}</p>
                  <p className="text-[#474B52]">
                    {effectiveAnnouncement || "공지 내용을 입력하면 여기에 발송 문구가 표시됩니다."}
                  </p>
                </div>
              )}
            </form>
          )}

          {/* Filter Pills + CSV Import/Export + Re-invite + Group Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: "all", label: `전체 (${sessionRegs.length})` },
                  { id: "pending_payment", label: `대기·확인 (${counts.pending})` },
                  { id: "confirmed", label: `확정 (${counts.confirmed})` },
                  { id: "waitlisted", label: `대기자 (${counts.waitlisted})` },
                  { id: "attended", label: `현장 출석 (${counts.attended})` },
                ] as Array<{ id: StatusFilter; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                    filter === t.id
                      ? "bg-[#131517] text-white"
                      : "border border-black/[0.07] bg-white text-[#696D73] hover:text-[#131517]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleImportCsv}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[12px] font-medium text-[#474B52] hover:border-black/20 hover:text-[#131517]"
              >
                <Upload className="h-3 w-3" /> CSV 가져오기
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[12px] font-medium text-[#474B52] hover:border-black/20 hover:text-[#131517]"
              >
                <Download className="h-3 w-3" /> CSV 내보내기
              </button>
              <button
                type="button"
                onClick={handleCopyReinvite}
                className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[12px] font-medium text-[#474B52] hover:border-black/20 hover:text-[#131517]"
              >
                <UserPlus className="h-3 w-3" /> 1클릭 재초대
              </button>
              <button
                type="button"
                onClick={() => setGroupByOption((v) => !v)}
                className={`rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
                  groupByOption
                    ? "bg-emerald-600 text-white"
                    : "border border-black/[0.08] bg-white text-[#474B52] hover:border-black/20"
                }`}
              >
                {groupByOption ? "✓ 조별 보기" : "조별 보기"}
              </button>
            </div>
          </div>

          {/* Imported CSV Guests List (if host imported from Google Forms/Excel) */}
          {importedGuests.length > 0 && (
            <div className="rounded-2xl border border-sky-200/80 bg-sky-50/40 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold text-sky-900">
                  구글폼·엑셀 CSV 이관 명단 ({importedGuests.length}명)
                </p>
                <button
                  type="button"
                  onClick={() => setImportedGuests([])}
                  className="text-[11px] font-medium text-sky-700 hover:underline"
                >
                  목록 비우기
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {importedGuests.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[12px] border border-sky-100"
                  >
                    <div>
                      <span className="font-semibold text-[#131517]">{g.name}</span>
                      <span className="ml-2 text-[#696D73]">{g.option}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[#959AA1]">{g.contact}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center text-sm text-[#696D73]">
              해당 상태의 참가자가 아직 없습니다.
            </div>
          ) : groupByOption ? (
            <div className="space-y-4">
              {groupedByOption.map(([groupName, items]) => (
                <div
                  key={groupName}
                  className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white"
                >
                  <div className="flex items-center justify-between border-b border-black/[0.05] bg-[#FAFAFA] px-4 py-2.5">
                    <span className="text-[13px] font-semibold text-[#131517]">
                      {groupName}
                    </span>
                    <span className="rounded-full bg-black/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-[#474B52]">
                      {items.length}명
                    </span>
                  </div>
                  <div className="divide-y divide-black/[0.05]">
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
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#131517] text-[10px] font-semibold text-white">
                              {reg.applicantInitials}
                            </span>
                            <span className="text-[14px] font-semibold text-[#131517]">
                              {reg.applicantName}
                            </span>
                            <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[11px] text-[#474B52]">
                              {st.label}
                            </span>
                            <span className="font-mono text-[11px] text-[#959AA1]">
                              {reg.checkinCode}
                            </span>
                          </div>
                          {staff && (
                            <div className="flex items-center gap-1.5">
                              {reg.status === "confirmed" && (
                                <button
                                  type="button"
                                  onClick={() => updateRegistrationStatus(reg.id, "attended")}
                                  className="rounded-lg bg-[#131517] px-3 py-1.5 text-[11px] font-medium text-white"
                                >
                                  출석 ✓
                                </button>
                              )}
                              {reg.status === "pending_payment" && manager && (
                                <button
                                  type="button"
                                  onClick={() => updateRegistrationStatus(reg.id, "confirmed")}
                                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-medium text-white"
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
                    className="flex flex-col gap-4 rounded-[20px] border border-black/[0.06] bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#131517] text-[11px] font-semibold text-white">
                          {reg.applicantInitials}
                        </span>
                        <span className="text-[15px] font-semibold text-[#131517]">
                          {reg.applicantName}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            st.tone === "volt"
                              ? "bg-emerald-50 text-emerald-700"
                              : st.tone === "amber"
                                ? "bg-amber-50 text-amber-800"
                                : st.tone === "blue"
                                  ? "bg-sky-50 text-sky-700"
                                  : st.tone === "dark"
                                    ? "bg-[#131517] text-white"
                                    : st.tone === "red"
                                      ? "bg-rose-50 text-rose-600"
                                      : "bg-black/[0.05] text-[#696D73]"
                          }`}
                        >
                          {st.label}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            isHostLink
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-black/[0.05] text-[#474B52]"
                          }`}
                        >
                          {isHostLink ? "내 공유 링크 5%" : "플랫폼 탐색 9%"}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            visitCount <= 1
                              ? "bg-sky-50 text-sky-700"
                              : "bg-violet-50 text-violet-700"
                          }`}
                        >
                          {visitCount <= 1 ? "첫 참여 NEW" : `${visitCount}회차 단골`}
                        </span>
                        <span className="rounded-full bg-emerald-50/70 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          출석 {reg.applicantAttendanceRate}% · 노쇼 {reg.applicantNoshowCount}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-10 text-[12px] text-[#696D73]">
                        <span>
                          옵션:{" "}
                          <strong className="font-medium text-[#131517]">
                            {reg.selectedOption}
                          </strong>
                        </span>
                        {reg.customAnswer && (
                          <span>
                            응답:{" "}
                            <strong className="font-medium text-[#131517]">
                              {reg.customAnswer}
                            </strong>
                          </span>
                        )}
                        <span className="font-mono">비상: {reg.emergencyContact}</span>
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5" /> 면책 ✓
                        </span>
                        <span className="font-mono text-[#131517]">{reg.checkinCode}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pl-10 lg:pl-0">
                      {reg.status === "pending_payment" && manager && (
                        <button
                          type="button"
                          onClick={() => setStatus("confirmed")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
                        >
                          <Check className="h-3.5 w-3.5" /> 승인·입금 확정
                        </button>
                      )}
                      {reg.status === "waitlisted" && manager && (
                        <button
                          type="button"
                          onClick={() => setStatus("confirmed")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-3.5 py-2 text-[12px] font-medium text-white"
                        >
                          <ArrowUpCircle className="h-3.5 w-3.5" /> 대기자 승격
                        </button>
                      )}
                      {(reg.status === "confirmed" || reg.status === "noshow") && staff && (
                        <button
                          type="button"
                          onClick={() => setStatus("attended")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
                        >
                          <UserCheck className="h-3.5 w-3.5" /> 현장 출석
                        </button>
                      )}
                      {reg.status === "confirmed" && staff && (
                        <button
                          type="button"
                          onClick={() => setStatus("noshow")}
                          className="inline-flex items-center gap-1 rounded-xl bg-black/[0.05] px-3 py-2 text-[12px] font-medium text-[#474B52] hover:bg-rose-50 hover:text-rose-600"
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
                          className="rounded-xl px-3 py-2 text-[12px] font-medium text-[#959AA1] hover:bg-rose-50 hover:text-rose-600"
                        >
                          {session.pricingType === "paid" || session.pricingType === "deposit"
                            ? "취소·환불"
                            : "제외"}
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

      {/* ============================================================ */}
      {/* TAB 2: REGULAR COURSE WEEKLY ATTENDANCE MATRIX               */}
      {/* ============================================================ */}
      {activeTab === "matrix" && isRegular && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 space-y-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#131517]">
                회차별 출석 체크 매트릭스
              </h2>
              <p className="mt-0.5 text-[12px] text-[#696D73]">
                각 셀을 클릭해 전환: <strong className="text-emerald-700">✓ 출석</strong> →{" "}
                <strong className="text-[#474B52]">결석 (사전결석 · 노쇼 패널티 없음)</strong> →{" "}
                <strong className="text-rose-600">✕ 노쇼</strong> → 미체크
              </p>
            </div>

            {occurrences.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#696D73]">
                등록된 회차가 없습니다. 아래에서 1주차 일정을 추가해 주세요.
              </p>
            ) : confirmedRegs.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#696D73]">
                아직 확정된 참가자가 없습니다. 참여자가 확정되면 회차별 출석부가 자동으로 열립니다.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-black/[0.08] bg-[#FAFAFA]">
                      <th className="py-2.5 pl-3 pr-4 font-semibold text-[#131517]">
                        참가자
                      </th>
                      {occurrences.map((occ) => (
                        <th
                          key={occ.id}
                          className="px-2.5 py-2.5 text-center font-semibold text-[#131517]"
                        >
                          <div>W{occ.weekNumber}</div>
                          <div className="text-[10px] font-normal text-[#959AA1]">
                            {new Date(occ.startsAt).getMonth() + 1}/
                            {new Date(occ.startsAt).getDate()}
                          </div>
                        </th>
                      ))}
                      <th className="py-2.5 pl-3 pr-3 text-right font-semibold text-[#131517]">
                        출석률
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05]">
                    {confirmedRegs.map((reg) => {
                      const eligible = occurrences.filter((o) => o.startsAt >= reg.createdAt);
                      const presentCnt = checkins.filter(
                        (c) => c.registrationId === reg.id && c.status === "present"
                      ).length;
                      const denom = Math.max(1, eligible.length);
                      const pct = Math.min(100, Math.round((presentCnt / denom) * 100));

                      return (
                        <tr key={reg.id} className="hover:bg-[#FAFAFA]">
                          <td className="py-3 pl-3 pr-4 font-semibold text-[#131517]">
                            <div>{reg.applicantName}</div>
                            <div className="text-[10px] font-normal text-[#959AA1]">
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
                                    className="inline-flex h-8 w-12 items-center justify-center rounded-lg bg-black/[0.02] text-[10px] text-[#959AA1]"
                                  >
                                    -
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={!staff}
                                    onClick={() => cycleCheckin(occ.id, reg.id)}
                                    className={`inline-flex h-8 w-14 items-center justify-center rounded-lg text-[11px] font-semibold transition ${
                                      ck?.status === "present"
                                        ? "bg-emerald-600 text-white"
                                        : ck?.status === "absent"
                                          ? "bg-black/[0.09] text-[#474B52]"
                                          : ck?.status === "noshow"
                                            ? "bg-rose-600 text-white"
                                            : "border border-dashed border-black/15 bg-white text-[#959AA1] hover:border-black/35"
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
                          <td className="py-3 pl-3 pr-3 text-right font-semibold text-[#131517]">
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
              className="rounded-2xl border border-black/[0.06] bg-white p-5 space-y-3"
            >
              <h3 className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#131517]">
                <Calendar className="h-4 w-4 text-[#696D73]" />
                + 다음 회차(W{occurrences.length + 1}) 일정 추가
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={newOccTitle}
                  onChange={(e) => setNewOccTitle(e.target.value)}
                  placeholder={`예: ${occurrences.length + 1}주차 · 10K 템포런 & 피드백`}
                  className="rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
                />
                <input
                  type="datetime-local"
                  required
                  value={newOccDate}
                  onChange={(e) => setNewOccDate(e.target.value)}
                  className="rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newOccLoc}
                    onChange={(e) => setNewOccLoc(e.target.value)}
                    placeholder="장소 메모 (선택)"
                    className="flex-1 rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-[#131517] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#2C2F33]"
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
          <div className="flex flex-col gap-3 rounded-2xl border border-black/[0.06] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[16px] font-semibold text-[#131517]">
                정기 코스 내 번개 모임 관리
              </h2>
              <p className="mt-0.5 text-[12px] text-[#696D73]">
                멤버 전용 회복 조깅·커피런 번개 또는 외부 게스트 체험용 오픈 번개를 10초 만에 열어보세요.
              </p>
            </div>
            {manager && (
              <button
                type="button"
                onClick={() => setFlashModalOpen(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#131517] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#2C2F33]"
              >
                <Zap className="h-4 w-4" /> 새 번개 모임 열기
              </button>
            )}
          </div>

          {flashEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center text-sm text-[#696D73]">
              아직 개설된 번개 모임이 없습니다.
            </div>
          ) : (
            <div className="space-y-2.5">
              {flashEvents.map((fe) => {
                const fc = getSessionCounts(fe.id);
                return (
                  <div
                    key={fe.id}
                    className="flex flex-col gap-3 rounded-2xl border border-black/[0.06] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            fe.visibility === "members_only"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-sky-50 text-sky-700"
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
                        <span className="text-[12px] text-[#696D73]">
                          {formatSessionDate(fe.startsAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-[15px] font-semibold text-[#131517]">
                        {fe.title}
                      </p>
                      <p className="text-[12px] text-[#696D73]">
                        {fe.locationName} · 확정 {fc.confirmed}/{fe.capacity}명
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/s/${fe.slug}`}
                        className="rounded-xl bg-black/[0.05] px-3 py-2 text-[12px] font-medium text-[#131517]"
                      >
                        페이지 보기
                      </Link>
                      <Link
                        href={`/studio/sessions/${fe.id}`}
                        className="rounded-xl bg-[#131517] px-3.5 py-2 text-[12px] font-medium text-white"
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
              className="rounded-2xl border border-black/[0.06] bg-white p-5 space-y-4"
            >
              <div>
                <h2 className="text-[16px] font-semibold text-[#131517]">
                  공동 운영진 1회용 초대 링크 만들기
                </h2>
                <p className="mt-0.5 text-[12px] text-[#696D73]">
                  이벤트 스태프 · 보조 코치 · 크루 부운영진/페이서에게 링크를 카톡으로 보내세요. 수락 즉시 안전하게 권한이 부여됩니다.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#696D73]">
                    역할 선택
                  </label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as CohostRole)}
                    className="w-full rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3 py-2 text-[13px] outline-none"
                  >
                    <option value="manager">매니저 (승인·입금·출석·공지·번개)</option>
                    <option value="staff">스태프 / 페이서 (명단 조회·출석 체크)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#696D73]">
                    초대 메모 (선택)
                  </label>
                  <input
                    type="text"
                    value={inviteLabel}
                    onChange={(e) => setInviteLabel(e.target.value)}
                    placeholder="예: 5:00 페이서 민수님"
                    className="w-full rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#131517] py-2.5 text-[13px] font-semibold text-white hover:bg-[#2C2F33]"
                  >
                    <Plus className="h-4 w-4" /> 초대 링크 생성 & 복사
                  </button>
                </div>
              </div>

              {lastInviteUrl && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-[12px]">
                  <span className="truncate font-mono text-emerald-900">
                    {lastInviteUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(lastInviteUrl);
                      showToast("초대 링크가 다시 복사되었습니다.", "dark");
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    <Copy className="h-3 w-3" /> 복사
                  </button>
                </div>
              )}
            </form>
          ) : (
            <div className="rounded-2xl border border-black/[0.06] bg-white p-4 text-[13px] text-[#696D73]">
              공동 운영진 초대 및 해제는 대표 호스트만 수행할 수 있습니다.
            </div>
          )}

          <div className="rounded-2xl border border-black/[0.06] bg-white overflow-hidden">
            <div className="border-b border-black/[0.05] bg-[#FAFAFA] px-5 py-3 text-[13px] font-semibold text-[#131517]">
              등록된 공동 운영진 & 대기 중인 초대 ({cohosts.length})
            </div>
            {cohosts.length === 0 ? (
              <p className="p-8 text-center text-[13px] text-[#696D73]">
                아직 초대된 공동 운영진이 없습니다.
              </p>
            ) : (
              <div className="divide-y divide-black/[0.05]">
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
                        <div className="flex items-center gap-2">
                          <span className="text-[14px] font-semibold text-[#131517]">
                            {c.status === "accepted"
                              ? c.displayName || "운영진"
                              : c.invitedLabel || "수락 대기 중 초대"}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              c.role === "manager"
                                ? "bg-violet-50 text-violet-700"
                                : "bg-sky-50 text-sky-700"
                            }`}
                          >
                            {c.role === "manager" ? "매니저" : "스태프/페이서"}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              c.status === "accepted"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {c.status === "accepted" ? "활동 중" : "초대 대기"}
                          </span>
                        </div>
                        {c.invitedLabel && c.status === "accepted" && (
                          <p className="mt-0.5 text-[11px] text-[#959AA1]">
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
                            className="inline-flex items-center gap-1 rounded-lg bg-black/[0.05] px-2.5 py-1.5 text-[11px] font-medium text-[#131517]"
                          >
                            <Copy className="h-3 w-3" /> 링크 복사
                          </button>
                        )}
                        {owner && (
                          <button
                            type="button"
                            onClick={() => void revokeCohost(c.id)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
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
    </div>
  );
}
