import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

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
      brandName?: string;
      contactInfo?: string;
      collabTypes?: unknown;
      details?: string;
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

    const brandName = (body?.brandName ?? "").trim();
    const contactInfo = (body?.contactInfo ?? "").trim();
    const details = (body?.details ?? "").trim().slice(0, 2000);
    const collabTypes = Array.isArray(body?.collabTypes)
      ? body!.collabTypes
          .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
          .map((v) => v.trim().slice(0, 60))
          .slice(0, 10)
      : [];

    if (!brandName) {
      return NextResponse.json(
        { ok: false, message: "브랜드 또는 회사명을 입력해 주세요." },
        { status: 400 }
      );
    }
    if (!contactInfo) {
      return NextResponse.json(
        { ok: false, message: "담당자 성함 및 연락처를 입력해 주세요." },
        { status: 400 }
      );
    }

    const admin = createAdminSupabaseClient();
    if (!admin) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "문의 접수 서버 설정을 확인 중입니다. support@backtoraw.kr로 바로 연락해 주세요.",
        },
        { status: 503 }
      );
    }

    // 3. DB-backed 60-second duplicate contact cooldown (survives cold starts)
    const safeContact = contactInfo.slice(0, 180);
    const cooldownSince = new Date(Date.now() - DUPLICATE_COOLDOWN_MS).toISOString();
    const { data: recentDup } = await admin
      .from("partner_inquiries")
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

    const { error } = await admin.from("partner_inquiries").insert({
      brand_name: brandName.slice(0, 120),
      contact_info: safeContact,
      collab_types: collabTypes,
      details,
    });

    if (error) {
      console.error("[api/partner-inquiries] insert error:", error.message);
      return NextResponse.json(
        { ok: false, message: "문의 접수 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "협업 문의가 접수되었습니다. 24시간 안에 담당자가 회신드리겠습니다.",
    });
  } catch (err) {
    console.error("[api/partner-inquiries] unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "문의 접수 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
