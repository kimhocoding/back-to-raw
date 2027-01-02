"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Check,
  ChevronDown,
  Clock,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { formatSessionDate, getEffectiveSessionStart } from "@/lib/format";
import { AlimtalkQuotaSnapshot } from "@/lib/plans";
import {
  AutoAlimtalkSettings,
  DEFAULT_AUTO_ALIMTALK_SETTINGS,
  getPillarForCategory,
  RegistrationItem,
  SessionItem,
  WellnessPillarId,
} from "@/lib/types";

type ComposerMode = "current" | "reinvite";

export type ComposerEventType =
  | "host_notice"
  | "dday_reminder"
  | "registration_confirmed"
  | "registration_pending"
  | "post_session_recap";

type ComposerAudience = "confirmed" | "pending" | "all" | "selected";

interface PastAttendeeItem {
  userId: string;
  name: string;
  maskedPhone: string;
  hasPhone: boolean;
  hasEmail: boolean;
  visitCount: number;
  lastSessionAt: string;
}

interface IntegrationStatus {
  solapiReady: boolean;
  resendReady: boolean;
  templates: {
    host_notice: boolean;
    dday_reminder: boolean;
    registration_confirmed: boolean;
    registration_pending: boolean;
    status_approved: boolean;
    status_cancelled: boolean;
    session_reinvite?: boolean;
    post_session_recap?: boolean;
  };
  brandTemplates?: {
    host_notice: boolean;
    dday_reminder: boolean;
    registration_confirmed: boolean;
    registration_pending: boolean;
    session_reinvite?: boolean;
    post_session_recap?: boolean;
  };
}

interface NotificationLogRow {
  id: string;
  registrationId: string | null;
  recipientName: string;
  recipientContact: string;
  channel: "alimtalk" | "email";
  eventType: string;
  status: "sent" | "skipped_no_key" | "failed";
  subject: string;
  errorMessage: string;
  createdAt: string;
}

const DIRECT_EVENT_CARDS: Array<{
  id: ComposerEventType;
  label: string;
  shortDesc: string;
}> = [
  {
    id: "host_notice",
    label: "현장 공지",
    shortDesc: "우천 · 집결지 변경 · 준비물 등 직접 작성",
  },
  {
    id: "post_session_recap",
    label: "종료 후 포토 · 한줄평",
    shortDesc: "마무리 한마디와 포토 앨범 · 한줄평 안내",
  },
];

const AUTO_RESEND_CHIPS: Array<{
  id: ComposerEventType;
  label: string;
  chipLabel: string;
}> = [
  {
    id: "dday_reminder",
    label: "시작 전 리마인더",
    chipLabel: "시작 전 리마인더 재발송",
  },
  {
    id: "registration_confirmed",
    label: "참여 확정 안내",
    chipLabel: "참여 확정 재발송",
  },
  {
    id: "registration_pending",
    label: "신청 · 입금 안내",
    chipLabel: "신청 · 입금 안내 재발송",
  },
];

const AUTO_DISPATCH_PILLS: Array<{
  key: keyof AutoAlimtalkSettings;
  title: string;
  timing: string;
}> = [
  { key: "apply", title: "신청·입금", timing: "신청 시" },
  { key: "confirm", title: "참여 확정", timing: "확정 시" },
  { key: "status", title: "승인·취소", timing: "상태 변경 시" },
  { key: "reminder", title: "24h 리마인더", timing: "시작 24시간 전" },
];

const PILLAR_SAMPLE_PERSONA: Record<WellnessPillarId, string> = {
  move: "김러너",
  recover: "김웰니스",
  mind: "김마음",
  grow: "김성장",
  explore: "김탐험",
};

const COMPOSER_ACTION_LABELS: Record<ComposerEventType, string> = {
  host_notice: "현장 공지",
  post_session_recap: "포토 · 한줄평 안내",
  dday_reminder: "시작 전 리마인더",
  registration_confirmed: "참여 확정 안내",
  registration_pending: "신청 · 입금 안내",
};

const EVENT_TYPE_LABELS: Record<string, string> = {
  host_notice: "현장 공지",
  dday_reminder: "시작 전 리마인더",
  registration_confirmed: "참여 확정 안내",
  registration_pending: "신청 · 입금 안내",
  post_session_recap: "포토 · 한줄평 안내",
  status_approved: "승인 완료",
  status_cancelled: "취소 안내",
  host_new_applicant: "신규 신청 알림",
  session_reinvite: "새 세션 초대",
};

const AUTO_LOG_EVENT_SET = new Set<string>([
  "registration_confirmed",
  "registration_pending",
  "status_approved",
  "status_cancelled",
  "dday_reminder",
  "host_new_applicant",
]);

function isAutoResendEvent(ev: ComposerEventType): boolean {
  return (
    ev === "dday_reminder" ||
    ev === "registration_confirmed" ||
    ev === "registration_pending"
  );
}

function isValidKrPhone(raw?: string | null): boolean {
  if (!raw) return false;
  let digits = raw.replace(/[^\d]/g, "");
  if (digits.startsWith("8210")) digits = `0${digits.slice(2)}`;
  else if (digits.startsWith("8201")) digits = digits.slice(2);
  return /^01[016789]\d{7,8}$/.test(digits);
}

function maskPhoneDisplay(raw?: string | null): string {
  if (!raw) return "";
  let digits = raw.replace(/[^\d]/g, "");
  if (digits.startsWith("8210")) digits = `0${digits.slice(2)}`;
  else if (digits.startsWith("8201")) digits = digits.slice(2);
  if (/^01\d{8,9}$/.test(digits)) {
    return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
  }
  return "";
}

function formatLogTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${m}/${day} ${hh}:${mm}`;
}

function isKstNightDate(date: Date): boolean {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const h = kst.getUTCHours();
  const m = kst.getUTCMinutes();
  return h > 20 || (h === 20 && m >= 50) || h < 8;
}

function isKstNightTimeString(timeStr: string): boolean {
  const match = timeStr.match(/^(\d{2}):(\d{2})$/);
  if (!match) return false;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h > 20 || (h === 20 && m >= 50) || h < 8;
}

function formatKstDateInput(kstDate: Date): string {
  const y = kstDate.getUTCFullYear();
  const m = String(kstDate.getUTCMonth() + 1).padStart(2, "0");
  const d = String(kstDate.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatKstTimeInput(kstDate: Date): string {
  const hh = String(kstDate.getUTCHours()).padStart(2, "0");
  const mm = String(kstDate.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function getNextKstMorning0805(now: Date = new Date()): {
  date: string;
  time: string;
} {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const h = kst.getUTCHours();
  const m = kst.getUTCMinutes();
  const target = new Date(kst.getTime());
  if (h > 8 || (h === 8 && m >= 5)) {
    target.setUTCDate(target.getUTCDate() + 1);
  }
  return {
    date: formatKstDateInput(target),
    time: "08:05",
  };
}

function getSmartDefaultSchedule(now: Date = new Date()): {
  date: string;
  time: string;
} {
  if (isKstNightDate(now)) {
    return getNextKstMorning0805(now);
  }
  const plus30 = new Date(now.getTime() + 30 * 60 * 1000);
  if (isKstNightDate(plus30)) {
    return getNextKstMorning0805(now);
  }
  const kstPlus30 = new Date(plus30.getTime() + 9 * 60 * 60 * 1000);
  return {
    date: formatKstDateInput(kstPlus30),
    time: formatKstTimeInput(kstPlus30),
  };
}

function formatScheduleShortLabel(dateStr: string, timeStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3 || !timeStr) return "";
  return `${parts[1]}/${parts[2]} ${timeStr}`;
}

export interface AlimtalkCenterPanelProps {
  session: SessionItem;
  registrations: RegistrationItem[];
  pinnedAnnouncement?: string;
  onSyncAnnouncement?: (text: string) => Promise<void>;
  initialEventType?: ComposerEventType;
}

export function AlimtalkCenterPanel({
  session,
  registrations,
  pinnedAnnouncement,
  onSyncAnnouncement,
  initialEventType,
}: AlimtalkCenterPanelProps) {
  const {
    isLiveMode,
    showToast,
    getHostById,
    updateSessionAutoAlimtalkSettings,
  } = useApp();
  const sessionHost = getHostById(session.hostId);
  const hostDisplayName = sessionHost?.name?.trim() || "Back to Raw";
  const sessionPillar = getPillarForCategory(session.sportCategory);
  const autoSettings: AutoAlimtalkSettings =
    session.autoAlimtalkSettings ?? DEFAULT_AUTO_ALIMTALK_SETTINGS;
  const activeAutoCount = useMemo(
    () =>
      AUTO_DISPATCH_PILLS.filter((pill) => autoSettings[pill.key]).length,
    [autoSettings]
  );
  const estimatedAutoMaxCount = activeAutoCount * Math.max(0, session.capacity);
  const [savingAutoKey, setSavingAutoKey] = useState<
    keyof AutoAlimtalkSettings | null
  >(null);

  const resolvedInitialEvent: ComposerEventType =
    initialEventType ?? "host_notice";

  const [composerMode, setComposerMode] = useState<ComposerMode>("current");
  const [eventType, setEventType] =
    useState<ComposerEventType>(resolvedInitialEvent);
  const [resendDrawerOpen, setResendDrawerOpen] = useState<boolean>(() =>
    isAutoResendEvent(resolvedInitialEvent)
  );
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [audience, setAudience] = useState<ComposerAudience>(
    resolvedInitialEvent === "registration_pending" ? "pending" : "confirmed"
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customMessage, setCustomMessage] = useState(
    session.hostAnnouncement || ""
  );
  const [recapMessage, setRecapMessage] = useState("");
  const [reinviteMessage, setReinviteMessage] = useState("");
  const [pastAttendees, setPastAttendees] = useState<PastAttendeeItem[]>([]);
  const [pastSessionCount, setPastSessionCount] = useState(0);
  const [pastAttendeesLoaded, setPastAttendeesLoaded] = useState(false);
  const [loadingPastAttendees, setLoadingPastAttendees] = useState(false);
  const [selectedPastUserIds, setSelectedPastUserIds] = useState<string[]>([]);
  const [syncPinned, setSyncPinned] = useState(true);
  const [sendMode, setSendMode] = useState<"now" | "schedule">("now");
  const [scheduleDate, setScheduleDate] = useState<string>(
    () => getSmartDefaultSchedule().date
  );
  const [scheduleTime, setScheduleTime] = useState<string>(
    () => getSmartDefaultSchedule().time
  );
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const [status, setStatus] = useState<IntegrationStatus | null>(() =>
    isLiveMode
      ? null
      : {
          solapiReady: false,
          resendReady: false,
          templates: {
            host_notice: false,
            dday_reminder: false,
            registration_confirmed: false,
            registration_pending: false,
            status_approved: false,
            status_cancelled: false,
            session_reinvite: false,
            post_session_recap: false,
          },
          brandTemplates: {
            host_notice: false,
            dday_reminder: false,
            registration_confirmed: false,
            registration_pending: false,
            session_reinvite: true,
            post_session_recap: false,
          },
        }
  );
  const [logs, setLogs] = useState<NotificationLogRow[]>([]);
  const [loadingStatus, setLoadingStatus] = useState(isLiveMode);
  const [loadingLogs, setLoadingLogs] = useState(isLiveMode);
  const [quota, setQuota] = useState<AlimtalkQuotaSnapshot | null>(() =>
    isLiveMode
      ? null
      : {
          tier: "free",
          tierLabel: "Free",
          scope: "monthly",
          scopeLabel: "이번 달",
          limit: 50,
          used: 0,
          remaining: 50,
        }
  );

  const loadStatusAndLogs = useCallback(async () => {
    if (!isLiveMode) return;

    setLoadingStatus(true);
    setLoadingLogs(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    try {
      const [statusRes, logsRes] = await Promise.all([
        fetch("/api/notifications/status", {
          cache: "no-store",
          signal: controller.signal,
        }),
        fetch(
          `/api/notifications/send?sessionId=${encodeURIComponent(session.id)}`,
          { cache: "no-store", signal: controller.signal }
        ),
      ]);
      if (statusRes.ok) {
        const sJson = (await statusRes.json()) as {
          ok: boolean;
        } & IntegrationStatus;
        if (sJson.ok) {
          setStatus({
            solapiReady: sJson.solapiReady,
            resendReady: sJson.resendReady,
            templates: sJson.templates,
            brandTemplates: sJson.brandTemplates,
          });
        }
      }
      if (logsRes.ok) {
        const lJson = (await logsRes.json()) as {
          ok: boolean;
          logs?: NotificationLogRow[];
          quota?: AlimtalkQuotaSnapshot;
        };
        if (lJson.ok) {
          setLogs(lJson.logs ?? []);
          if (lJson.quota) setQuota(lJson.quota);
        }
      }
    } catch {
      // ignore transient network errors
    } finally {
      window.clearTimeout(timeoutId);
      setLoadingStatus(false);
      setLoadingLogs(false);
    }
  }, [isLiveMode, session.id]);

  useEffect(() => {
    if (!isLiveMode) return;
    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);

    const run = async () => {
      try {
        const [statusRes, logsRes] = await Promise.all([
          fetch("/api/notifications/status", {
            cache: "no-store",
            signal: controller.signal,
          }),
          fetch(
            `/api/notifications/send?sessionId=${encodeURIComponent(session.id)}`,
            { cache: "no-store", signal: controller.signal }
          ),
        ]);
        if (cancelled) return;
        if (statusRes.ok) {
          const sJson = (await statusRes.json()) as {
            ok: boolean;
          } & IntegrationStatus;
          if (!cancelled && sJson.ok) {
            setStatus({
              solapiReady: sJson.solapiReady,
              resendReady: sJson.resendReady,
              templates: sJson.templates,
              brandTemplates: sJson.brandTemplates,
            });
          }
        }
        if (logsRes.ok) {
          const lJson = (await logsRes.json()) as {
            ok: boolean;
            logs?: NotificationLogRow[];
            quota?: AlimtalkQuotaSnapshot;
          };
          if (!cancelled && lJson.ok) {
            setLogs(lJson.logs ?? []);
            if (lJson.quota) setQuota(lJson.quota);
          }
        }
      } catch {
        // ignore transient network errors
      } finally {
        window.clearTimeout(timeoutId);
        if (!cancelled) {
          setLoadingStatus(false);
          setLoadingLogs(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [isLiveMode, session.id]);

  const handleToggleAutoSetting = async (key: keyof AutoAlimtalkSettings) => {
    setSavingAutoKey(key);
    try {
      await updateSessionAutoAlimtalkSettings(session.id, {
        ...autoSettings,
        [key]: !autoSettings[key],
      });
    } finally {
      setSavingAutoKey(null);
    }
  };

  const loadPastAttendees = useCallback(async () => {
    if (!isLiveMode) {
      setPastAttendees([]);
      setPastSessionCount(0);
      setSelectedPastUserIds([]);
      setPastAttendeesLoaded(true);
      return;
    }
    setLoadingPastAttendees(true);
    try {
      const res = await fetch(
        `/api/notifications/past-attendees?sessionId=${encodeURIComponent(session.id)}`
      );
      if (res.ok) {
        const json = (await res.json()) as {
          ok?: boolean;
          pastSessionCount?: number;
          items?: PastAttendeeItem[];
        };
        if (json.ok) {
          const nextItems = json.items ?? [];
          setPastSessionCount(json.pastSessionCount ?? 0);
          setPastAttendees(nextItems);
          setSelectedPastUserIds(nextItems.map((item) => item.userId));
        }
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingPastAttendees(false);
      setPastAttendeesLoaded(true);
    }
  }, [isLiveMode, session.id]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const activeRegs = useMemo(
    () =>
      registrations.filter(
        (r) =>
          r.status === "confirmed" ||
          r.status === "attended" ||
          r.status === "pending_payment" ||
          r.status === "waitlisted"
      ),
    [registrations]
  );

  const confirmedRegs = useMemo(
    () =>
      activeRegs.filter(
        (r) => r.status === "confirmed" || r.status === "attended"
      ),
    [activeRegs]
  );

  const pendingRegs = useMemo(
    () =>
      activeRegs.filter(
        (r) => r.status === "pending_payment" || r.status === "waitlisted"
      ),
    [activeRegs]
  );

  const targetRegs = useMemo(() => {
    if (audience === "confirmed") return confirmedRegs;
    if (audience === "pending") return pendingRegs;
    if (audience === "all") return activeRegs;
    const idSet = new Set(selectedIds);
    return activeRegs.filter((r) => idSet.has(r.id));
  }, [audience, confirmedRegs, pendingRegs, activeRegs, selectedIds]);

  const alimtalkEligibleCount = useMemo(
    () => targetRegs.filter((r) => isValidKrPhone(r.emergencyContact)).length,
    [targetRegs]
  );
  const emailFallbackCount = targetRegs.length - alimtalkEligibleCount;

  const selectedPastAttendees = useMemo(() => {
    const idSet = new Set(selectedPastUserIds);
    return pastAttendees.filter((item) => idSet.has(item.userId));
  }, [pastAttendees, selectedPastUserIds]);

  const reinviteAlimtalkCount = useMemo(
    () => selectedPastAttendees.filter((item) => item.hasPhone).length,
    [selectedPastAttendees]
  );
  const reinviteEmailFallbackCount =
    selectedPastAttendees.length - reinviteAlimtalkCount;

  const isReinviteMode = composerMode === "reinvite";
  const effectiveTargetCount = isReinviteMode
    ? selectedPastAttendees.length
    : targetRegs.length;
  const effectiveAlimtalkCount = isReinviteMode
    ? reinviteAlimtalkCount
    : alimtalkEligibleCount;

  const selectedTemplateReady = Boolean(
    status?.solapiReady &&
      (isReinviteMode
        ? status.templates.session_reinvite
        : status.templates[eventType])
  );
  const reinviteTemplateMissing = Boolean(
    isReinviteMode && status && !status.templates.session_reinvite
  );
  const activeActionLabel = isReinviteMode
    ? "새 세션 초대"
    : COMPOSER_ACTION_LABELS[eventType];
  const selectedIsAutoResend = isAutoResendEvent(eventType);

  const effectiveStart = getEffectiveSessionStart(session);
  const dateLabel = formatSessionDate(effectiveStart);
  const venueLabel = session.region
    ? `${session.locationName} (${session.region})`
    : session.locationName;

  const sampleReg = targetRegs[0] ?? activeRegs[0];
  const defaultPersonaName = PILLAR_SAMPLE_PERSONA[sessionPillar] || "김러너";
  const sampleName = sampleReg?.applicantName || defaultPersonaName;
  const sampleCode = sampleReg?.checkinCode || "RAW-7K2M";
  const sampleReinviteName =
    selectedPastAttendees[0]?.name || pastAttendees[0]?.name || defaultPersonaName;

  const previewBody = useMemo(() => {
    if (isReinviteMode) {
      const inviteText =
        reinviteMessage.trim() ||
        "이번 주 새 세션을 열었어요! 지난번 함께해 주셔서 즐거웠는데, 이번에도 가볍게 함께해요 :)";
      return `[Back to Raw] ${hostDisplayName} 호스트의 새 세션이 열렸어요!\n\n${sampleReinviteName}님, 함께했던 호스트의 새로운 세션에 초대합니다.\n■ 세션명: ${session.title}\n■ 일시: ${dateLabel} · ${venueLabel}\n\n"${inviteText}"`;
    }
    if (eventType === "host_notice") {
      const msg =
        customMessage.trim() ||
        "여기에 입력한 진행 안내가 그대로 카카오톡 알림톡으로 발송됩니다.";
      return `[Back to Raw] 세션 진행 안내\n\n${sampleName}님, 참여 신청하신 웰니스 세션의 진행 안내가 등록되었습니다.\n\n■ 세션명: ${session.title}\n■ 일시: ${dateLabel}\n■ 집결지: ${venueLabel}\n\n■ 진행 안내 사항\n${msg}`;
    }
    if (eventType === "post_session_recap") {
      const closingMsg =
        recapMessage.trim() ||
        "여기에 입력한 마무리 한마디가 그대로 카카오톡 알림톡으로 발송됩니다.";
      return `[Back to Raw] 포토 앨범 · 한줄평 안내\n\n${sampleName}님, ${session.title} 세션에 함께해 주셔서 감사합니다. 공유 포토 앨범과 참여 한줄평을 확인해 보세요.\n\n■ 세션명: ${session.title}\n■ 일시: ${dateLabel}\n■ 집결지: ${venueLabel}\n\n■ 호스트 마무리 한마디\n${closingMsg}`;
    }
    if (eventType === "dday_reminder") {
      return `[Back to Raw] 곧 시작합니다!\n\n${sampleName}님, 오늘 세션 시작이 다가왔습니다. 집결지와 체크인 코드를 확인해 주세요.\n\n■ 세션명: ${session.title}\n■ 일시: ${dateLabel}\n■ 집결지: ${venueLabel}\n■ 체크인 코드: ${sampleCode}`;
    }
    if (eventType === "registration_confirmed") {
      return `[Back to Raw] 참여 확정 안내\n\n${sampleName}님, 세션 참여가 확정되었습니다. 현장 도착 시 체크인 코드를 보여주세요.\n\n■ 세션명: ${session.title}\n■ 일시: ${dateLabel}\n■ 집결지: ${venueLabel}\n■ 체크인 코드: ${sampleCode}`;
    }
    return `[Back to Raw] 신청 · 입금 안내\n\n${sampleName}님, 세션 신청이 접수되었습니다. 승인 또는 입금 확인이 완료되면 오픈채팅과 체크인 패스가 즉시 열립니다.\n\n■ 세션명: ${session.title}\n■ 일시: ${dateLabel}\n■ 집결지: ${venueLabel}`;
  }, [
    isReinviteMode,
    reinviteMessage,
    hostDisplayName,
    sampleReinviteName,
    eventType,
    customMessage,
    recapMessage,
    sampleName,
    session.title,
    dateLabel,
    venueLabel,
    sampleCode,
  ]);

  const handleSelectEventType = (nextType: ComposerEventType) => {
    setEventType(nextType);
    setConfirmOpen(false);
    if (audience !== "selected") {
      if (nextType === "registration_pending") {
        setAudience("pending");
      } else if (audience === "pending") {
        setAudience("confirmed");
      }
    }
  };

  const toggleSelectedReg = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectedPastUser = (uid: string) => {
    setConfirmOpen(false);
    setSelectedPastUserIds((prev) =>
      prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]
    );
  };

  const isSelectedBrandTemplate = isReinviteMode
    ? true
    : Boolean(status?.brandTemplates?.[eventType]);
  const isNightNow = isKstNightDate(new Date(nowTick));
  const nightImmediateBlocked =
    isSelectedBrandTemplate && isNightNow && sendMode === "now";

  const scheduledIso =
    sendMode === "schedule" && scheduleDate && scheduleTime
      ? `${scheduleDate}T${scheduleTime}:00+09:00`
      : "";
  const scheduleShortLabel = formatScheduleShortLabel(scheduleDate, scheduleTime);

  const scheduleValidationError = useMemo(() => {
    if (sendMode !== "schedule") return "";
    if (!scheduleDate || !scheduleTime) {
      return "";
    }
    const dt = new Date(`${scheduleDate}T${scheduleTime}:00+09:00`);
    if (Number.isNaN(dt.getTime())) {
      return "유효하지 않은 예약 일시입니다.";
    }
    const minMs = nowTick + 60 * 1000;
    const maxMs = nowTick + 180 * 24 * 60 * 60 * 1000;
    if (dt.getTime() < minMs || dt.getTime() > maxMs) {
      return "예약 시간은 현재 시각보다 최소 1분 이후, 6개월 이내로 설정해 주세요.";
    }
    if (isSelectedBrandTemplate && isKstNightTimeString(scheduleTime)) {
      return "브랜드 메시지는 20:50 ~ 다음 날 08:00 야간 발송이 제한됩니다. 08:00 ~ 20:49 사이로 설정해 주세요.";
    }
    return "";
  }, [sendMode, scheduleDate, scheduleTime, nowTick, isSelectedBrandTemplate]);

  const handleSelectSendMode = (mode: "now" | "schedule") => {
    setConfirmOpen(false);
    if (mode === "schedule" && sendMode !== "schedule") {
      const def = getSmartDefaultSchedule(new Date());
      setScheduleDate(def.date);
      setScheduleTime(def.time);
    }
    setSendMode(mode);
  };

  const requiredAlimtalk = effectiveAlimtalkCount;
  const quotaShortage =
    isLiveMode &&
    quota !== null &&
    requiredAlimtalk > 0 &&
    requiredAlimtalk > quota.remaining;
  const afterRemaining = quota
    ? Math.max(0, quota.remaining - requiredAlimtalk)
    : null;
  const isLowQuota =
    quota !== null &&
    (quotaShortage ||
      (quota.limit > 0 && quota.remaining / quota.limit <= 0.2));
  const usedRatioPct =
    quota && quota.limit > 0
      ? Math.min(100, Math.round((quota.used / quota.limit) * 100))
      : 0;

  const reinviteScheduleBlockedByTpl =
    isReinviteMode && sendMode === "schedule" && reinviteTemplateMissing;

  const canSend =
    (sendMode === "schedule"
      ? effectiveAlimtalkCount > 0 &&
        Boolean(scheduledIso) &&
        !scheduleValidationError &&
        !reinviteScheduleBlockedByTpl
      : effectiveTargetCount > 0 && !nightImmediateBlocked) &&
    (isReinviteMode
      ? reinviteMessage.trim().length > 0
      : eventType === "host_notice"
        ? customMessage.trim().length > 0
        : eventType === "post_session_recap"
          ? recapMessage.trim().length > 0
          : true) &&
    !quotaShortage &&
    !sending;

  const handleDispatch = async () => {
    if (!canSend) return;
    setSending(true);
    try {
      if (!isLiveMode) {
        if (
          !isReinviteMode &&
          eventType === "host_notice" &&
          syncPinned &&
          onSyncAnnouncement &&
          customMessage.trim()
        ) {
          await onSyncAnnouncement(customMessage.trim());
        }
        showToast(
          sendMode === "schedule"
            ? `[데모] ${scheduleShortLabel}에 ${effectiveAlimtalkCount}명에게 ${activeActionLabel} 예약을 시뮬레이션했습니다.`
            : `[데모] ${effectiveTargetCount}명에게 ${activeActionLabel} 발송을 시뮬레이션했습니다.`,
          "volt"
        );
        if (!isReinviteMode && eventType === "post_session_recap") {
          setRecapMessage("");
        }
        setConfirmOpen(false);
        return;
      }

      const payloadBody = isReinviteMode
        ? {
            eventType: "session_reinvite",
            sessionId: session.id,
            targetUserIds: selectedPastUserIds,
            customMessage: reinviteMessage.trim(),
            scheduledAt: sendMode === "schedule" ? scheduledIso : undefined,
          }
        : {
            eventType,
            sessionId: session.id,
            audience,
            registrationIds: audience === "selected" ? selectedIds : undefined,
            customMessage:
              eventType === "host_notice"
                ? customMessage.trim()
                : eventType === "post_session_recap"
                  ? recapMessage.trim()
                  : undefined,
            scheduledAt: sendMode === "schedule" ? scheduledIso : undefined,
          };

      const res = await fetch("/api/notifications/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadBody),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        sentCount?: number;
        quota?: AlimtalkQuotaSnapshot;
      };
      if (json.quota) {
        setQuota(json.quota);
      }
      if (!res.ok || !json.ok) {
        showToast(json.message || "알림 발송에 실패했습니다.", "error");
        return;
      }
      if (
        !isReinviteMode &&
        eventType === "host_notice" &&
        syncPinned &&
        onSyncAnnouncement &&
        customMessage.trim()
      ) {
        await onSyncAnnouncement(customMessage.trim());
      }
      showToast(
        json.message ||
          (sendMode === "schedule"
            ? `${scheduleShortLabel} 예약 발송이 접수되었습니다.`
            : `${effectiveTargetCount}명에게 ${activeActionLabel}를 발송했습니다.`),
        (json.sentCount ?? 0) > 0 ? "volt" : "dark"
      );
      if (!isReinviteMode && eventType === "post_session_recap") {
        setRecapMessage("");
      }
      setConfirmOpen(false);
      await loadStatusAndLogs();
    } catch {
      showToast("알림 발송 중 네트워크 오류가 발생했습니다.", "error");
    } finally {
      setSending(false);
    }
  };

  const audienceStepNumber =
    eventType === "host_notice" || eventType === "post_session_recap"
      ? "3"
      : "2";
  const hasPinnedAnnouncement = Boolean(pinnedAnnouncement?.trim());

  const isStatusLoading = loadingStatus && status === null;
  const statusBadgeText = isStatusLoading
    ? "연동 상태 확인 중..."
    : selectedTemplateReady
      ? "카카오 알림톡 연동됨"
      : status?.solapiReady
        ? "알림톡 점검 중"
        : "이메일 모드";

  const previewCtaLabel = isReinviteMode
    ? "새 세션 초대장 바로 보기 →"
    : eventType === "post_session_recap"
      ? "포토 앨범 · 한줄평 보기"
      : "내 일정에서 확인하기";

  const renderKakaoBubble = (includeTestId: boolean) => (
    <div className="overflow-hidden rounded-[16px] border border-[#121F18]/[0.08] bg-white shadow-[0_8px_22px_-14px_rgba(18,31,24,0.16)]">
      <div className="flex items-center justify-between bg-[#FEE500] px-4 py-2.5 text-[#191919]">
        <span className="text-[12px] font-extrabold">
          {isReinviteMode
            ? "(광고) 새 세션 초대 · 브랜드 메시지"
            : "알림톡 도착"}
        </span>
        <span className="font-mono text-[10.5px] font-bold opacity-70">
          kakao
        </span>
      </div>

      <div className="space-y-3.5 p-4">
        <p
          {...(includeTestId ? { "data-testid": "alimtalk-preview-body" } : {})}
          className="whitespace-pre-line break-keep text-[12.5px] leading-[1.65] text-[#191919]"
        >
          {previewBody}
        </p>

        <div className="rounded-[10px] border border-[#121F18]/[0.08] bg-[#FAFBF9] py-2.5 text-center text-[12px] font-semibold text-[#121F18]">
          {previewCtaLabel}
        </div>
      </div>
    </div>
  );

  return (
    <div data-testid="alimtalk-center-panel" className="space-y-4">
      {/* 1. UNIFIED SLIM TOP CONTROL BAR */}
      <div
        data-testid="alimtalk-status-strip"
        className="flex flex-col gap-2.5 rounded-[18px] border border-[#121F18]/[0.08] bg-white px-3.5 py-2.5 shadow-[0_8px_22px_-18px_rgba(18,31,24,0.14)] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
      >
        {/* Elevated White Segmented Mode Switcher */}
        <div
          role="tablist"
          aria-label="알림 대상 모드 선택"
          data-testid="alimtalk-composer-mode-switch"
          className="grid w-full grid-cols-2 rounded-full bg-[#EEF2EF] p-0.5 sm:inline-flex sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isReinviteMode}
            data-testid="alimtalk-composer-mode-current"
            onClick={() => {
              setComposerMode("current");
              setConfirmOpen(false);
            }}
            className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-3.5 text-[12.5px] transition-all ${
              !isReinviteMode
                ? "bg-white font-extrabold text-[#121F18] shadow-xs"
                : "font-semibold text-[#53635A] hover:text-[#121F18]"
            }`}
          >
            {!isReinviteMode && (
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]"
                aria-hidden="true"
              />
            )}
            <span className="truncate">이번 세션 알림</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={isReinviteMode}
            data-testid="alimtalk-composer-mode-reinvite"
            onClick={() => {
              setComposerMode("reinvite");
              setConfirmOpen(false);
              if (!pastAttendeesLoaded) {
                void loadPastAttendees();
              }
            }}
            className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-3.5 text-[12.5px] transition-all ${
              isReinviteMode
                ? "bg-white font-extrabold text-[#121F18] shadow-xs"
                : "font-semibold text-[#53635A] hover:text-[#121F18]"
            }`}
          >
            {isReinviteMode && (
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]"
                aria-hidden="true"
              />
            )}
            <span className="truncate">과거 참여자 초대</span>
          </button>
        </div>

        {/* Desktop Right: Status Soft Chip + Mini Quota Gauge + Upgrade + Refresh */}
        <div className="hidden items-center gap-2.5 sm:flex">
          <span
            data-testid="alimtalk-status-badge"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              isStatusLoading
                ? "bg-[#EEF2EF] text-[#53635A]"
                : selectedTemplateReady
                  ? "bg-[#EEF4F0] text-[#1B4332]"
                  : status?.solapiReady
                    ? "bg-[#FDF2EF] text-[#B84A32]"
                    : "bg-[#EEF2EF] text-[#53635A]"
            }`}
          >
            {isStatusLoading ? (
              <Loader2 className="h-3 w-3 shrink-0 animate-spin text-[#53635A]" />
            ) : (
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  selectedTemplateReady
                    ? "bg-[#1B4332]"
                    : status?.solapiReady
                      ? "bg-[#B84A32]"
                      : "bg-[#7C8C83]"
                }`}
                aria-hidden="true"
              />
            )}
            {statusBadgeText}
          </span>

          <div
            data-testid="alimtalk-quota-gauge"
            className="w-[184px] shrink-0"
          >
            {loadingStatus && !quota ? (
              <div className="space-y-1.5">
                <div className="h-3 w-28 animate-pulse rounded bg-[#E9F1EC]" />
                <div className="h-[5px] w-full animate-pulse rounded-full bg-[#E9F1EC]" />
              </div>
            ) : (
              <>
                <div className="flex items-baseline justify-between gap-1.5 text-[11px] tabular-nums">
                  <span
                    className={`font-extrabold ${
                      isLowQuota ? "text-[#B84A32]" : "text-[#1B4332]"
                    }`}
                  >
                    {quota
                      ? `잔여 ${quota.remaining}건 / 총 ${quota.limit}건`
                      : "잔여 확인 중"}
                  </span>
                  <span
                    data-testid="alimtalk-plan-badge"
                    className="font-grotesk font-medium text-[#7C8C83]"
                  >
                    {quota ? quota.tierLabel : ""}
                  </span>
                </div>
                <div className="mt-1 h-[5px] w-full overflow-hidden rounded-full bg-[#E9F1EC]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isLowQuota ? "bg-[#B84A32]" : "bg-[#1B4332]"
                    }`}
                    style={{ width: `${usedRatioPct}%` }}
                  />
                </div>
              </>
            )}
          </div>

          <Link
            href="/pricing"
            data-testid="alimtalk-upgrade-link"
            className="inline-flex h-7 shrink-0 items-center rounded-full border border-[#1B4332]/20 bg-[#F4F8F5] px-2.5 text-[11px] font-bold text-[#1B4332] transition-colors hover:bg-[#EEF4F0]"
          >
            건수 늘리기
          </Link>

          <button
            type="button"
            onClick={() => void loadStatusAndLogs()}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#121F18]/[0.08] bg-[#FAFBF9] text-[#53635A] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
            aria-label="상태 새로고침"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loadingLogs ? "animate-spin" : ""}`}
            />
          </button>
        </div>

        {/* Mobile Row 2: Compact Status + Quota + Upgrade + Refresh */}
        <div className="flex items-center justify-between gap-2 border-t border-[#121F18]/[0.06] pt-2 text-[11.5px] sm:hidden">
          <div className="flex min-w-0 items-center gap-1.5">
            {isStatusLoading ? (
              <Loader2 className="h-3 w-3 shrink-0 animate-spin text-[#53635A]" />
            ) : (
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  selectedTemplateReady
                    ? "bg-[#1B4332]"
                    : status?.solapiReady
                      ? "bg-[#B84A32]"
                      : "bg-[#7C8C83]"
                }`}
                aria-hidden="true"
              />
            )}
            <span className="truncate font-bold text-[#121F18]">
              {statusBadgeText}
            </span>
            {quota && (
              <>
                <span className="text-[#7C8C83]">·</span>
                <span className="font-jakarta font-semibold text-[#53635A]">
                  {quota.tierLabel}
                </span>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 tabular-nums">
            {loadingStatus && !quota ? (
              <span className="inline-block h-3.5 w-16 animate-pulse rounded bg-[#E9F1EC]" />
            ) : (
              <span
                className={`font-bold ${
                  isLowQuota ? "text-[#B84A32]" : "text-[#1B4332]"
                }`}
              >
                {quota ? `잔여 ${quota.remaining}/${quota.limit}건` : ""}
              </span>
            )}
            <Link
              href="/pricing"
              className="rounded-full bg-[#EEF4F0] px-2 py-0.5 text-[11px] font-bold text-[#1B4332]"
            >
              늘리기
            </Link>
            <button
              type="button"
              onClick={() => void loadStatusAndLogs()}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#121F18]/[0.08] bg-[#FAFBF9] text-[#53635A]"
              aria-label="상태 새로고침"
            >
              <RefreshCw
                className={`h-3 w-3 ${loadingLogs ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* 2. AUTO-DISPATCH ON/OFF INTERACTIVE BAR (Current Session Mode Only) */}
      {!isReinviteMode && (
        <div
          data-testid="alimtalk-auto-dispatch-note"
          className="space-y-2 rounded-[16px] border border-[#1B4332]/12 bg-[#F4F8F5] px-4 py-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                  activeAutoCount > 0
                    ? "bg-[#EEF4F0] text-[#1B4332]"
                    : "bg-[#EEF2EF] text-[#7C8C83]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    activeAutoCount > 0 ? "bg-[#1B4332]" : "bg-[#7C8C83]"
                  }`}
                  aria-hidden="true"
                />
                {activeAutoCount > 0
                  ? `자동 발송 ON (${activeAutoCount}/4종)`
                  : "자동 발송 OFF"}
              </span>
              <span className="text-[12px] font-semibold text-[#24332B]">
                항목을 눌러 세션별 자동 알림을 켜고 끌 수 있어요
              </span>
            </div>

            <span
              data-testid="alimtalk-auto-estimate"
              className="font-grotesk text-[11.5px] font-semibold tabular-nums text-[#53635A]"
            >
              활성 {activeAutoCount}종 × 정원 {session.capacity}명 ≈ 최대{" "}
              <strong
                className={`font-bold ${
                  quota !== null && estimatedAutoMaxCount > quota.remaining
                    ? "text-amber-700"
                    : "text-[#1B4332]"
                }`}
              >
                {estimatedAutoMaxCount}건
              </strong>
            </span>
          </div>

          {quota !== null && estimatedAutoMaxCount > quota.remaining && (
            <p
              data-testid="alimtalk-auto-quota-warning"
              className="text-[11.5px] font-medium tabular-nums text-amber-700 break-keep"
            >
              잔여 {quota.remaining}건 초과 예상 · 일부 자동 알림을 끄거나{" "}
              <Link
                href="/pricing"
                className="font-bold underline underline-offset-2 hover:text-amber-800"
              >
                요금제를 업그레이드
              </Link>
              해 보세요.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            {AUTO_DISPATCH_PILLS.map((pill) => {
              const enabled = autoSettings[pill.key];
              const busy = savingAutoKey === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  data-testid={`auto-alimtalk-toggle-${pill.key}`}
                  disabled={busy}
                  onClick={() => void handleToggleAutoSetting(pill.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] transition-colors ${
                    enabled
                      ? "border-[#1B4332]/25 bg-white text-[#121F18] hover:border-[#1B4332]"
                      : "border-[#121F18]/[0.08] bg-[#EEF2EF]/75 text-[#7C8C83] hover:text-[#53635A]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      enabled ? "bg-[#1B4332]" : "bg-[#B5C0B9]"
                    }`}
                    aria-hidden="true"
                  />
                  <span className={`font-bold ${enabled ? "" : "line-through"}`}>
                    {pill.title}
                  </span>
                  <span className="hidden text-[10.5px] text-[#7C8C83] sm:inline">
                    {pill.timing}
                  </span>
                  <span
                    className={`font-grotesk text-[10px] font-extrabold ${
                      enabled ? "text-[#1B4332]" : "text-[#8A9A91]"
                    }`}
                  >
                    {enabled ? "ON" : "OFF"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. 2-COLUMN DESKTOP LAYOUT: LEFT COMPOSER (7) / RIGHT STICKY PREVIEW (5) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT: COMPOSER */}
        <div className="min-w-0 space-y-5 rounded-[24px] border border-[#121F18]/[0.08] bg-white p-4 shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)] sm:p-6 lg:col-span-7">
          {isReinviteMode ? (
            <>
              {reinviteTemplateMissing && (
                <div
                  data-testid="alimtalk-reinvite-tpl-notice"
                  className="rounded-[14px] border border-[#1B4332]/18 bg-[#F5F9F6] px-3.5 py-2.5 text-[12px] font-medium leading-relaxed text-[#1B4332] break-keep"
                >
                  솔라피에 &apos;백투로우_새세션_초대&apos;(SOLAPI_TPL_REINVITE) 브랜드 템플릿 등록 후 카카오톡 발송이 활성화됩니다.
                </div>
              )}

              {/* Past Attendees Target Box */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p
                      data-testid="alimtalk-reinvite-targets-heading"
                      className="font-display text-[13.5px] font-extrabold text-[#121F18]"
                    >
                      자동 추출된 재방문 타깃 (이미 신청한 멤버 자동 제외)
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-[#53635A]">
                      {loadingPastAttendees
                        ? "이전 세션 참여 기록을 불러오는 중..."
                        : `과거 호스팅한 ${pastSessionCount}개 세션의 출석·확정 멤버 중 미신청자 ${pastAttendees.length}명`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-[#EEF4F0] px-3 py-1 text-[11.5px] font-bold tabular-nums text-[#1B4332]">
                      총 {selectedPastAttendees.length}명 선택됨
                    </span>
                    <button
                      type="button"
                      onClick={() => void loadPastAttendees()}
                      aria-label="과거 참여자 새로고침"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#121F18]/[0.08] bg-[#FAFBF9] text-[#53635A] hover:border-[#1B4332]/35 hover:text-[#1B4332]"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${loadingPastAttendees ? "animate-spin" : ""}`}
                      />
                    </button>
                  </div>
                </div>

                {loadingPastAttendees ? (
                  <div className="flex items-center justify-center gap-2 rounded-[16px] border border-[#121F18]/[0.07] bg-[#FAFBF9] py-8 text-[12.5px] text-[#7C8C83]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#1B4332]" />
                    <span>단골 멤버 목록을 정리하고 있어요...</span>
                  </div>
                ) : pastAttendees.length === 0 ? (
                  <div
                    data-testid="alimtalk-reinvite-empty"
                    className="rounded-[16px] border border-dashed border-[#121F18]/[0.12] bg-[#FAFBF9] px-5 py-7 text-center"
                  >
                    <Users className="mx-auto h-5 w-5 text-[#7C8C83]" />
                    <p className="mt-2.5 text-[12.5px] font-semibold leading-relaxed text-[#53635A] break-keep">
                      아직 이전 세션 참여 기록이 없어요. 첫 세션을 마치면 다음 세션부터 단골 멤버에게 바로 초대장을 보낼 수 있어요.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 rounded-[16px] border border-[#121F18]/[0.08] bg-[#FAFBF9] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                      <span className="font-semibold tabular-nums text-[#53635A]">
                        카카오 초대{" "}
                        <strong className="font-bold text-[#1B4332]">
                          {reinviteAlimtalkCount}명
                        </strong>
                        {reinviteEmailFallbackCount > 0 && (
                          <>
                            {" "}
                            · 이메일 폴백{" "}
                            <strong className="font-bold text-[#53635A]">
                              {reinviteEmailFallbackCount}명
                            </strong>
                          </>
                        )}
                      </span>
                      <button
                        type="button"
                        data-testid="alimtalk-reinvite-toggle-all"
                        onClick={() => {
                          setConfirmOpen(false);
                          setSelectedPastUserIds(
                            selectedPastUserIds.length === pastAttendees.length
                              ? []
                              : pastAttendees.map((p) => p.userId)
                          );
                        }}
                        className="font-bold text-[#1B4332] hover:underline"
                      >
                        {selectedPastUserIds.length === pastAttendees.length
                          ? "전체 해제"
                          : "전체 선택"}
                      </button>
                    </div>

                    <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pt-0.5">
                      {pastAttendees.map((member) => {
                        const selected = selectedPastUserIds.includes(member.userId);
                        return (
                          <button
                            key={member.userId}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleSelectedPastUser(member.userId)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] transition-colors ${
                              selected
                                ? "border-[#1B4332] bg-[#EEF4F0] font-bold text-[#1B4332]"
                                : "border-[#121F18]/[0.09] bg-white font-medium text-[#7C8C83] hover:border-[#1B4332]/30"
                            }`}
                          >
                            <Check
                              className={`h-3 w-3 ${
                                selected ? "text-[#1B4332]" : "opacity-30"
                              }`}
                            />
                            <span>{member.name}</span>
                            <span
                              className={`rounded-full px-1.5 py-0.5 font-grotesk text-[10px] font-bold tabular-nums ${
                                member.visitCount >= 2
                                  ? "bg-white/80 text-[#1B4332]"
                                  : "bg-[#EEF2EF] text-[#53635A]"
                              }`}
                            >
                              {member.visitCount >= 2
                                ? `단골 ${member.visitCount}회`
                                : "1회"}
                            </span>
                            {!member.hasPhone && (
                              <span className="text-[10px] font-medium text-[#7C8C83]">
                                이메일·예약제외
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Host Invitation Message */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="alimtalk-reinvite-message"
                    className="font-display text-[13px] font-extrabold text-[#121F18]"
                  >
                    호스트 초대 한마디 (최대 200자)
                  </label>
                  <span className="font-grotesk text-[11.5px] tabular-nums text-[#7C8C83]">
                    {reinviteMessage.length} / 200자
                  </span>
                </div>
                <textarea
                  id="alimtalk-reinvite-message"
                  data-testid="alimtalk-reinvite-message"
                  rows={3}
                  maxLength={200}
                  value={reinviteMessage}
                  onChange={(e) => {
                    setReinviteMessage(e.target.value);
                    setConfirmOpen(false);
                  }}
                  placeholder="예: 이번 주 토요일 한강 10K 이지런 새 세션을 열었어요! 지난번 함께 달려 즐거웠는데, 이번 주말에도 가볍게 같이 달려요 :)"
                  className="w-full rounded-[14px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 py-3 text-[13px] leading-relaxed text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                />
              </div>
            </>
          ) : (
            <>
              {/* Step 1: Direct Dispatch 2 Symmetric Cards + Collapsible Auto Resend */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <p
                    data-testid="alimtalk-step-type"
                    className="font-display text-[13.5px] font-extrabold text-[#121F18]"
                  >
                    1. 호스트가 직접 보내는 알림
                  </p>
                  <span className="rounded-full bg-[#EEF2EF] px-2 py-0.5 text-[10.5px] font-bold text-[#53635A]">
                    직접 발송
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {DIRECT_EVENT_CARDS.map((card) => {
                    const active = eventType === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        aria-pressed={active}
                        data-testid={`alimtalk-type-${card.id}`}
                        onClick={() => handleSelectEventType(card.id)}
                        className={`relative rounded-[16px] border p-3.5 text-left transition-all sm:p-4 ${
                          active
                            ? "border-[#1B4332] bg-[#EEF4F0] text-[#121F18]"
                            : "border-[#121F18]/[0.09] bg-[#FAFBF9] text-[#121F18] hover:border-[#1B4332]/35 hover:bg-white"
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute right-3 top-3 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#1B4332] text-[#FAFBF9]"
                          >
                            <Check className="h-3 w-3" strokeWidth={2.5} />
                          </span>
                        )}
                        <p
                          className={`pr-5 text-[13.5px] font-extrabold tracking-[-0.02em] sm:text-[14px] ${
                            active ? "text-[#1B4332]" : "text-[#121F18]"
                          }`}
                        >
                          {card.label}
                        </p>
                        <p className="mt-1 text-[11.5px] leading-snug text-[#53635A] break-keep">
                          {card.shortDesc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Collapsible Auto Notification Resend Drawer */}
                <div className="space-y-2">
                  <button
                    type="button"
                    aria-expanded={resendDrawerOpen}
                    data-testid="alimtalk-auto-resend-toggle"
                    onClick={() => setResendDrawerOpen((v) => !v)}
                    className={`flex w-full items-center justify-between gap-2 rounded-[12px] border border-dashed px-3 py-2 text-left text-[12px] font-semibold transition-colors ${
                      selectedIsAutoResend
                        ? "border-[#1B4332]/45 bg-[#EEF4F0]/60 text-[#1B4332]"
                        : "border-[#121F18]/[0.14] bg-[#FAFBF9] text-[#53635A] hover:border-[#1B4332]/35 hover:text-[#121F18]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span>자동 알림 다시 보내기</span>
                      {selectedIsAutoResend && (
                        <span className="truncate rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-[#1B4332]">
                          {COMPOSER_ACTION_LABELS[eventType]} 선택됨
                        </span>
                      )}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                        resendDrawerOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {resendDrawerOpen && (
                    <div
                      data-testid="alimtalk-auto-resend-drawer"
                      className="space-y-2 rounded-[14px] border border-[#121F18]/[0.07] bg-[#FAFBF9] p-3"
                    >
                      <div className="flex flex-wrap gap-1.5">
                        {AUTO_RESEND_CHIPS.map((chip) => {
                          const active = eventType === chip.id;
                          return (
                            <button
                              key={chip.id}
                              type="button"
                              aria-pressed={active}
                              data-testid={`alimtalk-type-${chip.id}`}
                              onClick={() => handleSelectEventType(chip.id)}
                              className={`rounded-full border px-3 py-1.5 text-[12px] transition-colors ${
                                active
                                  ? "border-[#1B4332] bg-[#EEF4F0] font-bold text-[#1B4332]"
                                  : "border-[#121F18]/[0.10] bg-white font-semibold text-[#53635A] hover:border-[#1B4332]/35 hover:text-[#121F18]"
                              }`}
                            >
                              {chip.chipLabel}
                            </button>
                          );
                        })}
                      </div>

                      {selectedIsAutoResend && (
                        <p
                          data-testid="alimtalk-auto-resend-notice"
                          className="text-[11.5px] font-medium text-[#53635A] break-keep"
                        >
                          이미 자동 발송되는 알림입니다. 못 받은 참가자에게 다시 보낼 때만 사용해 주세요.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2: Notice Content (host_notice only) */}
              {eventType === "host_notice" && (
                <div className="space-y-2.5 border-t border-[#121F18]/[0.06] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="alimtalk-custom-message"
                      data-testid="alimtalk-step-content"
                      className="font-display text-[13px] font-extrabold text-[#121F18]"
                    >
                      2. 공지 내용
                    </label>

                    <div className="flex items-center gap-2">
                      {hasPinnedAnnouncement && (
                        <button
                          type="button"
                          data-testid="alimtalk-load-pinned-btn"
                          onClick={() =>
                            setCustomMessage(pinnedAnnouncement!.trim())
                          }
                          className="rounded-full border border-[#1B4332]/20 bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332] transition-colors hover:border-[#1B4332]/45"
                        >
                          고정 공지 불러오기
                        </button>
                      )}
                      <span className="font-grotesk text-[11.5px] tabular-nums text-[#7C8C83]">
                        {customMessage.length} / 300자
                      </span>
                    </div>
                  </div>

                  <textarea
                    id="alimtalk-custom-message"
                    rows={3}
                    maxLength={300}
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    placeholder="참가자에게 전달할 현장 진행 안내를 입력해 주세요"
                    className="w-full rounded-[14px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 py-3 text-[13px] leading-relaxed text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                  />

                  {onSyncAnnouncement && (
                    <label className="inline-flex cursor-pointer items-center gap-2 pt-0.5 text-[12px] font-semibold text-[#53635A]">
                      <input
                        type="checkbox"
                        data-testid="alimtalk-sync-pinned-checkbox"
                        checked={syncPinned}
                        onChange={(e) => setSyncPinned(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#1B4332]"
                      />
                      <span>초대장 상단 고정 공지에도 함께 반영</span>
                    </label>
                  )}
                </div>
              )}

              {/* Step 2: Host Closing Message (post_session_recap only) */}
              {eventType === "post_session_recap" && (
                <div className="space-y-2.5 border-t border-[#121F18]/[0.06] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="alimtalk-recap-message"
                      data-testid="alimtalk-step-recap"
                      className="font-display text-[13px] font-extrabold text-[#121F18]"
                    >
                      2. 마무리 한마디
                    </label>

                    <span className="font-grotesk text-[11.5px] tabular-nums text-[#7C8C83]">
                      {recapMessage.length} / 300자
                    </span>
                  </div>

                  <textarea
                    id="alimtalk-recap-message"
                    data-testid="alimtalk-recap-message"
                    rows={3}
                    maxLength={300}
                    value={recapMessage}
                    onChange={(e) => {
                      setRecapMessage(e.target.value);
                      setConfirmOpen(false);
                    }}
                    placeholder="오늘 함께해 주셔서 감사합니다! 공유 포토 앨범에서 사진 저장하고 짧은 한줄평도 남겨주세요 :)"
                    className="w-full rounded-[14px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 py-3 text-[13px] leading-relaxed text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                  />
                </div>
              )}

              {/* Step 2 or 3: Target Audience */}
              <div className="space-y-2.5 border-t border-[#121F18]/[0.06] pt-4">
                <p
                  data-testid="alimtalk-step-audience"
                  className="font-display text-[13px] font-extrabold text-[#121F18]"
                >
                  {audienceStepNumber}. 받을 사람
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      {
                        id: "confirmed",
                        label: `확정 · 출석 ${confirmedRegs.length}`,
                      },
                      {
                        id: "pending",
                        label: `승인 대기 ${pendingRegs.length}`,
                      },
                      { id: "all", label: `전체 ${activeRegs.length}` },
                      { id: "selected", label: "직접 선택" },
                    ] as Array<{ id: ComposerAudience; label: string }>
                  ).map((chip) => {
                    const active = audience === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        aria-pressed={active}
                        data-testid={`alimtalk-audience-${chip.id}`}
                        onClick={() => {
                          setAudience(chip.id);
                          setConfirmOpen(false);
                        }}
                        className={`rounded-full border px-3 py-1.5 text-[12px] tabular-nums transition-colors ${
                          active
                            ? "border-[#1B4332] bg-[#EEF4F0] font-bold text-[#1B4332]"
                            : "border-[#121F18]/[0.10] bg-white font-semibold text-[#53635A] hover:border-[#1B4332]/35 hover:text-[#121F18]"
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>

                <p
                  data-testid="alimtalk-audience-summary"
                  className="text-[12px] font-medium tabular-nums text-[#53635A]"
                >
                  총{" "}
                  <strong className="font-extrabold text-[#121F18]">
                    {targetRegs.length}명
                  </strong>{" "}
                  발송 예정 · 알림톡{" "}
                  <strong className="font-bold text-[#1B4332]">
                    {alimtalkEligibleCount}명
                  </strong>{" "}
                  · 이메일{" "}
                  <strong className="font-bold text-[#53635A]">
                    {emailFallbackCount}명
                  </strong>
                </p>

                {audience === "selected" && (
                  <div className="overflow-hidden rounded-[14px] border border-[#121F18]/[0.08] bg-white">
                    <div className="flex items-center justify-between border-b border-[#121F18]/[0.06] bg-[#FAFBF9] px-3.5 py-2 text-[11.5px]">
                      <span className="font-semibold tabular-nums text-[#53635A]">
                        {selectedIds.length}/{activeRegs.length}명 선택됨
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIds(
                            selectedIds.length === activeRegs.length
                              ? []
                              : activeRegs.map((r) => r.id)
                          )
                        }
                        className="font-bold text-[#1B4332] hover:underline"
                      >
                        {selectedIds.length === activeRegs.length
                          ? "전체 해제"
                          : "전체 선택"}
                      </button>
                    </div>
                    {activeRegs.length === 0 ? (
                      <p className="p-4 text-center text-[12px] text-[#7C8C83]">
                        선택 가능한 신청자가 없습니다.
                      </p>
                    ) : (
                      <div className="max-h-56 divide-y divide-[#121F18]/[0.06] overflow-y-auto">
                        {activeRegs.map((reg) => {
                          const checked = selectedIds.includes(reg.id);
                          const hasPhone = isValidKrPhone(reg.emergencyContact);
                          const masked = maskPhoneDisplay(reg.emergencyContact);
                          return (
                            <label
                              key={reg.id}
                              className="flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-[12.5px] transition-colors hover:bg-[#FAFBF9]"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleSelectedReg(reg.id)}
                                  className="h-4 w-4 rounded accent-[#1B4332]"
                                />
                                <span className="truncate font-bold text-[#121F18]">
                                  {reg.applicantName}
                                </span>
                                <span className="text-[11px] text-[#7C8C83]">
                                  {reg.status === "confirmed" ||
                                  reg.status === "attended"
                                    ? "확정"
                                    : "대기"}
                                </span>
                              </div>
                              {hasPhone ? (
                                <span className="shrink-0 rounded-full bg-[#EEF4F0] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-[#1B4332]">
                                  알림톡 {masked}
                                </span>
                              ) : (
                                <span className="shrink-0 rounded-full bg-[#EEF2EF] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#53635A]">
                                  이메일
                                </span>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Send Timing: Elevated White Segmented Toggle + Night Policy */}
          <div className="space-y-2.5 border-t border-[#121F18]/[0.06] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12.5px] font-bold text-[#121F18]">
                발송 시점
              </span>
              <div
                role="radiogroup"
                aria-label="발송 시점 선택"
                className="inline-flex rounded-full bg-[#EEF2EF] p-0.5"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={sendMode === "now"}
                  data-testid="alimtalk-mode-now"
                  onClick={() => handleSelectSendMode("now")}
                  className={`rounded-full px-3 py-1 text-[11.5px] transition-all ${
                    sendMode === "now"
                      ? "bg-white font-bold text-[#121F18] shadow-xs"
                      : "font-semibold text-[#53635A] hover:text-[#121F18]"
                  }`}
                >
                  즉시 발송
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={sendMode === "schedule"}
                  data-testid="alimtalk-mode-schedule"
                  onClick={() => handleSelectSendMode("schedule")}
                  className={`rounded-full px-3 py-1 text-[11.5px] transition-all ${
                    sendMode === "schedule"
                      ? "bg-white font-bold text-[#121F18] shadow-xs"
                      : "font-semibold text-[#53635A] hover:text-[#121F18]"
                  }`}
                >
                  예약 발송
                </button>
              </div>
            </div>

            {sendMode === "schedule" && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    aria-label="예약 날짜"
                    data-testid="alimtalk-schedule-date"
                    value={scheduleDate}
                    onChange={(e) => {
                      setScheduleDate(e.target.value);
                      setConfirmOpen(false);
                    }}
                    className="h-10 w-full min-w-0 rounded-[11px] border border-[#121F18]/[0.10] bg-[#F7F9F7] px-3 text-[13px] font-medium text-[#121F18] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                  />
                  <input
                    type="time"
                    aria-label="예약 시간"
                    data-testid="alimtalk-schedule-time"
                    value={scheduleTime}
                    onChange={(e) => {
                      setScheduleTime(e.target.value);
                      setConfirmOpen(false);
                    }}
                    className="h-10 w-full min-w-0 rounded-[11px] border border-[#121F18]/[0.10] bg-[#F7F9F7] px-3 text-[13px] font-medium text-[#121F18] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                  />
                </div>

                {scheduleValidationError ? (
                  <p
                    data-testid="alimtalk-schedule-error"
                    className="text-[11.5px] font-medium text-[#B84A32]"
                  >
                    {scheduleValidationError}
                  </p>
                ) : !scheduleDate || !scheduleTime ? (
                  <p className="text-[11.5px] text-[#7C8C83]">
                    원하시는 예약 날짜와 시간을 직접 선택해 주세요.
                  </p>
                ) : effectiveAlimtalkCount === 0 ? (
                  <p className="text-[11.5px] text-[#7C8C83]">
                    예약 발송은 휴대폰 번호가 등록된 참가자에게만 지원됩니다.
                  </p>
                ) : reinviteScheduleBlockedByTpl ? (
                  <p className="text-[11.5px] text-[#7C8C83]">
                    SOLAPI_TPL_REINVITE 브랜드 템플릿 연동 후 예약 발송이 활성화됩니다.
                  </p>
                ) : null}
              </div>
            )}

            {isSelectedBrandTemplate &&
              (nightImmediateBlocked ? (
                <div
                  data-testid="alimtalk-night-block-banner"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#B84A32]/20 bg-[#FDF2EF] px-3.5 py-2.5"
                >
                  <p className="text-[12px] font-medium text-[#8C3522] break-keep">
                    야간 시간대(20:50~08:00)에는 브랜드 메시지 즉시 발송이 제한됩니다. 원하시는 시간으로 예약 발송해 주세요.
                  </p>
                  <button
                    type="button"
                    data-testid="alimtalk-switch-schedule-btn"
                    onClick={() => handleSelectSendMode("schedule")}
                    className="shrink-0 rounded-full border border-[#1B4332]/30 bg-white px-3 py-1.5 text-[11.5px] font-bold text-[#1B4332] transition-colors hover:bg-[#EEF4F0]"
                  >
                    예약 발송으로 전환
                  </button>
                </div>
              ) : (
                <p
                  data-testid="alimtalk-night-policy-note"
                  className="text-[11.5px] text-[#7C8C83]"
                >
                  브랜드 메시지는 카카오 정책상 20:50 ~ 다음 날 08:00 야간 발송이 제한됩니다.
                </p>
              ))}
          </div>

          {/* Mobile-Only Collapsible Preview Bar (Directly above Primary CTA) */}
          <div className="space-y-2.5 lg:hidden">
            <button
              type="button"
              aria-expanded={mobilePreviewOpen}
              data-testid="alimtalk-mobile-preview-toggle"
              onClick={() => setMobilePreviewOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 rounded-[12px] bg-[#EBF1ED] px-3.5 py-2.5 text-[12px] font-bold text-[#1B4332] transition-colors hover:bg-[#E1ECE5]"
            >
              <span>
                {mobilePreviewOpen
                  ? "카카오톡 미리보기 접기"
                  : "카카오톡 미리보기 펼쳐보기"}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform ${
                  mobilePreviewOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {mobilePreviewOpen && (
              <div
                data-testid="alimtalk-mobile-preview-body"
                className="space-y-2.5 rounded-[18px] bg-[#EBF1ED] p-3.5"
              >
                {renderKakaoBubble(false)}
                <p className="text-center text-[11px] font-medium text-[#53635A]">
                  휴대폰 미등록자는 이메일로 자동 발송돼요
                </p>
              </div>
            )}
          </div>

          {/* SINGLE PRIMARY DEEP PINE CTA + Quota Shortage + 2-Step Confirmation */}
          <div className="space-y-2.5 pt-0.5">
            {quotaShortage && quota && (
              <div
                data-testid="alimtalk-quota-shortage-banner"
                className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#B84A32]/25 bg-[#FDF2EF] px-3.5 py-2.5 text-[12px]"
              >
                <p className="font-semibold text-[#8C3522] break-keep">
                  남은 알림톡({quota.remaining}건)이 발송 대상({requiredAlimtalk}명)보다 부족해요
                </p>
                <Link
                  href="/pricing"
                  className="shrink-0 rounded-full border border-[#B84A32]/30 bg-white px-3 py-1 text-[11.5px] font-bold text-[#B84A32] transition-colors hover:bg-[#FDF2EF]"
                >
                  요금제 보기 →
                </Link>
              </div>
            )}

            {!confirmOpen ? (
              <div className="space-y-2">
                {!isStatusLoading && quota && (
                  <p
                    data-testid="alimtalk-cta-deduction-line"
                    className="text-center text-[11.5px] font-medium tabular-nums text-[#53635A]"
                  >
                    발송 시 예상 차감:{" "}
                    <strong className="font-bold text-[#1B4332]">
                      {requiredAlimtalk}건
                    </strong>{" "}
                    (잔여 {quota.remaining}건)
                  </p>
                )}
                <button
                  type="button"
                  data-testid="alimtalk-send-trigger"
                  disabled={!canSend}
                  onClick={() => setConfirmOpen(true)}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] text-[14px] font-bold tabular-nums text-[#FAFBF9] shadow-[0_12px_26px_-14px_rgba(27,67,50,0.65)] transition-colors hover:bg-[#245741] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {sendMode === "schedule" ? (
                    <>
                      <Clock className="h-4 w-4" />
                      {scheduleShortLabel
                        ? `${scheduleShortLabel}에 ${effectiveAlimtalkCount}명에게 예약하기`
                        : `${effectiveAlimtalkCount}명에게 예약하기`}
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      {isReinviteMode
                        ? `${effectiveTargetCount}명에게 초대장 보내기`
                        : `${effectiveTargetCount}명에게 ${activeActionLabel} 보내기`}
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-3 rounded-[16px] border border-[#1B4332]/25 bg-[#F3F7F4] p-4">
                <div className="flex items-start gap-2 text-[12.5px] text-[#121F18]">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
                  <div className="space-y-1 leading-relaxed break-keep">
                    {sendMode === "schedule" ? (
                      <p>
                        <strong className="font-bold">
                          {scheduleShortLabel}에 {effectiveAlimtalkCount}명에게 &ldquo;
                          {activeActionLabel}&rdquo;
                        </strong>
                        을(를) 예약할까요? 지정된 시각에 카카오톡으로 자동 발송됩니다.
                      </p>
                    ) : (
                      <p>
                        <strong className="font-bold">
                          {effectiveTargetCount}명에게 &ldquo;{activeActionLabel}&rdquo;
                        </strong>
                        을(를) 즉시 발송할까요? 발송 후에는 취소할 수 없습니다.
                      </p>
                    )}
                    {quota && (
                      <p
                        data-testid="alimtalk-deduction-preview"
                        className="text-[11.5px] font-medium tabular-nums text-[#53635A]"
                      >
                        발송 성공 시 알림톡{" "}
                        <strong className="font-bold text-[#1B4332]">
                          {requiredAlimtalk}건
                        </strong>
                        이 차감됩니다 (발송 후 잔여 {afterRemaining}건 · 실패 및 번호 미등록 건은 차감되지 않음)
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => setConfirmOpen(false)}
                    className="h-9 rounded-full border border-[#121F18]/[0.12] bg-white px-4 text-[12px] font-semibold text-[#53635A] hover:text-[#121F18]"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    data-testid="alimtalk-confirm-send-btn"
                    disabled={sending}
                    onClick={() => void handleDispatch()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1B4332] px-4 text-[12px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-60"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    {sending
                      ? sendMode === "schedule"
                        ? "예약 중..."
                        : "발송 중..."
                      : sendMode === "schedule"
                        ? "예약 확정"
                        : "지금 발송 확정"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 4. DESKTOP STICKY REAL-TIME PREVIEW (Single Sage Canvas, No Duplicate Header) */}
        <div className="hidden min-w-0 lg:col-span-5 lg:block">
          <div className="sticky top-20">
            <div
              data-testid="alimtalk-preview-frame"
              className="space-y-3 rounded-[22px] border border-[#121F18]/[0.06] bg-[#EBF1ED] p-4"
            >
              <div className="flex items-center justify-between gap-2 px-0.5 text-[11.5px]">
                <span className="font-bold text-[#1B4332]">실시간 미리보기</span>
                <span className="font-medium text-[#53635A]">
                  발송 성공 건만 차감
                </span>
              </div>

              {renderKakaoBubble(true)}

              <p className="text-center text-[11px] font-medium text-[#53635A]">
                휴대폰 미등록자는 이메일로 자동 발송돼요
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5. RECENT NOTIFICATION LOGS (Diet Badges + Auto/Direct Tag) */}
      <div className="space-y-3 rounded-[20px] border border-[#121F18]/[0.08] bg-white p-4 shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)] sm:p-5">
        <div className="flex items-center justify-between">
          <h3 className="inline-flex items-center gap-1.5 font-display text-[14.5px] font-extrabold text-[#121F18]">
            <Bell className="h-4 w-4 text-[#1B4332]" />
            최근 발송 이력 ({logs.length})
          </h3>
          <span className="font-grotesk text-[11px] font-semibold text-[#7C8C83]">
            최근 20건
          </span>
        </div>

        {loadingLogs && logs.length === 0 ? (
          <p className="py-4 text-center text-[12.5px] text-[#7C8C83]">
            발송 이력을 불러오는 중...
          </p>
        ) : logs.length === 0 ? (
          <p
            data-testid="alimtalk-logs-empty"
            className="rounded-[14px] border border-dashed border-[#121F18]/[0.12] bg-[#FAFBF9] py-6 text-center text-[12.5px] text-[#7C8C83]"
          >
            아직 발송한 알림이 없어요.
          </p>
        ) : (
          <div className="divide-y divide-[#121F18]/[0.06] overflow-hidden rounded-[14px] border border-[#121F18]/[0.08] bg-white">
            {logs.map((log) => {
              const reserveMatch = log.subject.match(/^\[예약\s+([^\]]+)\]/);
              const isScheduledLog = Boolean(reserveMatch);
              const reservedAtText = reserveMatch?.[1] || "";
              const isAuto = AUTO_LOG_EVENT_SET.has(log.eventType);
              const eventLabel =
                EVENT_TYPE_LABELS[log.eventType] || log.eventType;
              const statusText =
                log.status === "sent"
                  ? isScheduledLog
                    ? "예약 접수"
                    : "발송 완료"
                  : log.status === "skipped_no_key"
                    ? "기록 완료"
                    : "발송 실패";
              const statusClass =
                log.status === "sent"
                  ? "font-bold text-[#1B4332]"
                  : log.status === "skipped_no_key"
                    ? "font-semibold text-[#53635A]"
                    : "font-bold text-[#B84A32]";
              const channelLabel =
                log.channel === "alimtalk" ? "알림톡" : "이메일";

              return (
                <div
                  key={log.id}
                  title={log.errorMessage || undefined}
                  className="px-3.5 py-2.5 text-[12px]"
                >
                  {/* Desktop 4-Column Row */}
                  <div className="hidden grid-cols-12 items-center gap-2 sm:grid">
                    <span className="col-span-2 inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#7C8C83]">
                      <Clock className="h-3 w-3 shrink-0" />
                      {formatLogTime(log.createdAt)}
                    </span>

                    <div className="col-span-4 flex min-w-0 items-center gap-1.5">
                      <span className="truncate font-bold text-[#121F18]">
                        {eventLabel}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          isAuto
                            ? "bg-[#EEF4F0] text-[#1B4332]"
                            : "bg-[#EEF2EF] text-[#53635A]"
                        }`}
                      >
                        {isAuto ? "자동" : "직접"}
                      </span>
                      {isScheduledLog && (
                        <span className="shrink-0 font-mono text-[10.5px] font-semibold tabular-nums text-[#1B4332]">
                          {reservedAtText}
                        </span>
                      )}
                    </div>

                    <div className="col-span-4 flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-[#53635A]">
                        {log.recipientName}
                        {log.recipientContact && log.recipientContact !== "-"
                          ? ` (${log.recipientContact})`
                          : ""}
                      </span>
                      <span className="shrink-0 rounded-full bg-[#F4F6F4] px-2 py-0.5 text-[10px] font-semibold text-[#53635A]">
                        {channelLabel}
                      </span>
                    </div>

                    <span className={`col-span-2 text-right text-[11.5px] ${statusClass}`}>
                      {statusText}
                    </span>
                  </div>

                  {/* Mobile 2-Line Compact Row */}
                  <div className="space-y-1 sm:hidden">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate font-bold text-[#121F18]">
                          {eventLabel}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                            isAuto
                              ? "bg-[#EEF4F0] text-[#1B4332]"
                              : "bg-[#EEF2EF] text-[#53635A]"
                          }`}
                        >
                          {isAuto ? "자동" : "직접"}
                        </span>
                      </div>
                      <span className={`shrink-0 text-[11.5px] ${statusClass}`}>
                        {statusText}
                      </span>
                    </div>
                    <p className="truncate text-[11px] tabular-nums text-[#7C8C83]">
                      {formatLogTime(log.createdAt)} · {log.recipientName}
                      {log.recipientContact && log.recipientContact !== "-"
                        ? ` (${log.recipientContact})`
                        : ""}{" "}
                      · {channelLabel}
                      {isScheduledLog ? ` · 예약 ${reservedAtText}` : ""}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function AlimtalkComposerModal({
  session,
  registrations,
  pinnedAnnouncement,
  onSyncAnnouncement,
  initialEventType,
  onClose,
}: AlimtalkCenterPanelProps & { onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="카카오톡 알림톡 발송 센터"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121F18]/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-[920px] space-y-5 overflow-y-auto rounded-[24px] border border-[#121F18]/[0.10] bg-[#FAFBF9] p-5 shadow-[0_28px_64px_-20px_rgba(18,31,24,0.38)] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#121F18]/[0.07] pb-3.5">
          <div>
            <p className="inline-flex items-center gap-1.5 font-jakarta text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#1B4332]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#1B4332]"
                aria-hidden="true"
              />
              HOST ALIMTALK CENTER
            </p>
            <h2 className="mt-1 font-display text-[19px] font-extrabold text-[#121F18]">
              카카오톡 알림톡 발송 센터
            </h2>
          </div>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#121F18]/[0.10] bg-white text-[#53635A] transition-colors hover:border-[#1B4332]/40 hover:text-[#121F18]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <AlimtalkCenterPanel
          session={session}
          registrations={registrations}
          pinnedAnnouncement={pinnedAnnouncement}
          onSyncAnnouncement={onSyncAnnouncement}
          initialEventType={initialEventType}
        />
      </div>
    </div>
  );
}
