import { NextResponse } from "next/server";
import { isTossTestMode } from "@/lib/payments";
import { buildTossAuthHeader, getTossSecretKey } from "@/lib/payments.server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type PlanTier = "plus" | "pro";

const ALLOWED_PLAN_AMOUNTS: Record<PlanTier, number> = {
  plus: 9900,
  pro: 29000,
};

const PLAN_ORDER_NAMES: Record<PlanTier, string> = {
  plus: "Back to Raw Plus 단일 세션 패스",
  pro: "Back to Raw Pro 월간 세션 패스",
};

function resolvePlanTier(rawPlan: string | undefined, orderId: string): PlanTier | null {
  const normalized = (rawPlan ?? "").trim().toLowerCase();
  if (normalized === "plus" || normalized === "pro") {
    return normalized;
  }
  const upperOrder = orderId.toUpperCase();
  if (upperOrder.startsWith("BTR-PLAN-PLUS-")) return "plus";
  if (upperOrder.startsWith("BTR-PLAN-PRO-")) return "pro";
  return null;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      paymentKey?: string;
      orderId?: string;
      amount?: number | string;
      plan?: string;
      buyerName?: string;
    } | null;

    const paymentKey = (body?.paymentKey ?? "").trim();
    const orderId = (body?.orderId ?? "").trim();
    const numericAmount = Number(body?.amount);

    if (!paymentKey || !orderId || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { ok: false, message: "결제 승인에 필요한 필수 정보가 누락되었습니다." },
        { status: 400 }
      );
    }

    if (!orderId.startsWith("BTR-PLAN-")) {
      return NextResponse.json(
        { ok: false, message: "유효하지 않은 유료 패스 주문번호입니다." },
        { status: 400 }
      );
    }

    const planTier = resolvePlanTier(body?.plan, orderId);
    if (!planTier || ALLOWED_PLAN_AMOUNTS[planTier] !== numericAmount) {
      return NextResponse.json(
        { ok: false, message: "결제 금액이 상품 정가와 일치하지 않습니다." },
        { status: 400 }
      );
    }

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
        amount: numericAmount,
      }),
      cache: "no-store",
    });

    const tossJson = (await tossRes.json().catch(() => ({}))) as {
      code?: string;
      message?: string;
      orderId?: string;
      orderName?: string;
      totalAmount?: number;
      method?: string;
      approvedAt?: string;
      receipt?: { url?: string | null } | null;
      customerName?: string | null;
      customerEmail?: string | null;
    };

    if (!tossRes.ok) {
      console.error(
        "[api/payments/plan-confirm] Toss confirm failed:",
        tossRes.status,
        tossJson.code,
        tossJson.message
      );
      return NextResponse.json(
        {
          ok: false,
          code: tossJson.code || "TOSS_CONFIRM_FAILED",
          message: tossJson.message || "결제 승인 처리 중 오류가 발생했습니다.",
        },
        { status: tossRes.status >= 400 && tossRes.status < 600 ? tossRes.status : 400 }
      );
    }

    const testMode = isTossTestMode();
    const resolvedOrderId = tossJson.orderId || orderId;
    const resolvedOrderName = tossJson.orderName || PLAN_ORDER_NAMES[planTier];
    const resolvedAmount =
      typeof tossJson.totalAmount === "number" ? tossJson.totalAmount : numericAmount;
    const resolvedMethod = tossJson.method || "카드";
    const resolvedApprovedAt = tossJson.approvedAt || new Date().toISOString();
    const receiptUrl = tossJson.receipt?.url ?? null;

    // Best-effort audit record into plan_inquiries (never blocks payment confirmation)
    try {
      const admin = createAdminSupabaseClient();
      if (admin) {
        let userId: string | null = null;
        let userEmail = "";
        try {
          const supabase = await createServerSupabaseClient();
          if (supabase) {
            const {
              data: { user },
            } = await supabase.auth.getUser();
            userId = user?.id ?? null;
            userEmail = user?.email ?? "";
          }
        } catch {
          // optional auth lookup
        }

        const hostName =
          (body?.buyerName ?? "").trim() ||
          (tossJson.customerName ?? "").trim() ||
          "유료 패스 구매자";
        const contactInfo =
          (tossJson.customerEmail ?? "").trim() ||
          userEmail ||
          "토스 결제 승인 완료";

        // Idempotency guard: skip duplicate insert & upgrade if orderId is already recorded
        const { data: existingAudit } = await admin
          .from("plan_inquiries")
          .select("id")
          .ilike("memo", `%orderId=${resolvedOrderId}%`)
          .limit(1);

        const alreadyRecorded = Boolean(existingAudit && existingAudit.length > 0);

        if (!alreadyRecorded) {
          await admin.from("plan_inquiries").insert({
            user_id: userId,
            plan_tier: planTier,
            host_name: hostName.slice(0, 120),
            contact_info: contactInfo.slice(0, 180),
            memo: `[결제승인 ${testMode ? "TEST" : "LIVE"}] orderId=${resolvedOrderId} · ${resolvedAmount.toLocaleString("ko-KR")}원 (${resolvedMethod})`,
          });

          // Best-effort host plan_tier upgrade ONLY for real live payments (block test-mode free upgrade)
          if (userId && !testMode) {
            if (planTier === "pro") {
              await admin
                .from("hosts")
                .update({ plan_tier: "pro" })
                .eq("owner_id", userId);
            } else if (planTier === "plus") {
              await admin
                .from("hosts")
                .update({ plan_tier: "plus" })
                .eq("owner_id", userId)
                .eq("plan_tier", "free");
            }
          }
        }
      }
    } catch (logErr) {
      console.error("[api/payments/plan-confirm] audit log skipped:", logErr);
    }

    return NextResponse.json({
      ok: true,
      isTestMode: testMode,
      orderId: resolvedOrderId,
      orderName: resolvedOrderName,
      totalAmount: resolvedAmount,
      method: resolvedMethod,
      approvedAt: resolvedApprovedAt,
      receiptUrl,
    });
  } catch (err) {
    console.error("[api/payments/plan-confirm] unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "결제 승인 확인 중 일시적인 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
