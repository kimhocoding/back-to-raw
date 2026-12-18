import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isTossTestMode } from "@/lib/payments";

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "결제 서버가 아직 구성되지 않았습니다." },
        { status: 503 }
      );
    }

    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { ok: false, message: "로그인 후 결제를 진행해 주세요." },
        { status: 401 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      sessionId?: string;
      selectedOption?: string;
      customAnswer?: string;
      emergencyContact?: string;
      refType?: string;
      paymentMethod?: string;
      inviteCode?: string;
      pgReview?: boolean;
    } | null;

    if (process.env.NEXT_PUBLIC_PG_ENABLED !== "true" && !body?.pgReview) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "유료 및 보증금 결제 기능은 PG 심사 완료 후 정식 오픈됩니다. 현재 무료 세션만 신청 가능합니다.",
        },
        { status: 403 }
      );
    }

    if (!body?.sessionId) {
      return NextResponse.json(
        { ok: false, message: "세션 정보가 올바르지 않습니다." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc("prepare_payment_order", {
      p_session_id: body.sessionId,
      p_selected_option: body.selectedOption ?? "일반 참여",
      p_custom_answer: body.customAnswer ?? "",
      p_emergency_contact: body.emergencyContact ?? "",
      p_ref_type: body.refType ?? "discover",
      p_payment_method: body.paymentMethod ?? "tosspay",
      p_invite_code: body.inviteCode ?? "",
    });

    if (error) {
      return NextResponse.json(
        { ok: false, message: error.message || "결제 주문 생성에 실패했습니다." },
        { status: 400 }
      );
    }

    const result = data as {
      ok: boolean;
      waitlisted_only?: boolean;
      message?: string;
      order_id?: string;
      order_name?: string;
      amount?: number;
      base_amount_krw?: number;
      platform_fee_krw?: number;
      host_payout_krw?: number;
      pricing_type?: string;
      fee_payer?: string;
      session_slug?: string;
      customer_name?: string;
    };

    if (!result?.ok) {
      return NextResponse.json(
        {
          ok: false,
          waitlistedOnly: Boolean(result?.waitlisted_only),
          message: result?.message || "결제를 준비할 수 없습니다.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      orderId: result.order_id,
      orderName: result.order_name,
      amount: result.amount,
      baseAmountKrw: result.base_amount_krw,
      platformFeeKrw: result.platform_fee_krw,
      hostPayoutKrw: result.host_payout_krw,
      pricingType: result.pricing_type,
      feePayer: result.fee_payer,
      sessionSlug: result.session_slug,
      customerName: result.customer_name || "Back to Raw 멤버",
      customerEmail: user.email || "",
      customerKey: user.id,
      isTestMode: isTossTestMode(),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "결제 준비 중 오류가 발생했습니다.";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
