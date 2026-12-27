import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const VALID_TIERS = new Set(["plus", "pro", "premium"] as const);
type PlanTier = "plus" | "pro" | "premium";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      planTier?: string;
      hostName?: string;
      contactInfo?: string;
      memo?: string;
    } | null;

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
            "Pro · Premium 패스는 정식 오픈 예정입니다. 현재 베타 기간에는 Plus 패스만 무료 체험 · 사전 신청이 가능합니다.",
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

    const { error } = await admin.from("plan_inquiries").insert({
      user_id: userId,
      plan_tier: planTier,
      host_name: hostName.slice(0, 120),
      contact_info: contactInfo.slice(0, 180),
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
