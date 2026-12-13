import { PricingType, RegistrationStatus } from "./types";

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

export function formatPriceSubtext(pricingType: PricingType): string {
  if (pricingType === "free") return "무료 오픈 세션";
  if (pricingType === "sponsor") return "브랜드 스폰서 · 무료 시착";
  if (pricingType === "deposit") return "현장 출석 시 100% 환급";
  return "호스트 직결 유료 클래스";
}

export function getStatusLabel(status: RegistrationStatus): {
  label: string;
  tone: "volt" | "amber" | "blue" | "dark" | "red" | "muted";
} {
  switch (status) {
    case "confirmed":
      return { label: "참여 확정", tone: "volt" };
    case "pending_payment":
      return { label: "입금 확인 대기", tone: "amber" };
    case "waitlisted":
      return { label: "대기자 등록", tone: "blue" };
    case "attended":
      return { label: "출석 완료", tone: "dark" };
    case "noshow":
      return { label: "노쇼 기록", tone: "red" };
    case "cancelled":
      return { label: "취소됨", tone: "muted" };
  }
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
