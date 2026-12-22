import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getNotificationIntegrationStatus } from "@/lib/alimtalk";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "알림 서버가 구성되지 않았습니다." },
        { status: 503 }
      );
    }

    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { ok: false, message: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    const status = getNotificationIntegrationStatus();
    return NextResponse.json({
      ok: true,
      ...status,
    });
  } catch (err) {
    console.error("[notifications/status] unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "연동 상태 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
