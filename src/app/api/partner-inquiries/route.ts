import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      brandName?: string;
      contactInfo?: string;
      collabTypes?: unknown;
      details?: string;
    } | null;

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

    const { error } = await admin.from("partner_inquiries").insert({
      brand_name: brandName.slice(0, 120),
      contact_info: contactInfo.slice(0, 180),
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
