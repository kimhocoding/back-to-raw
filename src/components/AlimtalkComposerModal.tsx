"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  Check,
  Clock,
  Loader2,
  Mail,
  Megaphone,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldAlert,
  Smartphone,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { formatSessionDate, getEffectiveSessionStart } from "@/lib/format";
import { RegistrationItem, SessionItem } from "@/lib/types";

type ComposerEventType =
  | "host_notice"
  | "dday_reminder"
  | "registration_confirmed"
  | "registration_pending";

type ComposerAudience = "confirmed" | "pending" | "all" | "selected";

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

const EVENT_CARDS: Array<{
  id: ComposerEventType;
  label: string;
  shortDesc: string;
  envHint: string;
}> = [
  {
    id: "host_notice",
    label: "호스트 현장 공지",
    shortDesc: "우천·집결 변경·준비물 등 자유 공지 발송",
    envHint: "SOLAPI_TPL_NOTICE",
  },
  {
    id: "dday_reminder",
    label: "D-Day 리마인더",
    shortDesc: "일시·집결지·체크인 코드 자동 안내",
    envHint: "SOLAPI_TPL_REMINDER",
  },
  {
    id: "registration_confirmed",
    label: "확정 · 오픈채팅 재안내",
    shortDesc: "참여 확정 및 체크인 패스·링크 재발송",
    envHint: "SOLAPI_TPL_CONFIRMED",
  },
  {
    id: "registration_pending",
    label: "승인 · 입금 확인 안내",
    shortDesc: "대기 신청자에게 입금·승인 절차 안내",
    envHint: "SOLAPI_TPL_PENDING",
  },
];

const NOTICE_PRESETS: Array<{ label: string; text: string }> = [
  {
    label: "우천 안내",
    text: "우천 예보로 인해 가벼운 방수 윈드브레이커와 여벌 양말을 권장합니다. 정상 진행되며 변경 시 2시간 전 재공지드리겠습니다.",
  },
  {
    label: "집결지 변경",
    text: "현장 혼잡으로 집결 위치를 인근 출구 앞 공터로 소폭 이동했습니다. 시작 10분 전까지 도착해 체크인 코드를 보여주세요.",
  },
  {
    label: "준비물 안내",
    text: "개인 물통(500ml), 편한 러닝화, 여벌 상의를 꼭 챙겨주세요. 현장 짐 보관은 집결지 스태프에게 맡기실 수 있습니다.",
  },
];

const EVENT_TYPE_LABELS: Record<string, string> = {
  host_notice: "현장 공지",
  dday_reminder: "D-Day 리마인더",
  registration_confirmed: "참여 확정",
  registration_pending: "접수·대기 안내",
  status_approved: "승인 완료",
  status_cancelled: "취소 안내",
  host_new_applicant: "신규 신청 알림",
};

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

export interface AlimtalkCenterPanelProps {
  session: SessionItem;
  registrations: RegistrationItem[];
}

