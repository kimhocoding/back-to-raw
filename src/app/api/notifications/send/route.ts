import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NotificationEventType } from "@/lib/notifications";
import { dispatchSmartNotification } from "@/lib/alimtalk";
import { ScheduleType } from "@/lib/types";

interface DispatchSessionInfo {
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
}

interface DispatchRegInfo {
  id: string;
  user_id: string;
  applicant_name: string;
  email: string;
  emergency_contact?: string;
  checkin_code?: string;
  selected_option?: string;
  status?: string;
}

interface DispatchTargetRow {
  registration_id: string;
  user_id: string;
  applicant_name: string;
  email: string;
  emergency_contact?: string;
  checkin_code?: string;
  selected_option?: string;
}

const VALID_EVENTS = new Set<NotificationEventType>([
  "registration_confirmed",
  "registration_pending",
  "host_new_applicant",
  "status_approved",
  "status_cancelled",
  "dday_reminder",
]);

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "알림 서버가 구성되지 않았습니다." },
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
      eventType?: NotificationEventType;
      registrationId?: string;
      sessionId?: string;
    } | null;

    const eventType = body?.eventType;
    if (!eventType || !VALID_EVENTS.has(eventType)) {
      return NextResponse.json(
        { ok: false, message: "유효하지 않은 알림 이벤트 유형입니다." },
        { status: 400 }
      );
    }

    // Bulk D-Day Reminder (Host / Staff manual trigger)
    if (eventType === "dday_reminder") {
      const sessionId = body?.sessionId?.trim();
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
        console.error("[notifications/send] is_session_staff error:", staffErr);
      }
      if (!staffCheck) {
        return NextResponse.json(
          { ok: false, message: "해당 세션의 호스트 또는 운영진만 리마인더를 발송할 수 있습니다." },
          { status: 403 }
        );
      }

      const { data: rpcData, error: rpcErr } = await supabase.rpc(
        "get_notification_dispatch_targets",
        {
          p_session_id: sessionId,
          p_registration_id: null,
        }
      );

      const payload = (rpcData ?? {}) as {
        ok?: boolean;
        message?: string;
        session?: DispatchSessionInfo;
        targets?: DispatchTargetRow[];
      };

      if (rpcErr || !payload.ok || !payload.session) {
        return NextResponse.json(
          {
            ok: false,
            message: rpcErr?.message || payload.message || "리마인더 대상 조회에 실패했습니다.",
          },
          { status: 400 }
        );
      }

      const targets = payload.targets ?? [];
      if (targets.length === 0) {
        return NextResponse.json({
          ok: true,
          sentCount: 0,
          alimtalkCount: 0,
          emailCount: 0,
          skippedNoKey: 0,
          failedCount: 0,
          message: "발송할 확정 참가자가 없거나 이미 모두 리마인더를 받았습니다.",
        });
      }

      let sentCount = 0;
      let alimtalkCount = 0;
      let emailCount = 0;
      let skippedNoKey = 0;
      let failedCount = 0;
      const sess = payload.session;

      for (const target of targets) {
        const result = await dispatchSmartNotification({
          payload: {
            eventType: "dday_reminder",
            recipientName: target.applicant_name || "러너",
            sessionTitle: sess.title,
            sessionSlug: sess.slug,
            sessionId: sess.id,
            startsAt: sess.starts_at,
            scheduleType: sess.schedule_type,
            nextOccurrenceAt: sess.next_occurrence_at,
            locationName: sess.location_name,
            region: sess.region,
            hostName: sess.host_name,
            checkinCode: target.checkin_code,
            selectedOption: target.selected_option,
          },
          email: target.email,
          phone: target.emergency_contact,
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

        const { error: logErr } = await supabase.from("notification_logs").insert({
          session_id: sess.id,
          registration_id: target.registration_id,
          recipient_user_id: target.user_id,
          recipient_email: result.recipientContact,
          channel: result.channel,
          event_type: "dday_reminder",
          status: result.status,
          subject: result.subject,
          error_message: result.errorMessage,
        });
        if (logErr) {
          console.error("[notifications/send] log insert error:", logErr.message);
        }
      }

      const channelSummary =
        alimtalkCount > 0 && emailCount > 0
          ? `알림톡 ${alimtalkCount}건 · 이메일 ${emailCount}건`
          : alimtalkCount > 0
            ? `알림톡 ${alimtalkCount}건`
            : `이메일 ${emailCount}건`;

      const message =
        skippedNoKey > 0 && sentCount === 0
          ? `확정 참가자 ${skippedNoKey}명의 리마인더가 기록되었습니다. (SOLAPI/RESEND 키 설정 시 즉시 발송)`
          : `확정 참가자 ${sentCount}명에게 D-Day 리마인더(${channelSummary})를 발송했습니다.${
              failedCount > 0 ? ` (실패 ${failedCount}건)` : ""
            }`;

      return NextResponse.json({
        ok: true,
        sentCount,
        alimtalkCount,
        emailCount,
        skippedNoKey,
        failedCount,
        message,
      });
    }

    // Single-registration event notification
    let registrationId = body?.registrationId?.trim();
    const sessionIdParam = body?.sessionId?.trim();

    if (!registrationId && sessionIdParam) {
      const { data: latestReg } = await supabase
        .from("registrations")
        .select("id")
        .eq("session_id", sessionIdParam)
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      registrationId = latestReg?.id;
    }

    if (!registrationId) {
      return NextResponse.json(
        { ok: false, message: "알림 대상 신청 ID가 필요합니다." },
        { status: 400 }
      );
    }

    const { data: rpcData, error: rpcErr } = await supabase.rpc(
      "get_notification_dispatch_targets",
      {
        p_session_id: sessionIdParam || null,
        p_registration_id: registrationId,
      }
    );

    const payload = (rpcData ?? {}) as {
      ok?: boolean;
      message?: string;
      session?: DispatchSessionInfo;
      registration?: DispatchRegInfo;
    };

    if (rpcErr || !payload.ok || !payload.session || !payload.registration) {
      return NextResponse.json(
        {
          ok: false,
          message: rpcErr?.message || payload.message || "알림 대상 조회에 실패했습니다.",
        },
        { status: 403 }
      );
    }

    const sess = payload.session;
    const reg = payload.registration;

    if (eventType === "status_approved" || eventType === "status_cancelled") {
      const isSelf = reg.user_id === user.id;
      if (!isSelf) {
        const { data: staffCheck, error: staffErr } = await supabase.rpc(
          "is_session_staff",
          {
            p_session_id: sess.id,
            p_uid: user.id,
          }
        );
        if (staffErr) {
          console.error("[notifications/send] is_session_staff error:", staffErr);
        }
        if (!staffCheck) {
          return NextResponse.json(
            { ok: false, message: "알림 발송 권한이 없습니다." },
            { status: 403 }
          );
        }
      }
    }

    // 1) Guest notification (Alimtalk first → Email automatic fallback)
    const guestResult = await dispatchSmartNotification({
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

    const { error: guestLogErr } = await supabase.from("notification_logs").insert({
      session_id: sess.id,
      registration_id: reg.id,
      recipient_user_id: reg.user_id,
      recipient_email: guestResult.recipientContact,
      channel: guestResult.channel,
      event_type: eventType,
      status: guestResult.status,
      subject: guestResult.subject,
      error_message: guestResult.errorMessage,
    });
    if (guestLogErr) {
      console.error("[notifications/send] guest log insert error:", guestLogErr.message);
    }

    // 2) Host notification on new application
    let hostStatus: string | undefined;
    if (
      (eventType === "registration_confirmed" || eventType === "registration_pending") &&
      (sess.host_email || sess.host_phone) &&
      sess.host_owner_id &&
      sess.host_owner_id !== reg.user_id
    ) {
      const hostResult = await dispatchSmartNotification({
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
      hostStatus = hostResult.status;

      const { error: hostLogErr } = await supabase.from("notification_logs").insert({
        session_id: sess.id,
        registration_id: reg.id,
        recipient_user_id: sess.host_owner_id,
        recipient_email: hostResult.recipientContact,
        channel: hostResult.channel,
        event_type: "host_new_applicant",
        status: hostResult.status,
        subject: hostResult.subject,
        error_message: hostResult.errorMessage,
      });
      if (hostLogErr) {
        console.error("[notifications/send] host log insert error:", hostLogErr.message);
      }
    }

    return NextResponse.json({
      ok: true,
      channel: guestResult.channel,
      status: guestResult.status,
      hostStatus,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "알림 발송 중 오류가 발생했습니다.";
    console.error("[notifications/send] unexpected error:", message);
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
