import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";
import { normalizeKoreanPhone } from "@/lib/alimtalk";

export const dynamic = "force-dynamic";

function maskPhone(digits: string | null): string {
  if (!digits) return "";
  if (/^01\d{8,9}$/.test(digits)) {
    return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
  }
  return "";
}

export interface PastAttendeeItem {
  userId: string;
  name: string;
  maskedPhone: string;
  hasPhone: boolean;
  hasEmail: boolean;
  visitCount: number;
  lastSessionAt: string;
}

/**
 * GET /api/notifications/past-attendees?sessionId=<uuid>
 * Returns deduplicated past confirmed/attended members from the host's other sessions,
 * excluding users who have already registered for the current session.
 * Never exposes raw phone numbers or raw emails.
 */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "서버가 구성되지 않았습니다." },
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

    const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim();
    if (!sessionId) {
      return NextResponse.json(
        { ok: false, message: "세션 ID가 필요합니다." },
        { status: 400 }
      );
    }

    const { data: staffCheck, error: staffErr } = await supabase.rpc(
      "is_session_staff",
      {
        p_session_id: sessionId,
        p_uid: user.id,
      }
    );
    if (staffErr) {
      console.error("[past-attendees GET] is_session_staff error:", staffErr);
    }
    if (!staffCheck) {
      return NextResponse.json(
        {
          ok: false,
          message: "세션 호스트 또는 운영진만 과거 참여자를 조회할 수 있습니다.",
        },
        { status: 403 }
      );
    }

    const db = createAdminSupabaseClient() ?? supabase;

    // 1. Current session host_id + active registrants (exclude cancelled)
    const [sessionRes, currentRegsRes] = await Promise.all([
      db
        .from("sessions")
        .select("id, host_id")
        .eq("id", sessionId)
        .maybeSingle(),
      db
        .from("registrations")
        .select("user_id, emergency_contact, status")
        .eq("session_id", sessionId)
        .neq("status", "cancelled"),
    ]);

    if (sessionRes.error || !sessionRes.data) {
      return NextResponse.json(
        { ok: false, message: "세션 정보를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const hostId = sessionRes.data.host_id as string;
    const currentUserIds = new Set<string>();
    const currentPhones = new Set<string>();

    for (const row of currentRegsRes.data ?? []) {
      if (row.user_id) currentUserIds.add(row.user_id as string);
      const norm = normalizeKoreanPhone(
        row.emergency_contact as string | null | undefined
      );
      if (norm) currentPhones.add(norm);
    }

    // 2. Other sessions by the same host
    const { data: otherSessions, error: otherErr } = await db
      .from("sessions")
      .select("id")
      .eq("host_id", hostId)
      .neq("id", sessionId);

    if (otherErr) {
      return NextResponse.json(
        { ok: false, message: otherErr.message },
        { status: 500 }
      );
    }

    const pastSessionIds = (otherSessions ?? []).map((s) => s.id as string);
    if (pastSessionIds.length === 0) {
      return NextResponse.json({
        ok: true,
        pastSessionCount: 0,
        items: [] as PastAttendeeItem[],
      });
    }

    // 3. Past confirmed/attended registrations
    const { data: pastRegs, error: pastRegsErr } = await db
      .from("registrations")
      .select("session_id, user_id, applicant_name, emergency_contact, created_at")
      .in("session_id", pastSessionIds)
      .in("status", ["confirmed", "attended"])
      .order("created_at", { ascending: false });

    if (pastRegsErr) {
      return NextResponse.json(
        { ok: false, message: pastRegsErr.message },
        { status: 500 }
      );
    }

    const candidateUserIds = Array.from(
      new Set(
        (pastRegs ?? [])
          .map((r) => r.user_id as string | null)
          .filter((id): id is string => Boolean(id))
      )
    );

    if (candidateUserIds.length === 0) {
      return NextResponse.json({
        ok: true,
        pastSessionCount: pastSessionIds.length,
        items: [] as PastAttendeeItem[],
      });
    }

    // 4. Enrich from profiles
    const { data: profilesData } = await db
      .from("profiles")
      .select("id, display_name, email, emergency_contact")
      .in("id", candidateUserIds);

    const profileMap = new Map<
      string,
      { displayName: string; email: string; phone: string | null }
    >();
    for (const p of profilesData ?? []) {
      profileMap.set(p.id as string, {
        displayName: (p.display_name as string | null)?.trim() || "",
        email: (p.email as string | null)?.trim() || "",
        phone: normalizeKoreanPhone(p.emergency_contact as string | null | undefined),
      });
    }

    // Also exclude phones belonging to current session registrants' profiles
    if (currentUserIds.size > 0) {
      const { data: currentProfiles } = await db
        .from("profiles")
        .select("emergency_contact")
        .in("id", Array.from(currentUserIds));
      for (const p of currentProfiles ?? []) {
        const norm = normalizeKoreanPhone(
          p.emergency_contact as string | null | undefined
        );
        if (norm) currentPhones.add(norm);
      }
    }

    // 5. Deduplicate by user_id & count distinct sessions
    interface Aggregated {
      userId: string;
      name: string;
      phone: string | null;
      email: string;
      sessionIds: Set<string>;
      lastSessionAt: string;
    }

    const aggMap = new Map<string, Aggregated>();

    for (const reg of pastRegs ?? []) {
      const uid = reg.user_id as string | null;
      if (!uid) continue;

      const prof = profileMap.get(uid);
      const regPhone = normalizeKoreanPhone(
        reg.emergency_contact as string | null | undefined
      );
      const bestPhone = regPhone || prof?.phone || null;
      const bestEmail = prof?.email || "";
      const bestName =
        (reg.applicant_name as string | null)?.trim() ||
        prof?.displayName ||
        "참가자";
      const createdAt = (reg.created_at as string) || "";
      const sid = reg.session_id as string;

      const existing = aggMap.get(uid);
      if (!existing) {
        aggMap.set(uid, {
          userId: uid,
          name: bestName,
          phone: bestPhone,
          email: bestEmail,
          sessionIds: new Set([sid]),
          lastSessionAt: createdAt,
        });
      } else {
        existing.sessionIds.add(sid);
        if (!existing.phone && bestPhone) existing.phone = bestPhone;
        if (!existing.email && bestEmail) existing.email = bestEmail;
        if (createdAt > existing.lastSessionAt) {
          existing.lastSessionAt = createdAt;
        }
      }
    }

    const items: PastAttendeeItem[] = [];
    for (const entry of aggMap.values()) {
      if (currentUserIds.has(entry.userId)) continue;
      if (entry.phone && currentPhones.has(entry.phone)) continue;
      if (!entry.phone && !entry.email) continue;

      items.push({
        userId: entry.userId,
        name: entry.name,
        maskedPhone: maskPhone(entry.phone),
        hasPhone: Boolean(entry.phone),
        hasEmail: Boolean(entry.email),
        visitCount: entry.sessionIds.size,
        lastSessionAt: entry.lastSessionAt,
      });
    }

    items.sort((a, b) => {
      if (b.visitCount !== a.visitCount) return b.visitCount - a.visitCount;
      return b.lastSessionAt.localeCompare(a.lastSessionAt);
    });

    return NextResponse.json({
      ok: true,
      pastSessionCount: pastSessionIds.length,
      items,
    });
  } catch (err) {
    console.error("[past-attendees GET] unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "과거 참여자 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
