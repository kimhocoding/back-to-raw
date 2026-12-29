import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildTossAuthHeader, getTossSecretKey } from "@/lib/payments.server";
import { getEffectiveSessionStart } from "@/lib/format";
import { ScheduleType } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "결제 서버가 구성되지 않았습니다." },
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
      registrationId?: string;
      reason?: string;
    } | null;

    if (!body?.registrationId) {
      return NextResponse.json(
        { ok: false, message: "환불 대상 신청 ID가 필요합니다." },
        { status: 400 }
      );
    }

    const { data: reg, error: regErr } = await supabase
      .from("registrations")
      .select("id, session_id, user_id, status, payment_key, payment_order_id, refund_status")
      .eq("id", body.registrationId)
      .maybeSingle();

    if (regErr || !reg) {
      return NextResponse.json(
        { ok: false, message: "신청 내역을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // No PG payment linked (free / bank_transfer / waitlist) -> gracefully skip
    if (!reg.payment_key) {
      return NextResponse.json({
        ok: true,
        refunded: false,
        message: "PG 결제 건이 아니므로 별도 자동 환불 없이 처리되었습니다.",
      });
    }

    if (reg.refund_status === "refunded") {
      return NextResponse.json({
        ok: true,
        refunded: true,
        alreadyRefunded: true,
        message: "이미 환불 완료된 결제 건입니다.",
      });
    }

    // Verify caller permission (applicant self or session staff/host)
    const isSelf = reg.user_id === user.id;
    let isStaff = false;
    if (!isSelf) {
      const { data: staffCheck, error: staffErr } = await supabase.rpc(
        "is_session_staff",
        {
          p_session_id: reg.session_id,
          p_uid: user.id,
        }
      );
      if (staffErr) {
        console.error("[payments/cancel] is_session_staff error:", staffErr);
      }
      isStaff = Boolean(staffCheck);
    }

    if (!isSelf && !isStaff) {
      return NextResponse.json(
        { ok: false, message: "결제를 취소·환불할 권한이 없습니다." },
        { status: 403 }
      );
    }

    // Enforce cancel deadline when self-cancelling a confirmed registration
    if (isSelf && !isStaff && reg.status === "confirmed") {
      const { data: sessionRow } = await supabase
        .from("sessions")
        .select("starts_at, schedule_type, next_occurrence_at, cancel_deadline_hours")
        .eq("id", reg.session_id)
        .maybeSingle();

      const deadlineHours = Number(sessionRow?.cancel_deadline_hours ?? 0);
      if (sessionRow?.starts_at && deadlineHours > 0) {
        const effectiveStartIso = getEffectiveSessionStart({
          scheduleType: (sessionRow.schedule_type ?? "short") as ScheduleType,
          startsAt: sessionRow.starts_at,
          nextOccurrenceAt: sessionRow.next_occurrence_at ?? undefined,
        });
        const deadlineMs =
          new Date(effectiveStartIso).getTime() - deadlineHours * 60 * 60 * 1000;
        if (Date.now() > deadlineMs) {
          return NextResponse.json(
            {
              ok: false,
              message: `취소 마감 기한(시작 ${deadlineHours}시간 전)이 지나 자동 환불할 수 없습니다. 호스트에게 문의해 주세요.`,
            },
            { status: 400 }
          );
        }
      }
    }

    const cancelReason = (body.reason || "세션 신청 취소 및 환불").slice(0, 180);
    const secretKey = getTossSecretKey();

    const tossRes = await fetch(
      `https://api.tosspayments.com/v1/payments/${encodeURIComponent(reg.payment_key)}/cancel`,
      {
        method: "POST",
        headers: {
          Authorization: buildTossAuthHeader(secretKey),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ cancelReason }),
      }
    );

    const tossJson = (await tossRes.json().catch(() => ({}))) as {
      code?: string;
      message?: string;
    };

    if (!tossRes.ok) {
      await supabase.rpc("mark_registration_refunded", {
        p_registration_id: reg.id,
        p_refund_status: "failed",
        p_reason: `${tossJson.code || "CANCEL_ERROR"}: ${tossJson.message || "취소 실패"}`,
      });
      return NextResponse.json(
        {
          ok: false,
          message: tossJson.message || "PG 환불 처리에 실패했습니다.",
        },
        { status: 400 }
      );
    }

    await supabase.rpc("mark_registration_refunded", {
      p_registration_id: reg.id,
      p_refund_status: "refunded",
      p_reason: cancelReason,
    });

    return NextResponse.json({
      ok: true,
      refunded: true,
      message: "결제 취소 및 100% 환불이 완료되었습니다.",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "환불 처리 중 오류가 발생했습니다.";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
