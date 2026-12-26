import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { formatDateShort, formatTimeOnly } from "@/lib/format";

export const dynamic = "force-dynamic";

async function resolveValidToken(token: string) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return { errorStatus: 503 as const, message: "체크인 서버 설정을 확인 중입니다." };
  }

  const cleaned = token.trim();
  if (!cleaned || cleaned.length < 16) {
    return {
      errorStatus: 404 as const,
      message: "유효하지 않거나 만료된 스태프 체크인 링크입니다.",
    };
  }

  const nowIso = new Date().toISOString();
  const { data: tokenRow, error } = await admin
    .from("staff_checkin_tokens")
    .select("id, session_id, expires_at")
    .eq("token", cleaned)
    .is("revoked_at", null)
    .gt("expires_at", nowIso)
    .maybeSingle();

  if (error || !tokenRow) {
    return {
      errorStatus: 404 as const,
      message: "유효하지 않거나 만료된 스태프 체크인 링크입니다.",
    };
  }

  return { admin, sessionId: tokenRow.session_id, expiresAt: tokenRow.expires_at };
}

/**
 * GET /api/checkin/[token]
 * Minimal, PII-free check-in manifest (no phone, email, or payment info).
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const resolved = await resolveValidToken(token);
    if ("errorStatus" in resolved) {
      return NextResponse.json(
        { ok: false, message: resolved.message },
        { status: resolved.errorStatus }
      );
    }

    const { admin, sessionId, expiresAt } = resolved;

    const [sessRes, regsRes] = await Promise.all([
      admin
        .from("sessions")
        .select("id, title, starts_at, location_name, region")
        .eq("id", sessionId)
        .maybeSingle(),
      admin
        .from("registrations")
        .select("id, applicant_name, status, updated_at, checkin_code")
        .eq("session_id", sessionId)
        .in("status", ["confirmed", "attended"])
        .order("applicant_name", { ascending: true }),
    ]);

    if (sessRes.error || !sessRes.data) {
      return NextResponse.json(
        { ok: false, message: "세션 정보를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const s = sessRes.data;
    const attendees = (regsRes.data ?? []).map((r) => ({
      registrationId: r.id,
      displayName: r.applicant_name || "참가자",
      status: r.status as "confirmed" | "attended",
      checkedInAt: r.status === "attended" ? r.updated_at : null,
      checkinCode: r.checkin_code || "",
    }));

    return NextResponse.json({
      ok: true,
      expiresAt,
      session: {
        id: s.id,
        title: s.title,
        date: formatDateShort(s.starts_at),
        time: formatTimeOnly(s.starts_at),
        locationName: s.region ? `${s.location_name} (${s.region})` : s.location_name,
      },
      attendees,
    });
  } catch (err) {
    console.error("[api/checkin/[token] GET] unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "체크인 명단 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/checkin/[token]
 * Scoped strictly to toggling attendance status ("attended" <-> "confirmed").
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const resolved = await resolveValidToken(token);
    if ("errorStatus" in resolved) {
      return NextResponse.json(
        { ok: false, message: resolved.message },
        { status: resolved.errorStatus }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      registrationId?: string;
      checkinCode?: string;
      status?: "attended" | "confirmed";
    } | null;

    const registrationId = (body?.registrationId ?? "").trim();
    const rawCode = (body?.checkinCode ?? "").trim().toUpperCase();
    const requestedStatus = body?.status;

    if (!registrationId && !rawCode) {
      return NextResponse.json(
        { ok: false, message: "참가자 ID 또는 체크인 코드가 필요합니다." },
        { status: 400 }
      );
    }

    const { admin, sessionId } = resolved;

    let target: {
      id: string;
      applicant_name: string | null;
      status: string;
      checkin_code: string | null;
    } | null = null;

    if (registrationId) {
      const { data } = await admin
        .from("registrations")
        .select("id, applicant_name, status, checkin_code")
        .eq("id", registrationId)
        .eq("session_id", sessionId)
        .in("status", ["confirmed", "attended"])
        .maybeSingle();
      target = data;
    } else if (rawCode) {
      const normalizedSuffix = rawCode.replace(/^RAW-/, "");
      const { data: candidates } = await admin
        .from("registrations")
        .select("id, applicant_name, status, checkin_code")
        .eq("session_id", sessionId)
        .in("status", ["confirmed", "attended"]);

      target =
        (candidates ?? []).find((c) => {
          const code = (c.checkin_code || "").trim().toUpperCase();
          return (
            code === rawCode ||
            code === `RAW-${normalizedSuffix}` ||
            code.replace(/^RAW-/, "") === normalizedSuffix
          );
        }) ?? null;
    }

    if (!target) {
      return NextResponse.json(
        {
          ok: false,
          message: rawCode
            ? `일치하는 체크인 코드(${rawCode})를 찾을 수 없습니다.`
            : "확정된 참가자 명단에서 찾을 수 없습니다.",
        },
        { status: 404 }
      );
    }

    const nextStatus: "attended" | "confirmed" =
      requestedStatus === "attended" || requestedStatus === "confirmed"
        ? requestedStatus
        : target.status === "attended"
          ? "confirmed"
          : "attended";

    // When scanning by barcode code, if already attended, report cleanly without reverting
    if (rawCode && !requestedStatus && target.status === "attended") {
      return NextResponse.json({
        ok: true,
        alreadyAttended: true,
        registrationId: target.id,
        displayName: target.applicant_name || "참가자",
        status: "attended" as const,
        message: `${target.applicant_name || "참가자"}님은 이미 출석 완료 상태입니다.`,
      });
    }

    const nowIso = new Date().toISOString();
    const { error: updateErr } = await admin
      .from("registrations")
      .update({ status: nextStatus, updated_at: nowIso })
      .eq("id", target.id)
      .eq("session_id", sessionId);

    if (updateErr) {
      console.error("[api/checkin/[token] PATCH] update error:", updateErr.message);
      return NextResponse.json(
        { ok: false, message: "출석 상태 변경 중 오류가 발생했습니다." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      registrationId: target.id,
      displayName: target.applicant_name || "참가자",
      status: nextStatus,
      checkedInAt: nextStatus === "attended" ? nowIso : null,
      message:
        nextStatus === "attended"
          ? `${target.applicant_name || "참가자"}님 출석 완료!`
          : `${target.applicant_name || "참가자"}님 출석 체크를 해제했습니다.`,
    });
  } catch (err) {
    console.error("[api/checkin/[token] PATCH] unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "출석 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
