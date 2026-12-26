import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "인증 서버를 확인할 수 없습니다." },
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

    const body = (await request.json().catch(() => null)) as {
      sessionId?: string;
      regenerate?: boolean;
    } | null;
    const sessionId = (body?.sessionId ?? "").trim();
    const regenerate = Boolean(body?.regenerate);

    if (!sessionId) {
      return NextResponse.json(
        { ok: false, message: "세션 ID가 필요합니다." },
        { status: 400 }
      );
    }

    const { data: staffCheck } = await supabase.rpc("is_session_staff", {
      p_session_id: sessionId,
      p_uid: user.id,
    });
    if (!staffCheck) {
      return NextResponse.json(
        {
          ok: false,
          message: "세션 호스트 또는 운영진만 스태프 체크인 링크를 발급할 수 있습니다.",
        },
        { status: 403 }
      );
    }

    const admin = createAdminSupabaseClient();
    if (!admin) {
      return NextResponse.json(
        { ok: false, message: "스태프 체크인 링크 서버 설정이 필요합니다." },
        { status: 503 }
      );
    }

    const nowIso = new Date().toISOString();

    if (!regenerate) {
      const { data: existing } = await admin
        .from("staff_checkin_tokens")
        .select("token, expires_at")
        .eq("session_id", sessionId)
        .is("revoked_at", null)
        .gt("expires_at", nowIso)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing?.token) {
        return NextResponse.json({
          ok: true,
          token: existing.token,
          url: `/checkin/${existing.token}`,
          expiresAt: existing.expires_at,
        });
      }
    } else {
      await admin
        .from("staff_checkin_tokens")
        .update({ revoked_at: nowIso })
        .eq("session_id", sessionId)
        .is("revoked_at", null);
    }

    const { data: sess } = await admin
      .from("sessions")
      .select("starts_at")
      .eq("id", sessionId)
      .maybeSingle();

    const nowPlus72h = Date.now() + 72 * 60 * 60 * 1000;
    const sessionPlus3d = sess?.starts_at
      ? new Date(sess.starts_at).getTime() + 72 * 60 * 60 * 1000
      : nowPlus72h;
    const expiresAt = new Date(
      Math.max(nowPlus72h, Number.isNaN(sessionPlus3d) ? nowPlus72h : sessionPlus3d)
    ).toISOString();

    const token = randomBytes(32).toString("hex");
    const { error: insertErr } = await admin.from("staff_checkin_tokens").insert({
      session_id: sessionId,
      token,
      created_by: user.id,
      expires_at: expiresAt,
    });

    if (insertErr) {
      console.error("[api/checkin/tokens] insert error:", insertErr.message);
      return NextResponse.json(
        { ok: false, message: "스태프 체크인 링크 생성에 실패했습니다." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      token,
      url: `/checkin/${token}`,
      expiresAt,
    });
  } catch (err) {
    console.error("[api/checkin/tokens] unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "스태프 체크인 링크 생성 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
