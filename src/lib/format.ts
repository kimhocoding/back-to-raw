import {
  AttributionRef,
  FeePayer,
  HostProfile,
  PricingType,
  RegistrationStatus,
  SessionItem,
  SPORT_META_CONFIG,
  TimeSlotFilter,
} from "./types";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function formatSessionDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const w = WEEKDAYS[d.getDay()];
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${m}.${day} (${w}) ${hh}:${mm}`;
}

export function formatSessionDateLong(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const w = WEEKDAYS[d.getDay()];
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}년 ${m}월 ${day}일 (${w}) ${hh}:${mm}`;
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getMonth() + 1}/${d.getDate()} (${WEEKDAYS[d.getDay()]})`;
}

export function formatTimeOnly(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function formatDurationKo(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes || 0));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h > 0 && m > 0) return `${h}시간 ${m}분`;
  if (h > 0) return `${h}시간`;
  return `${m}분`;
}

export function normalizeKrPhone(raw?: string | null): string {
  if (!raw) return "";
  let digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("8210")) digits = `0${digits.slice(2)}`;
  else if (digits.startsWith("8201")) digits = digits.slice(2);
  else if (digits.startsWith("821") && (digits.length === 11 || digits.length === 12)) {
    digits = `0${digits.slice(2)}`;
  }
  if (/^01[016789]\d{8}$/.test(digits)) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  if (/^01[016789]\d{7}$/.test(digits)) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return raw.trim();
}

export function detectTransferLinkLabel(url?: string | null): string {
  const clean = (url || "").trim().toLowerCase();
  if (!clean) return "간편 송금 링크 열기";
  if (clean.includes("toss.me") || clean.includes("supertoss") || clean.includes("toss.im")) {
    return "토스 송금하기";
  }
  if (clean.includes("kakaopay") || clean.includes("qr.kakaopay")) {
    return "카카오페이 송금하기";
  }
  return "간편 송금 링크 열기";
}

export function isValidHttpsUrl(raw?: string | null): boolean {
  const s = (raw || "").trim();
  if (!s) return true;
  try {
    const u = new URL(s);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

export function getEffectiveSessionStart(
  session: Pick<SessionItem, "scheduleType" | "startsAt" | "nextOccurrenceAt">,
  nowMs: number = Date.now()
): string {
  if (session.scheduleType !== "regular") {
    return session.startsAt;
  }
  if (session.nextOccurrenceAt) {
    const nextOcc = new Date(session.nextOccurrenceAt);
    if (!Number.isNaN(nextOcc.getTime()) && nextOcc.getTime() >= nowMs) {
      return nextOcc.toISOString();
    }
  }
  const raw = session.nextOccurrenceAt || session.startsAt;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  let guard = 0;
  while (d.getTime() < nowMs && guard < 52) {
    d.setDate(d.getDate() + 7);
    guard += 1;
  }
  return d.toISOString();
}

export function isPastSingleSession(
  session: Pick<SessionItem, "scheduleType" | "startsAt">,
  nowMs: number = Date.now()
): boolean {
  if (session.scheduleType === "regular") return false;
  const startMs = new Date(session.startsAt).getTime();
  if (Number.isNaN(startMs)) return false;
  return startMs < nowMs;
}

export function formatPriceLabel(pricingType: PricingType, priceKrw: number): string {
  if (pricingType === "free") return "무료";
  if (pricingType === "sponsor") return "무료 (브랜드)";
  if (pricingType === "deposit") {
    return `보증금 ${priceKrw.toLocaleString("ko-KR")}원`;
  }
  return `${priceKrw.toLocaleString("ko-KR")}원`;
}

export function formatPriceSubtext(
  pricingType: PricingType,
  _feePayer: FeePayer = "guest"
): string {
  void _feePayer;
  if (pricingType === "free") return "무료 오픈 세션";
  if (pricingType === "sponsor") return "브랜드 스폰서 · 무료 참여";
  if (pricingType === "deposit") return "추가 수수료 0원 · 호스트 직접 정산";
  return "추가 수수료 0원 · 호스트 계좌·송금 직접 정산";
}

export function calculateGuestFee(
  pricingType: PricingType,
  priceKrw: number,
  _refType: AttributionRef = "host_link",
  _feePayer: FeePayer = "guest"
): {
  basePriceKrw: number;
  feeRatePct: 0;
  platformFeeKrw: 0;
  totalKrw: number;
  hostPayoutKrw: number;
  feePayer: FeePayer;
  feeLabel: string;
} {
  void _refType;
  void _feePayer;
  const amount =
    pricingType === "free" || pricingType === "sponsor" ? 0 : Math.max(0, priceKrw);
  return {
    basePriceKrw: amount,
    feeRatePct: 0,
    platformFeeKrw: 0,
    totalKrw: amount,
    hostPayoutKrw: amount,
    feePayer: "guest",
    feeLabel: amount > 0 ? "호스트 직접 정산 · 추가 수수료 0원" : "무료",
  };
}

export function getStatusLabel(
  status: RegistrationStatus,
  session?: Pick<SessionItem, "approvalRequired" | "pricingType">,
  waitlistPosition?: number
): {
  label: string;
  tone: "volt" | "amber" | "blue" | "dark" | "red" | "muted";
} {
  switch (status) {
    case "confirmed":
      return { label: "참여 확정", tone: "volt" };
    case "pending_payment": {
      const isFreeApproval =
        Boolean(session?.approvalRequired) &&
        (session?.pricingType === "free" || session?.pricingType === "sponsor");
      return {
        label: isFreeApproval ? "승인 대기" : "입금 확인 대기",
        tone: "amber",
      };
    }
    case "waitlisted":
      return {
        label: waitlistPosition ? `대기 ${waitlistPosition}번` : "대기자",
        tone: "blue",
      };
    case "attended":
      return { label: "출석 완료", tone: "dark" };
    case "noshow":
      return { label: "노쇼", tone: "red" };
    case "cancelled":
      return { label: "취소됨", tone: "muted" };
  }
}

export function isCancelDeadlinePassed(
  session: Pick<
    SessionItem,
    "startsAt" | "scheduleType" | "nextOccurrenceAt" | "cancelDeadlineHours"
  >,
  status: RegistrationStatus
): boolean {
  if (status !== "confirmed") return false;
  const deadlineHours = session.cancelDeadlineHours ?? 0;
  if (deadlineHours <= 0) return false;
  const effectiveStartIso = getEffectiveSessionStart(session);
  const deadlineMs =
    new Date(effectiveStartIso).getTime() - deadlineHours * 60 * 60 * 1000;
  return Date.now() > deadlineMs;
}

export function matchesTimeSlot(iso: string, slot: TimeSlotFilter): boolean {
  if (slot === "all") return true;
  const d = new Date(iso);
  const day = d.getDay();
  const hour = d.getHours();
  if (slot === "weekend") return day === 0 || day === 6;
  if (slot === "morning") return hour < 12;
  if (slot === "afternoon") return hour >= 12 && hour < 18;
  if (slot === "weekday_evening") return day >= 1 && day <= 5 && hour >= 18;
  return true;
}

export function buildNaverMapUrl(locationName: string, region: string): string {
  const query = `${region.replace(/·/g, " ")} ${locationName}`.trim();
  return `https://map.naver.com/p/search/${encodeURIComponent(query)}`;
}

