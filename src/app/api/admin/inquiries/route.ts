import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function parseCsvEnv(raw: string | undefined, lowercase = false): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((item) => (lowercase ? item.trim().toLowerCase() : item.trim()))
    .filter(Boolean);
}

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({
        ok: true,
        isAdmin: false,
        partnerInquiries: [],
        planInquiries: [],
      });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({
        ok: true,
        isAdmin: false,
        partnerInquiries: [],
        planInquiries: [],
      });
    }

    const adminUserIds = parseCsvEnv(process.env.ADMIN_USER_IDS, false);
    const adminEmails = parseCsvEnv(process.env.ADMIN_EMAILS, true);

    if (adminUserIds.length === 0 && adminEmails.length === 0) {
      return NextResponse.json({
        ok: true,
        isAdmin: false,
        partnerInquiries: [],
        planInquiries: [],
      });
    }

    const normalizedEmail = (user.email ?? "").trim().toLowerCase();
    const isAdmin =
      adminUserIds.includes(user.id) ||
      (Boolean(normalizedEmail) && adminEmails.includes(normalizedEmail));

    if (!isAdmin) {
      return NextResponse.json({
        ok: true,
        isAdmin: false,
        partnerInquiries: [],
        planInquiries: [],
      });
    }

    const admin = createAdminSupabaseClient();
    if (!admin) {
      return NextResponse.json({
        ok: true,
        isAdmin: true,
        partnerInquiries: [],
        planInquiries: [],
      });
    }

    const [partnerRes, planRes] = await Promise.all([
      admin
        .from("partner_inquiries")
        .select("id, brand_name, contact_info, collab_types, details, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      admin
        .from("plan_inquiries")
        .select(
          "id, user_id, plan_tier, host_name, contact_info, memo, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (partnerRes.error) {
      console.error(
        "[api/admin/inquiries] partner_inquiries error:",
        partnerRes.error.message
      );
    }
    if (planRes.error) {
      console.error(
        "[api/admin/inquiries] plan_inquiries error:",
        planRes.error.message
      );
    }

    return NextResponse.json({
      ok: true,
      isAdmin: true,
      partnerInquiries: partnerRes.data ?? [],
      planInquiries: planRes.data ?? [],
    });
  } catch (err) {
    console.error("[api/admin/inquiries] unexpected error:", err);
    return NextResponse.json({
      ok: true,
      isAdmin: false,
      partnerInquiries: [],
      planInquiries: [],
    });
  }
}
