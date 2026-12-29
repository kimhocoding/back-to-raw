import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const VALID_TIERS = new Set(["plus", "pro"] as const);
type PlanTier = "plus" | "pro";

const IP_WINDOW_MS = 10 * 60 * 1000;
const IP_MAX_REQUESTS = 5;
const DUPLICATE_COOLDOWN_MS = 60 * 1000;
const ipHits = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function isIpRateLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - IP_WINDOW_MS;
  const recent = (ipHits.get(ip) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= IP_MAX_REQUESTS) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  if (ipHits.size > 500) {
    for (const [key, timestamps] of ipHits.entries()) {
      if (timestamps.every((ts) => ts <= cutoff)) {
        ipHits.delete(key);
      }
    }
  }
  return false;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      planTier?: string;
      hostName?: string;
      contactInfo?: string;
      memo?: string;
      website?: string;
      hp?: string;
    } | null;

    // 1. Honeypot spam trap: silently succeed without DB write
    if ((body?.website ?? "").trim() || (body?.hp ?? "").trim()) {
      return NextResponse.json({
        ok: true,
        message: "접수되었습니다.",
      });
    }

    // 2. IP sliding-window rate limit (max 5 per 10 minutes)
    const clientIp = getClientIp(request);
    if (clientIp !== "unknown" && isIpRateLimited(clientIp)) {
      return NextResponse.json(
        { ok: false, message: "잠시 후 다시 시도해 주세요." },
        { status: 429 }
      );
    }

    const rawTier = (body?.planTier ?? "").trim().toLowerCase();
    if (!VALID_TIERS.has(rawTier as PlanTier)) {
      return NextResponse.json(
        { ok: false, message: "유효한 패스 유형을 선택해 주세요." },
        { status: 400 }
      );
    }
    if (rawTier !== "plus") {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Pro 패스는 정식 오픈 예정입니다. 현재 베타 기간에는 Plus 패스만 무료 체험 · 사전 신청이 가능합니다.",
        },
        { status: 400 }
      );
    }
    const planTier = rawTier as PlanTier;
    const hostName = (body?.hostName ?? "").trim();
    const contactInfo = (body?.contactInfo ?? "").trim();
    const memo = (body?.memo ?? "").trim().slice(0, 1000);

    if (!hostName) {
      return NextResponse.json(
        { ok: false, message: "호스트 또는 크루명을 입력해 주세요." },
        { status: 400 }
      );
    }
    if (!contactInfo) {
      return NextResponse.json(
        { ok: false, message: "연락처를 입력해 주세요." },
        { status: 400 }
      );
    }

    let userId: string | null = null;
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        userId = user?.id ?? null;
      }
    } catch {
      // optional auth lookup
    }

    const admin = createAdminSupabaseClient();
    if (!admin) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "사전 신청 서버 설정을 확인 중입니다. 잠시 후 다시 시도해 주세요.",
        },
        { status: 503 }
      );
    }

    // 3. DB-backed 60-second duplicate contact cooldown (survives cold starts)
    const safeContact = contactInfo.slice(0, 180);
    const cooldownSince = new Date(Date.now() - DUPLICATE_COOLDOWN_MS).toISOString();
    const { data: recentDup } = await admin
      .from("plan_inquiries")
      .select("id")
      .eq("contact_info", safeContact)
      .gte("created_at", cooldownSince)
      .limit(1);

    if (recentDup && recentDup.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "방금 동일한 연락처로 접수되었습니다. 잠시 후 다시 시도해 주세요.",
        },
        { status: 429 }
      );
    }

    const { error } = await admin.from("plan_inquiries").insert({
      user_id: userId,
      plan_tier: planTier,
      host_name: hostName.slice(0, 120),
      contact_info: safeContact,
      memo,
    });

    if (error) {
      console.error("[api/plan-inquiries] insert error:", error.message);
      return NextResponse.json(
        { ok: false, message: "사전 신청 저장 중 오류가 발생했습니다." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message:
        "사전 신청이 접수되었습니다. 베타 기간 동안 Plus(단일 세션 패스) 혜택을 무료로 바로 이용하실 수 있습니다.",
    });
  } catch (err) {
    console.error("[api/plan-inquiries] unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "사전 신청 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