export function buildKakaoMapUrl(locationName: string, region: string): string {
  const query = `${region.replace(/·/g, " ")} ${locationName}`.trim();
  return `https://map.kakao.com/link/search/${encodeURIComponent(query)}`;
}

export function buildGoogleCalendarUrl(session: SessionItem): string {
  const start = new Date(getEffectiveSessionStart(session));
  const end = new Date(start.getTime() + session.durationMin * 60 * 1000);
  const fmt = (dt: Date) =>
    dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `[Back to Raw] ${session.title}`,
    dates: `${fmt(start)}/${fmt(end)}`,
    location: `${session.locationName} (${session.region})`,
    details: `${session.subtitle || session.title}\n\n초대장 보기: https://backtoraw.kr/s/${encodeURIComponent(session.slug)}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadSessionIcs(session: SessionItem): void {
  const start = new Date(getEffectiveSessionStart(session));
  const end = new Date(start.getTime() + session.durationMin * 60 * 1000);
  const fmt = (dt: Date) =>
    dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const escapeIcs = (str: string) =>
    str
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Back to Raw//Wellness Community OS//KO",
    "BEGIN:VEVENT",
    `UID:${session.id}@backtoraw.kr`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${escapeIcs(`[Back to Raw] ${session.title}`)}`,
    `LOCATION:${escapeIcs(`${session.locationName} (${session.region})`)}`,
    `DESCRIPTION:${escapeIcs(
      `${session.subtitle ? `${session.subtitle}\n` : ""}초대장: https://backtoraw.kr/s/${encodeURIComponent(session.slug)}`
    )}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${session.slug || "backtoraw-session"}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getSessionSharePath(
  session: Pick<SessionItem, "slug" | "visibility" | "memberInviteCode"> & {
    shortCode?: string;
  },
  options?: { encodeSlug?: boolean }
): string {
  const encodeSlug = options?.encodeSlug ?? true;
  const codeOrSlug = session.shortCode?.trim()
    ? session.shortCode.trim()
    : encodeSlug
      ? encodeURIComponent(session.slug)
      : session.slug;
  if (session.visibility === "members_only" && session.memberInviteCode?.trim()) {
    return `/s/${codeOrSlug}?invite=${encodeURIComponent(
      session.memberInviteCode.trim()
    )}`;
  }
  return `/s/${codeOrSlug}`;
}

export function buildHostSessionInviteUrl(
  session: Pick<SessionItem, "slug" | "visibility" | "memberInviteCode"> & {
    shortCode?: string;
  },
  origin = "https://backtoraw.kr"
): string {
  const baseOrigin = origin.replace(/\/+$/, "");
  return `${baseOrigin}${getSessionSharePath(session)}`;
}

export function buildKakaoGroupShareText(
  session: SessionItem,
  host?: HostProfile,
  inviteUrl?: string
): string {
  const url = inviteUrl || buildHostSessionInviteUrl(session);
  const sport = SPORT_META_CONFIG[session.sportCategory]?.shortLabel || "웰니스";
  const dateLabel = formatSessionDate(getEffectiveSessionStart(session));
  const priceLabel = formatPriceLabel(session.pricingType, session.priceKrw);
  const lines = [
    `[${sport}] ${session.title}`,
    host ? `호스트: ${host.name}` : "",
    `일시: ${dateLabel} (${formatDurationKo(session.durationMin)})`,
    `장소: ${session.locationName}${session.region ? ` (${session.region})` : ""}`,
    `정원: ${session.capacity}명 · 참가비: ${priceLabel}`,
    "",
    `참여 신청 (카카오 1초):`,
    url,
  ].filter((line, idx, arr) => line !== "" || (idx > 0 && arr[idx - 1] !== ""));
  return lines.join("\n");
}

export function generateShortCode(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function generateCheckinCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "RAW-";
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function safeDecodeSlug(raw: string): string {
  if (!raw) return "";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9가-힣\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base || "session"}-${rand}`;
}
