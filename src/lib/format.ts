import {
  AttributionRef,
  FeePayer,
  PricingType,
  RegistrationStatus,
  SessionItem,
  TimeSlotFilter,
} from "./types";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function formatSessionDate(iso: string): string {
  const d = new Date(iso);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const w = WEEKDAYS[d.getDay()];
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${m}.${day} (${w}) ${hh}:${mm}`;
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} (${WEEKDAYS[d.getDay()]})`;
}

export function formatTimeOnly(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function formatPriceLabel(pricingType: PricingType, priceKrw: number): string {
  if (pricingType === "free") return "FREE";
  if (pricingType === "sponsor") return "BRAND FREE";
  if (pricingType === "deposit") {
    return `보증금 ${priceKrw.toLocaleString("ko-KR")}원`;
  }
  return `${priceKrw.toLocaleString("ko-KR")}원`;
}

export function formatPriceSubtext(
  pricingType: PricingType,
  feePayer: FeePayer = "guest"
): string {
  if (pricingType === "free") return "무료 오픈 세션";
  if (pricingType === "sponsor") return "브랜드 스폰서 · 무료 시착";
  if (pricingType === "deposit") return "참가비 0원 · 출석 시 100% 자동 환급";
  if (feePayer === "host") return "표시가 그대로 결제 · 수수료 호스트 부담";
  return "호스트 전액 정산 · 투명 간편결제";
}

export function calculateGuestFee(
  pricingType: PricingType,
  priceKrw: number,
  refType: AttributionRef,
  feePayer: FeePayer = "guest"
): {
  basePriceKrw: number;
  feeRatePct: 0 | 5 | 9;
  platformFeeKrw: number;
  totalKrw: number;
  hostPayoutKrw: number;
  feePayer: FeePayer;
  feeLabel: string;
} {
  if (pricingType !== "paid" || priceKrw <= 0) {
    return {
      basePriceKrw: pricingType === "deposit" ? priceKrw : 0,
      feeRatePct: 0,
      platformFeeKrw: 0,
      totalKrw: pricingType === "deposit" ? priceKrw : 0,
      hostPayoutKrw: 0,
      feePayer,
      feeLabel: pricingType === "deposit" ? "보증금 수수료 0%" : "무료",
    };
  }
  const feeRatePct: 5 | 9 = refType === "host_link" ? 5 : 9;
  const platformFeeKrw = Math.round((priceKrw * feeRatePct) / 100);
  if (feePayer === "host") {
    return {
      basePriceKrw: priceKrw,
      feeRatePct,
      platformFeeKrw,
      totalKrw: priceKrw,
      hostPayoutKrw: Math.max(0, priceKrw - platformFeeKrw),
      feePayer: "host",
      feeLabel: "플랫폼 수수료 호스트 부담 (추가 0원)",
    };
  }
  return {
    basePriceKrw: priceKrw,
    feeRatePct,
    platformFeeKrw,
    totalKrw: priceKrw + platformFeeKrw,
    hostPayoutKrw: priceKrw,
    feePayer: "guest",
    feeLabel:
      feeRatePct === 5
        ? "공유 링크 우대 수수료 (5%)"
        : "플랫폼 탐색 수수료 (9%)",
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
        label: isFreeApproval ? "승인 대기" : "입금·결제 확인 대기",
        tone: "amber",
      };
    }
    case "waitlisted":
      return {
        label: waitlistPosition ? `현재 대기 ${waitlistPosition}번` : "대기자 등록",
        tone: "blue",
      };
    case "attended":
      return { label: "출석 완료", tone: "dark" };
    case "noshow":
      return { label: "노쇼 기록", tone: "red" };
    case "cancelled":
      return { label: "취소됨", tone: "muted" };
  }
}

export function isCancelDeadlinePassed(
  session: Pick<SessionItem, "startsAt" | "cancelDeadlineHours">,
  status: RegistrationStatus
): boolean {
  if (status !== "confirmed") return false;
  const deadlineHours = session.cancelDeadlineHours ?? 0;
  if (deadlineHours <= 0) return false;
  const deadlineMs =
    new Date(session.startsAt).getTime() - deadlineHours * 60 * 60 * 1000;
  return Date.now() > deadlineMs;
}

export function matchesTimeSlot(iso: string, slot: TimeSlotFilter): boolean {
  if (slot === "all") return true;
  const d = new Date(iso);
  const day = d.getDay(); // 0 Sun, 6 Sat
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
  const start = new Date(session.startsAt);
  const end = new Date(start.getTime() + session.durationMin * 60 * 1000);
  const fmt = (dt: Date) =>
    dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `[Back to Raw] ${session.title}`,
    dates: `${fmt(start)}/${fmt(end)}`,
    location: `${session.locationName} (${session.region})`,
    details: `${session.subtitle}\n\n세션 상세: https://back-to-raw.vercel.app/s/${session.slug}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function generateCheckinCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "RAW-";
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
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
