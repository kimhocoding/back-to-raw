import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { mapTossMethodToLocal } from "@/lib/payments";
import { buildTossAuthHeader, getTossSecretKey } from "@/lib/payments.server";
import { dispatchSmartNotification } from "@/lib/alimtalk";
import { ScheduleType } from "@/lib/types";

async function cancelTossPayment(
  paymentKey: string,
  cancelReason: string,
  secretKey: string
): Promise<{ ok: boolean; message?: string }> {
  try {
    const res = await fetch(
      `https://api.tosspayments.com/v1/payments/${encodeURIComponent(paymentKey)}/cancel`,
      {
        method: "POST",
        headers: {
          Authorization: buildTossAuthHeader(secretKey),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ cancelReason }),
      }
    );
    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as { message?: string };
      return { ok: false, message: errJson.message || "PG 결제 취소 실패" };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "PG 결제 취소 통신 오류",
    };
  }
}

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
        { ok: false, message: "로그인 세션이 만료되었습니다. 다시 로그인해 주세요." },
        { status: 401 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      paymentKey?: string;
      orderId?: string;
      amount?: number | string;
    } | null;

    const paymentKey = body?.paymentKey?.trim();
    const orderId = body?.orderId?.trim();
    const amountNum = Number(body?.amount);

    if (!paymentKey || !orderId || !Number.isFinite(amountNum) || amountNum <= 0) {
      return NextResponse.json(
        { ok: false, message: "결제 승인 파라미터가 올바르지 않습니다." },
        { status: 400 }
      );
    }

    // 1. Verify order ownership and server-calculated expected_amount_krw (anti-tampering)
    const { data: order, error: orderErr } = await supabase
      .from("payment_orders")
      .select(
        "id, order_id, session_id, user_id, registration_id, payment_method, expected_amount_krw, status, receipt_url"
      )
      .eq("order_id", orderId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (orderErr || !order) {
      return NextResponse.json(
        { ok: false, message: "결제 주문 내역을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // Idempotent handling: if already paid, return success cleanly
    if (order.status === "paid" && order.registration_id) {
      const { data: sessionRow } = await supabase
        .from("sessions")
        .select("slug, title")
        .eq("id", order.session_id)
        .maybeSingle();
      const { data: regRow } = await supabase
        .from("registrations")
        .select("status, checkin_code")
        .eq("id", order.registration_id)
        .maybeSingle();

      return NextResponse.json({
        ok: true,
        alreadyPaid: true,
        status: regRow?.status || "confirmed",
        sessionSlug: sessionRow?.slug || "",
        sessionTitle: sessionRow?.title || "",
        registrationId: order.registration_id,
        checkinCode: regRow?.checkin_code || "",
        receiptUrl: order.receipt_url || null,
        amount: order.expected_amount_krw,
        message: "이미 결제가 완료된 세션 신청입니다.",
      });
    }

    if (order.status !== "ready") {
      return NextResponse.json(
        { ok: false, message: "이미 처리되었거나 취소된 결제 주문입니다." },
        { status: 400 }
      );
    }

    if (Number(order.expected_amount_krw) !== amountNum) {
      await supabase.rpc("mark_payment_order_failed", {
        p_order_id: orderId,
        p_reason: `결제 금액 불일치 (요청 ${amountNum}원 / 정상 ${order.expected_amount_krw}원)`,
      });
      return NextResponse.json(
        { ok: false, message: "결제 금액 검증에 실패했습니다. 다시 시도해 주세요." },
        { status: 400 }
      );
    }

    // 2. Call TossPayments v1 confirm API with Basic Auth
    const secretKey = getTossSecretKey();
    const tossRes = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST",
      headers: {
        Authorization: buildTossAuthHeader(secretKey),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        paymentKey,
        orderId,
        amount: order.expected_amount_krw,
      }),
    });

    const tossJson = (await tossRes.json().catch(() => ({}))) as {
      code?: string;
      message?: string;
      method?: string;
      easyPay?: { provider?: string };
      receipt?: { url?: string };
    };

    if (!tossRes.ok) {
      const failMessage = tossJson.message || "토스페이먼츠 결제 승인에 실패했습니다.";
      await supabase.rpc("mark_payment_order_failed", {
        p_order_id: orderId,
        p_reason: `${tossJson.code || "TOSS_ERROR"}: ${failMessage}`,
      });
      return NextResponse.json(
        { ok: false, code: tossJson.code, message: failMessage },
        { status: 400 }
      );
    }

    const receiptUrl = tossJson.receipt?.url || null;
    const localMethod = mapTossMethodToLocal(
      tossJson.method,
      tossJson.easyPay?.provider,
      order.payment_method
    );

    // 3. Atomically finalize registration & link payment order
    const { data: completeData, error: completeErr } = await supabase.rpc(
      "complete_paid_registration",
      {
        p_order_id: orderId,
        p_payment_key: paymentKey,
        p_receipt_url: receiptUrl,
        p_method: localMethod,
      }
    );

    const completeRes = (completeData || {}) as {
      ok?: boolean;
      status?: string;
      registration_id?: string;
      checkin_code?: string;
      session_slug?: string;
      receipt_url?: string | null;
      needs_auto_refund?: boolean;
      message?: string;
    };

    if (completeErr || !completeRes.ok) {
      // If capacity filled during checkout, trigger immediate Toss auto-refund
      if (completeRes.needs_auto_refund || completeErr) {
        const cancelRes = await cancelTossPayment(
          paymentKey,
          completeRes.message || "결제 진행 중 정원 마감으로 자동 취소",
          secretKey
        );
        return NextResponse.json(
          {
            ok: false,
            autoRefunded: cancelRes.ok,
            sessionSlug: completeRes.session_slug || "",
            message: cancelRes.ok
              ? completeRes.message || "정원이 마감되어 결제가 자동으로 전액 취소되었습니다."
              : "신청 확정 중 오류가 발생했습니다. 고객센터로 문의해 주세요.",
          },
          { status: 409 }
        );
      }

      return NextResponse.json(
        {
          ok: false,
          message: completeRes.message || "신청 확정 처리에 실패했습니다.",
        },
        { status: 400 }
      );
    }

    const { data: sessionRow } = await supabase
      .from("sessions")
      .select("title")
      .eq("id", order.session_id)
      .maybeSingle();

    // Non-blocking email notification dispatch (never slows down payment confirmation)
    if (completeRes.registration_id) {
      const eventType =
        completeRes.status === "pending_payment"
          ? "registration_pending"
          : "registration_confirmed";
      void (async () => {
        const { data: dispatchData } = await supabase.rpc(
          "get_notification_dispatch_targets",
          {
            p_session_id: order.session_id,
            p_registration_id: completeRes.registration_id,
          }
        );
        const target = (dispatchData ?? {}) as {
          ok?: boolean;
          session?: {
            id: string;
            slug: string;
            title: string;
            starts_at: string;
            schedule_type?: ScheduleType;
            next_occurrence_at?: string | null;
            location_name: string;
            region?: string;
            host_name?: string;
            host_owner_id?: string | null;
            host_email?: string;
            host_phone?: string;
          };
          registration?: {
            id: string;
            user_id: string;
            applicant_name: string;
            email: string;
            emergency_contact?: string;
            checkin_code?: string;
            selected_option?: string;
          };
        };
        if (!target.ok || !target.session || !target.registration) return;
        const sess = target.session;
        const reg = target.registration;

        const gRes = await dispatchSmartNotification({
          payload: {
            eventType,
            recipientName: reg.applicant_name || "러너",
            sessionTitle: sess.title,
            sessionSlug: sess.slug,
            sessionId: sess.id,
            startsAt: sess.starts_at,
            scheduleType: sess.schedule_type,
            nextOccurrenceAt: sess.next_occurrence_at,
            locationName: sess.location_name,
            region: sess.region,
            hostName: sess.host_name,
            checkinCode: reg.checkin_code,
            selectedOption: reg.selected_option,
          },
          email: reg.email,
          phone: reg.emergency_contact,
        });
        await supabase.from("notification_logs").insert({
          session_id: sess.id,
          registration_id: reg.id,
          recipient_user_id: reg.user_id,
          recipient_email: gRes.recipientContact,
          channel: gRes.channel,
          event_type: eventType,
          status: gRes.status,
          subject: gRes.subject,
          error_message: gRes.errorMessage,
        });

        if (
          (sess.host_email || sess.host_phone) &&
          sess.host_owner_id &&
          sess.host_owner_id !== reg.user_id
        ) {
          const hRes = await dispatchSmartNotification({
            payload: {
              eventType: "host_new_applicant",
              recipientName: sess.host_name || "호스트",
              applicantName: reg.applicant_name || "러너",
              sessionTitle: sess.title,
              sessionSlug: sess.slug,
              sessionId: sess.id,
              startsAt: sess.starts_at,
              scheduleType: sess.schedule_type,
              nextOccurrenceAt: sess.next_occurrence_at,
              locationName: sess.location_name,
              region: sess.region,
              hostName: sess.host_name,
              checkinCode: reg.checkin_code,
              selectedOption: reg.selected_option,
            },
            email: sess.host_email,
            phone: sess.host_phone,
          });
          await supabase.from("notification_logs").insert({
            session_id: sess.id,
            registration_id: reg.id,
            recipient_user_id: sess.host_owner_id,
            recipient_email: hRes.recipientContact,
            channel: hRes.channel,
            event_type: "host_new_applicant",
            status: hRes.status,
            subject: hRes.subject,
            error_message: hRes.errorMessage,
          });
        }
      })().catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      status: completeRes.status || "confirmed",
      sessionSlug: completeRes.session_slug || "",
      sessionTitle: sessionRow?.title || "",
      registrationId: completeRes.registration_id,
      checkinCode: completeRes.checkin_code || "",
      receiptUrl: completeRes.receipt_url || receiptUrl,
      amount: order.expected_amount_krw,
      message: completeRes.message || "결제 및 참여 확정이 완료되었습니다.",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "결제 승인 중 오류가 발생했습니다.";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
