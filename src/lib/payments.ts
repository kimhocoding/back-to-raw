export const TOSS_TEST_CLIENT_KEY = "test_ck_D5GePWvyJnrK0W0k6q8gLzN97Eoq";
export const TOSS_TEST_SECRET_KEY = "test_sk_zXLkKEypNArWmo50nX3lmeaxYG5R";

const PG_REVIEW_STORAGE_KEY = "btr_pg_review";

export function isPgEnabledByEnv(): boolean {
  return process.env.NEXT_PUBLIC_PG_ENABLED === "true";
}

export function isPgReviewQueryActive(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const param = params.get("pg_review");
    if (param === "1") {
      window.sessionStorage.setItem(PG_REVIEW_STORAGE_KEY, "1");
      return true;
    }
    if (param === "0") {
      window.sessionStorage.removeItem(PG_REVIEW_STORAGE_KEY);
      return false;
    }
    return window.sessionStorage.getItem(PG_REVIEW_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function isPgFeatureEnabled(reviewBypass = false): boolean {
  return isPgEnabledByEnv() || reviewBypass;
}

export function getTossClientKey(): string {
  const configured = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY?.trim();
  return configured || TOSS_TEST_CLIENT_KEY;
}

export function isTossTestMode(): boolean {
  return getTossClientKey().startsWith("test_");
}

export function getTossSecretKey(): string {
  const configured = process.env.TOSS_SECRET_KEY?.trim();
  return configured || TOSS_TEST_SECRET_KEY;
}

export function buildTossAuthHeader(secretKey: string): string {
  return `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
}

export function mapTossMethodToLocal(
  tossMethod?: string | null,
  easyPayProvider?: string | null,
  fallback = "card"
): "tosspay" | "kakaopay" | "card" {
  const provider = (easyPayProvider || "").toUpperCase();
  if (provider.includes("TOSS") || provider.includes("토스")) return "tosspay";
  if (provider.includes("KAKAO") || provider.includes("카카오")) return "kakaopay";
  const m = (tossMethod || "").toUpperCase();
  if (m.includes("토스")) return "tosspay";
  if (m.includes("카카오")) return "kakaopay";
  if (fallback === "tosspay" || fallback === "kakaopay") return fallback;
  return "card";
}
