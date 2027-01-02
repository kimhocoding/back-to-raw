import { NextResponse } from "next/server";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { dispatchSmartNotification } from "@/lib/alimtalk";
import { getEffectiveSessionStart } from "@/lib/format";
import { ScheduleType } from "@/lib/types";

export async function GET(request: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET?.trim();
    if (!cronSecret) {
      return NextResponse.json(
        { ok: false, message: "CRON_SECRET is not configured" },
        { status: 503 }
      );
    }
    const authHeader = request.headers.get("authorization") || "";
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { ok: false, message: "Unauthorized cron request" },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({
        ok: true,
        skipped: true,
        reason: "SUPABASE_SERVICE_ROLE_KEY not configured",
        sentCount: 0,
      });
    }

    const admin = createSupabaseAdmin(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const reqUrl = new URL(request.url);
    const windowMode = reqUrl.searchParams.get("window") || "24h";
    const nowMs = Date.now();
    const windowStartMs =
      windowMode === "3h" ? nowMs + 2 * 60 * 60 * 1000 : nowMs;
    const windowEndMs =
      windowMode === "3h"
        ? nowMs + 4 * 60 * 60 * 1000
        : nowMs + 24 * 60 * 60 * 1000;

    const { data: openSessions, error: sessErr } = await admin
      .from("sessions")
      .select(
        "id, slug, title, starts_at, schedule_type, next_occurrence_at, location_name, region, auto_alimtalk_settings"
      )
      .eq("status", "open");

    if (sessErr) {
      console.error("[cron/reminders] sessions query error:", sessErr.message);
      return NextResponse.json(
        { ok: false, message: sessErr.message },
        { status: 500 }
      );
    }

    const dueSessions = (openSessions ?? []).filter((s) => {
      const autoSettings = s.auto_alimtalk_settings as
        | Record<string, unknown>
        | null
        | undefined;
      if (autoSettings && autoSettings.reminder === false) {
        return false;
      }
      const effectiveIso = getEffectiveSessionStart(
        {
          scheduleType: (s.schedule_type ?? "short") as ScheduleType,
          startsAt: s.starts_at,
          nextOccurrenceAt: s.next_occurrence_at ?? undefined,
        },
        nowMs
      );
      const startMs = new Date(effectiveIso).getTime();
      return !Number.isNaN(startMs) && startMs >= windowStartMs && startMs <= windowEndMs;
    });

    if (dueSessions.length === 0) {
      return NextResponse.json({
        ok: true,
        dueSessions: 0,
        sentCount: 0,
        alimtalkCount: 0,
        emailCount: 0,
        skippedNoKey: 0,
        failedCount: 0,
      });
    }

    let sentCount = 0;
    let alimtalkCount = 0;
    let emailCount = 0;
    let skippedNoKey = 0;
    let failedCount = 0;

    for (const sess of dueSessions) {
      const { data: regs } = await admin
        .from("registrations")
        .select(
          "id, user_id, applicant_name, emergency_contact, checkin_code, selected_option"
        )
        .eq("session_id", sess.id)
        .eq("status", "confirmed");

      if (!regs || regs.length === 0) continue;

      const regIds = regs.map((r) => r.id);
      const { data: existingLogs } = await admin
        .from("notification_logs")
        .select("registration_id")
        .in("registration_id", regIds)
        .eq("event_type", "dday_reminder")
        .eq("status", "sent");

      const alreadySentIds = new Set(
        (existingLogs ?? []).map((l) => l.registration_id as string)
      );

      const userIds = Array.from(new Set(regs.map((r) => r.user_id)));
      const { data: profiles } = await admin
        .from("profiles")
        .select("id, email, emergency_contact")
        .in("id", userIds);

      const profileMap = new Map<string, { email: string; phone: string }>(
        (profiles ?? []).map((p) => [
          p.id as string,
          {
            email: (p.email as string) || "",
            phone: (p.emergency_contact as string) || "",
          },
        ])
      );

      for (const reg of regs) {
        if (alreadySentIds.has(reg.id)) continue;
        const prof = profileMap.get(reg.user_id);
        let recipientEmail = prof?.email || "";
        const recipientPhone =
          (reg.emergency_contact as string)?.trim() || prof?.phone || "";
        if (!recipientEmail) {
          const { data: authUser } = await admin.auth.admin.getUserById(reg.user_id);
          recipientEmail = authUser?.user?.email || "";
        }

        const result = await dispatchSmartNotification({
          payload: {
            eventType: "dday_reminder",
            recipientName: reg.applicant_name || "러너",
            sessionTitle: sess.title,
            sessionSlug: sess.slug,
            sessionId: sess.id,
            startsAt: sess.starts_at,
            scheduleType: (sess.schedule_type ?? "short") as ScheduleType,
            nextOccurrenceAt: sess.next_occurrence_at,
            locationName: sess.location_name,
            region: sess.region,
            checkinCode: reg.checkin_code,
            selectedOption: reg.selected_option,
          },
          email: recipientEmail,
          phone: recipientPhone,
        });

        if (result.status === "sent") {
          sentCount += 1;
          if (result.channel === "alimtalk") alimtalkCount += 1;
          else emailCount += 1;
        } else if (result.status === "skipped_no_key") {
          skippedNoKey += 1;
        } else {
          failedCount += 1;
        }

        await admin.from("notification_logs").insert({
          session_id: sess.id,
          registration_id: reg.id,
          recipient_user_id: reg.user_id,
          recipient_email: result.recipientContact,
          channel: result.channel,
          event_type: "dday_reminder",
          status: result.status,
          subject: result.subject,
          error_message: result.errorMessage,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      dueSessions: dueSessions.length,
      sentCount,
      alimtalkCount,
      emailCount,
      skippedNoKey,
      failedCount,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "리마인더 크론 처리 중 오류가 발생했습니다.";
    console.error("[cron/reminders] unexpected error:", message);
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