export function AlimtalkCenterPanel({
  session,
  registrations,
}: AlimtalkCenterPanelProps) {
  const { isLiveMode, showToast } = useApp();

  const [eventType, setEventType] = useState<ComposerEventType>("host_notice");
  const [audience, setAudience] = useState<ComposerAudience>("confirmed");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customMessage, setCustomMessage] = useState(
    session.hostAnnouncement || ""
  );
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
          },
        }
  );
  const [logs, setLogs] = useState<NotificationLogRow[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(isLiveMode);
  const [batchesLast24h, setBatchesLast24h] = useState(0);
  const [maxBatchesPer24h, setMaxBatchesPer24h] = useState(5);

  const loadStatusAndLogs = useCallback(async () => {
    if (!isLiveMode) return;

    setLoadingLogs(true);
    try {
      const [statusRes, logsRes] = await Promise.all([
        fetch("/api/notifications/status"),
        fetch(`/api/notifications/send?sessionId=${encodeURIComponent(session.id)}`),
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
          });
        }
      }
      if (logsRes.ok) {
        const lJson = (await logsRes.json()) as {
          ok: boolean;
          logs?: NotificationLogRow[];
          batchesLast24h?: number;
          maxBatchesPer24h?: number;
        };
        if (lJson.ok) {
          setLogs(lJson.logs ?? []);
          setBatchesLast24h(lJson.batchesLast24h ?? 0);
          setMaxBatchesPer24h(lJson.maxBatchesPer24h ?? 5);
        }
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingLogs(false);
    }
  }, [isLiveMode, session.id]);

  useEffect(() => {
    if (!isLiveMode) return;
    let cancelled = false;

    const run = async () => {
      try {
        const [statusRes, logsRes] = await Promise.all([
          fetch("/api/notifications/status"),
          fetch(`/api/notifications/send?sessionId=${encodeURIComponent(session.id)}`),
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
            });
          }
        }
        if (logsRes.ok) {
          const lJson = (await logsRes.json()) as {
            ok: boolean;
            logs?: NotificationLogRow[];
            batchesLast24h?: number;
            maxBatchesPer24h?: number;
          };
          if (!cancelled && lJson.ok) {
            setLogs(lJson.logs ?? []);
            setBatchesLast24h(lJson.batchesLast24h ?? 0);
            setMaxBatchesPer24h(lJson.maxBatchesPer24h ?? 5);
          }
        }
      } catch {
        // ignore transient network errors
      } finally {
        if (!cancelled) setLoadingLogs(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [isLiveMode, session.id]);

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

  const selectedTemplateReady = Boolean(
    status?.solapiReady && status.templates[eventType]
  );
  const activeEventCard = EVENT_CARDS.find((c) => c.id === eventType)!;

  const effectiveStart = getEffectiveSessionStart(session);
  const dateLabel = formatSessionDate(effectiveStart);
  const venueLabel = session.region
    ? `${session.locationName} (${session.region})`
    : session.locationName;

  const sampleReg = targetRegs[0] ?? activeRegs[0];
  const sampleName = sampleReg?.applicantName || "김러너";
  const sampleCode = sampleReg?.checkinCode || "RAW-7K2M";

  const previewBody = useMemo(() => {
    if (eventType === "host_notice") {
      const msg =
        customMessage.trim() ||
        "여기에 입력한 현장 공지가 그대로 카카오톡 알림톡으로 발송됩니다.";
      return `[Back to Raw] 호스트 현장 공지\n\n${sampleName}님, 참여 예정인 세션에 새로운 공지가 도착했습니다.\n\n■ 세션: ${session.title}\n■ 일시: ${dateLabel}\n■ 집결지: ${venueLabel}\n\n[공지 내용]\n${msg}`;
    }
    if (eventType === "dday_reminder") {
      return `[Back to Raw] 곧 시작합니다!\n\n${sampleName}님, 오늘 세션 시작이 다가왔습니다. 집결지와 체크인 코드를 확인해 주세요.\n\n■ 세션: ${session.title}\n■ 일시: ${dateLabel}\n■ 집결지: ${venueLabel}\n■ 체크인 코드: ${sampleCode}`;
    }
    if (eventType === "registration_confirmed") {
      return `[Back to Raw] 참여 확정 안내\n\n${sampleName}님, 세션 참여가 확정되었습니다. 현장 도착 시 체크인 코드를 보여주세요.\n\n■ 세션: ${session.title}\n■ 일시: ${dateLabel}\n■ 집결지: ${venueLabel}\n■ 체크인 코드: ${sampleCode}`;
    }
    return `[Back to Raw] 신청 접수 · 확인 안내\n\n${sampleName}님, 세션 신청이 접수되었습니다. 승인 또는 입금 확인이 완료되면 오픈채팅과 체크인 패스가 즉시 열립니다.\n\n■ 세션: ${session.title}\n■ 일시: ${dateLabel}\n■ 집결지: ${venueLabel}`;
  }, [
    eventType,
    customMessage,
    sampleName,
    session.title,
    dateLabel,
    venueLabel,
    sampleCode,
  ]);

  const toggleSelectedReg = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const canSend =
    targetRegs.length > 0 &&
    (eventType !== "host_notice" || customMessage.trim().length > 0) &&
    !sending;

  const handleDispatch = async () => {
    if (!canSend) return;
    setSending(true);
    try {
      if (!isLiveMode) {
        showToast(
          `[데모] ${targetRegs.length}명에게 ${activeEventCard.label} 알림 발송을 시뮬레이션했습니다.`,
          "volt"
        );
        setConfirmOpen(false);
        return;
      }

      const res = await fetch("/api/notifications/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType,
          sessionId: session.id,
          audience,
          registrationIds: audience === "selected" ? selectedIds : undefined,
          customMessage: eventType === "host_notice" ? customMessage.trim() : undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        sentCount?: number;
      };
      if (!res.ok || !json.ok) {
        showToast(json.message || "알림 발송에 실패했습니다.", "error");
        return;
      }
      showToast(
        json.message || `${targetRegs.length}명에게 알림을 발송했습니다.`,
        (json.sentCount ?? 0) > 0 ? "volt" : "dark"
      );
      setConfirmOpen(false);
      await loadStatusAndLogs();
    } catch {
      showToast("알림 발송 중 네트워크 오류가 발생했습니다.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div data-testid="alimtalk-center-panel" className="space-y-6">
      {/* 1-Line Integration Status & Quota Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-4 py-2.5 text-[12px]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span
            className={`h-[6px] w-[6px] shrink-0 ${
              selectedTemplateReady ? "bg-[#0E0F10]" : "bg-[#E8451E]"
            }`}
            aria-hidden="true"
          />
          {selectedTemplateReady ? (
            <span className="font-bold text-[#0E0F10]">
              솔라피 알림톡 연결됨 · 발송 가능
            </span>
          ) : status?.solapiReady ? (
            <span className="font-semibold text-[#0E0F10]">
              솔라피 연결됨 ·{" "}
              <code className="font-mono text-[11px] text-[#E8451E]">
                {activeEventCard.envHint}
              </code>{" "}
              미등록 (이메일 자동 폴백)
            </span>
          ) : (
            <span className="font-semibold text-[#5A5D62]">
              솔라피 알림톡 키 미설정 ·{" "}
              {status?.resendReady
                ? "이메일(Resend)로 자동 폴백 발송"
                : "발송 테스트 이력만 기록"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0 font-mono text-[11px] tabular-nums text-[#5A5D62]">
          <span>
            24시간 일괄 발송 {batchesLast24h}/{maxBatchesPer24h}회
          </span>
          <button
            type="button"
            onClick={() => void loadStatusAndLogs()}
            className="inline-flex items-center gap-1 text-[#0E0F10] hover:text-[#E8451E]"
            aria-label="상태 새로고침"
          >
            <RefreshCw className={`h-3 w-3 ${loadingLogs ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* 2-Column Desktop Layout: Left Composer (7) / Right Live Kakao Preview (5) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: COMPOSER */}
        <div className="min-w-0 lg:col-span-7 space-y-6">
          {/* Step 1: Notification Type */}
          <div className="space-y-2.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#5A5D62]">
              01 · 발송 유형 선택
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {EVENT_CARDS.map((card) => {
                const active = eventType === card.id;
                const tplReady = Boolean(
                  status?.solapiReady && status.templates[card.id]
                );
                return (
                  <button
                    key={card.id}
                    type="button"
                    data-testid={`alimtalk-type-${card.id}`}
                    onClick={() => {
                      setEventType(card.id);
                      setConfirmOpen(false);
                    }}
                    className={`rounded-[6px] border p-3.5 text-left transition-colors ${
                      active
                        ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                        : "border-[#DCDAD3] bg-white text-[#0E0F10] hover:border-[#0E0F10]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold">{card.label}</span>
                      <span
                        className={`rounded-[4px] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${
                          active
                            ? "bg-white/15 text-white"
                            : tplReady
                              ? "bg-[#F5F4F0] text-[#0E0F10]"
                              : "bg-[#F5F4F0] text-[#8E9298]"
                        }`}
                      >
                        {tplReady ? "알림톡" : "이메일 폴백"}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-[11.5px] leading-snug ${
                        active ? "text-white/75" : "text-[#5A5D62]"
                      }`}
                    >
                      {card.shortDesc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Host Custom Notice Input (Only when host_notice is selected) */}
          {eventType === "host_notice" && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="alimtalk-custom-message"
                  className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0E0F10]"
                >
                  <Megaphone className="h-3.5 w-3.5 text-[#E8451E]" />
                  공지 내용 (알림톡{" "}
                  <code className="font-mono text-[11px] text-[#5A5D62]">
                    #&#123;공지내용&#125;
                  </code>{" "}
                  변수)
                </label>
                <span className="font-mono text-[11px] tabular-nums text-[#8E9298]">
                  {customMessage.length}/300자
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {NOTICE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setCustomMessage(preset.text)}
                    className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2.5 py-1 text-[11px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] hover:bg-white"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>

              <textarea
                id="alimtalk-custom-message"
                rows={4}
                maxLength={300}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="참가자들에게 바로 전달할 현장 공지를 입력하세요 (예: 우천 진행 여부, 집결지 변경, 준비물 안내 등)"
                className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {/* Step 2: Target Audience Selection */}
          <div className="space-y-3">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#5A5D62]">
              02 · 수신 대상 선택
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "confirmed", label: `확정·출석 (${confirmedRegs.length}명)` },
                  { id: "pending", label: `승인·입금 대기 (${pendingRegs.length}명)` },
                  { id: "all", label: `전체 (${activeRegs.length}명)` },
                  { id: "selected", label: "직접 선택" },
                ] as Array<{ id: ComposerAudience; label: string }>
              ).map((chip) => {
                const active = audience === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    data-testid={`alimtalk-audience-${chip.id}`}
                    onClick={() => {
                      setAudience(chip.id);
                      setConfirmOpen(false);
                    }}
                    className={`rounded-[6px] border px-3 py-1.5 text-[12px] font-semibold tabular-nums transition-colors ${
                      active
                        ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                        : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <p className="text-[12px] tabular-nums text-[#5A5D62]">
              발송 예정{" "}
              <strong className="font-bold text-[#0E0F10]">{targetRegs.length}명</strong>
              {" · "}
              <span className="inline-flex items-center gap-1">
                <Smartphone className="h-3 w-3 text-[#0E0F10]" />
                알림톡 가능 {alimtalkEligibleCount}명
              </span>
              {" · "}
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3 w-3 text-[#8E9298]" />
                이메일 폴백 {emailFallbackCount}명
              </span>
            </p>

            {/* Manual Individual Checkbox List */}
            {audience === "selected" && (
              <div className="rounded-[6px] border border-[#E6E5E0] bg-white overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#F5F4F0] px-3.5 py-2 text-[11.5px]">
                  <span className="font-semibold tabular-nums text-[#5A5D62]">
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
                    className="font-semibold text-[#0E0F10] hover:text-[#E8451E]"
                  >
                    {selectedIds.length === activeRegs.length
                      ? "전체 해제"
                      : "전체 선택"}
                  </button>
                </div>
                {activeRegs.length === 0 ? (
                  <p className="p-4 text-center text-[12px] text-[#8E9298]">
                    선택 가능한 신청자가 없습니다.
                  </p>
                ) : (
                  <div className="max-h-56 divide-y divide-[#E6E5E0] overflow-y-auto">
                    {activeRegs.map((reg) => {
                      const checked = selectedIds.includes(reg.id);
                      const hasPhone = isValidKrPhone(reg.emergencyContact);
                      const masked = maskPhoneDisplay(reg.emergencyContact);
                      return (
                        <label
                          key={reg.id}
                          className="flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-[12.5px] transition-colors hover:bg-[#F5F4F0]/60"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectedReg(reg.id)}
                              className="h-4 w-4 rounded-[3px] accent-[#0E0F10]"
                            />
                            <span className="truncate font-bold text-[#0E0F10]">
                              {reg.applicantName}
                            </span>
                            <span className="text-[11px] text-[#8E9298]">
                              {reg.status === "confirmed" || reg.status === "attended"
                                ? "확정"
                                : "대기"}
                            </span>
                          </div>
                          {hasPhone ? (
                            <span className="shrink-0 rounded-[4px] border border-[#0E0F10]/20 bg-[#FEE500]/35 px-2 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-[#0E0F10]">
                              알림톡 {masked}
                            </span>
                          ) : (
                            <span className="shrink-0 rounded-[4px] border border-[#E6E5E0] bg-[#F5F4F0] px-2 py-0.5 text-[10.5px] font-medium text-[#5A5D62]">
                              이메일 폴백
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

          {/* Step 3: Send Action + 1-Second Confirmation Bar */}
          <div className="space-y-2.5 border-t border-[#E6E5E0] pt-4">
            {!confirmOpen ? (
              <button
                type="button"
                data-testid="alimtalk-send-trigger"
                disabled={!canSend}
                onClick={() => setConfirmOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] py-3 text-[13.5px] font-bold tabular-nums text-white transition-colors hover:bg-[#E8451E] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
                알림톡 {targetRegs.length}명에게 발송하기
              </button>
            ) : (
              <div className="rounded-[6px] border border-[#0E0F10] bg-[#F5F4F0] p-4 space-y-3">
                <div className="flex items-start gap-2 text-[12.5px] text-[#0E0F10]">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E8451E]" />
                  <p className="leading-relaxed break-keep">
                    <strong className="font-bold">
                      {targetRegs.length}명에게 &ldquo;{activeEventCard.label}&rdquo;
                    </strong>
                    을(를) 즉시 발송할까요? 발송 후에는 취소할 수 없으며, 60초 재발송 쿨다운과 24시간 최대 {maxBatchesPer24h}회 제한이 적용됩니다.
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => setConfirmOpen(false)}
                    className="rounded-[6px] border border-[#DCDAD3] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    data-testid="alimtalk-confirm-send-btn"
                    disabled={sending}
                    onClick={() => void handleDispatch()}
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#E8451E] px-4 py-2 text-[12px] font-bold text-white transition-colors hover:bg-[#0E0F10] disabled:opacity-60"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    {sending ? "발송 중..." : "지금 발송 확정"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: REAL-TIME KAKAOTALK ALIMTALK BUBBLE PREVIEW */}
        <div className="min-w-0 lg:col-span-5">
          <div className="lg:sticky lg:top-20 space-y-2.5">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#5A5D62]">
              <MessageSquare className="h-3.5 w-3.5 text-[#0E0F10]" />
              실시간 카카오톡 알림톡 미리보기
            </p>

            <div className="rounded-[8px] border border-[#E6E5E0] bg-[#BACEE0]/55 p-4 sm:p-5">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#0E0F10] font-display text-[10px] font-extrabold text-white">
                  BR.
                </span>
                <span className="text-[12px] font-bold text-[#0E0F10]">
                  Back to Raw
                </span>
              </div>

              <div className="ml-9 overflow-hidden rounded-[8px] border border-black/10 bg-white shadow-xs">
                {/* KakaoTalk Official Yellow Alimtalk Header */}
                <div className="flex items-center justify-between bg-[#FEE500] px-3.5 py-2 text-[#191919]">
                  <span className="text-[11.5px] font-extrabold">알림톡 도착</span>
                  <span className="font-mono text-[10px] font-bold opacity-70">
                    kakao
                  </span>
                </div>

                <div className="p-3.5 space-y-3">
                  <p className="whitespace-pre-line break-keep text-[12.5px] leading-[1.6] text-[#191919]">
                    {previewBody}
                  </p>

                  <div className="rounded-[4px] border border-[#E6E5E0] bg-[#F5F4F0] py-2 text-center text-[12px] font-semibold text-[#0E0F10]">
                    내 일정에서 확인하기
                  </div>
                </div>
              </div>

              <p className="mt-3 text-right font-mono text-[10.5px] text-[#5A5D62]">
                휴대폰 번호 미등록 시 동일 내용 이메일 자동 폴백
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* RECENT NOTIFICATION LOGS */}
      <div className="border-t border-[#E6E5E0] pt-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="inline-flex items-center gap-1.5 font-display text-[15px] font-extrabold text-[#0E0F10]">
            <Bell className="h-4 w-4 text-[#5A5D62]" />
            최근 발송 이력 ({logs.length})
          </h3>
          <span className="font-mono text-[10.5px] text-[#8E9298]">
            RECENT 20 LOGS
          </span>
        </div>

        {loadingLogs && logs.length === 0 ? (
          <p className="py-4 text-center text-[12.5px] text-[#8E9298]">
            발송 이력을 불러오는 중...
          </p>
        ) : logs.length === 0 ? (
          <p className="rounded-[6px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/50 py-6 text-center text-[12.5px] text-[#5A5D62]">
            아직 발송된 알림 이력이 없습니다.
          </p>
        ) : (
          <div className="divide-y divide-[#E6E5E0] rounded-[6px] border border-[#E6E5E0] bg-white">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[12px]"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#8E9298]">
                    <Clock className="h-3 w-3" />
                    {formatLogTime(log.createdAt)}
                  </span>
                  <span
                    className={`rounded-[4px] px-1.5 py-0.5 text-[10.5px] font-bold ${
                      log.channel === "alimtalk"
                        ? "bg-[#FEE500] text-[#191919]"
                        : "border border-[#E6E5E0] bg-[#F5F4F0] text-[#5A5D62]"
                    }`}
                  >
                    {log.channel === "alimtalk" ? "알림톡" : "이메일"}
                  </span>
                  <span className="font-semibold text-[#0E0F10]">
                    {EVENT_TYPE_LABELS[log.eventType] || log.eventType}
                  </span>
                  <span className="text-[#5A5D62]">
                    {log.recipientName}
                    {log.recipientContact && log.recipientContact !== "-"
                      ? ` (${log.recipientContact})`
                      : ""}
                  </span>
                </div>

                <span
                  className={`shrink-0 rounded-[4px] px-2 py-0.5 text-[10.5px] font-bold ${
                    log.status === "sent"
                      ? "bg-[#0E0F10] text-white"
                      : log.status === "skipped_no_key"
                        ? "border border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62]"
                        : "border border-[#E8451E]/30 bg-[#E8451E]/[0.08] text-[#E8451E]"
                  }`}
                >
                  {log.status === "sent"
                    ? "발송 완료"
                    : log.status === "skipped_no_key"
                      ? "키 미설정 기록"
                      : "발송 실패"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AlimtalkComposerModal({
  session,
  registrations,
  onClose,
}: AlimtalkCenterPanelProps & { onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="카카오톡 알림톡 발송 센터"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-[920px] overflow-y-auto rounded-[8px] border border-[#0E0F10] bg-white p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6E5E0] pb-3.5">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#5A5D62]">
              <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
              HOST ALIMTALK CENTER
            </p>
            <h2 className="mt-1 font-display text-[19px] font-extrabold text-[#0E0F10]">
              카카오톡 알림톡 발송 센터
            </h2>
          </div>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E6E5E0] text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <AlimtalkCenterPanel session={session} registrations={registrations} />
      </div>
    </div>
  );
}
