import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NotificationEventType } from "@/lib/notifications";
import {
  dispatchSmartNotification,
  isBrandMessageEvent,
  isKstNightRestricted,
} from "@/lib/alimtalk";
import { ScheduleType } from "@/lib/types";

export const dynamic = "force-dynamic";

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
  status?: string;
  email: string;
  emergency_contact?: string;
  checkin_code?: string;
  selected_option?: string;
}

type BulkAudience = "confirmed" | "pending" | "all" | "selected";

const VALID_EVENTS = new Set<NotificationEventType>([
  "registration_confirmed",
  "registration_pending",
  "host_new_applicant",
  "status_approved",
  "status_cancelled",
  "dday_reminder",
  "host_notice",
]);

const BULK_ALLOWED_EVENTS = new Set<NotificationEventType>([
  "host_notice",
  "dday_reminder",
  "registration_confirmed",
  "registration_pending",
]);

const MAX_MANUAL_BATCHES_PER_24H = 5;
const MIN_BATCH_COOLDOWN_MS = 60 * 1000;
const MIN_SCHEDULE_LEAD_MS = 60 * 1000;
const MAX_SCHEDULE_WINDOW_MS = 180 * 24 * 60 * 60 * 1000;

function formatKstShortDateTime(date: Date): string {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const mm = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(kst.getUTCDate()).padStart(2, "0");
  const hh = String(kst.getUTCHours()).padStart(2, "0");
  const min = String(kst.getUTCMinutes()).padStart(2, "0");
  return `${mm}/${dd} ${hh}:${min}`;
}

function maskRecipientContact(raw: string): string {
  const cleaned = (raw || "").trim();
  if (!cleaned) return "-";
  if (/^01\d{8,9}$/.test(cleaned)) {
    return `${cleaned.slice(0, 3)}-****-${cleaned.slice(-4)}`;
  }
  const atIdx = cleaned.indexOf("@");
  if (atIdx > 1) {
    return `${cleaned.slice(0, 2)}***${cleaned.slice(atIdx)}`;
  }
  return cleaned;
}

function countDistinctManualBatches(
  rows: Array<{ batch_id?: string | null; created_at: string }>
): { batchCount: number; latestCreatedMs: number | null } {
  const seenBatchIds = new Set<string>();
  const legacyBuckets = new Set<number>();
  let latestCreatedMs: number | null = null;

  for (const row of rows) {
    const ms = new Date(row.created_at).getTime();
    if (!Number.isNaN(ms) && (latestCreatedMs === null || ms > latestCreatedMs)) {
      latestCreatedMs = ms;
    }
    const bid = (row.batch_id || "").trim();
    if (bid) {
      seenBatchIds.add(bid);
    } else if (!Number.isNaN(ms)) {
      legacyBuckets.add(Math.floor(ms / 15000));
    }
  }

  return {
    batchCount: seenBatchIds.size + legacyBuckets.size,
    latestCreatedMs,
  };
}

/**
 * GET /api/notifications/send?sessionId=<uuid>
 * Returns recent 20 notification_logs for host/staff + 24h manual batch quota usage.
 */
export async function GET(req: NextRequest) {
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
      console.error("[notifications/send GET] is_session_staff error:", staffErr);
    }
    if (!staffCheck) {
      return NextResponse.json(
        { ok: false, message: "세션 호스트 또는 운영진만 발송 이력을 조회할 수 있습니다." },
        { status: 403 }
      );
    }

    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [logsRes, recentManualRes, regsRes] = await Promise.all([
      supabase
        .from("notification_logs")
        .select(
          "id, session_id, registration_id, recipient_email, channel, event_type, status, subject, error_message, batch_id, created_at"
        )
        .eq("session_id", sessionId)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("notification_logs")
        .select("batch_id, event_type, created_at")
        .eq("session_id", sessionId)
        .gte("created_at", since24h)
        .or("batch_id.neq.,event_type.eq.host_notice,event_type.eq.dday_reminder")
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("registrations")
        .select("id, applicant_name")
        .eq("session_id", sessionId),
    ]);

    if (logsRes.error) {
      return NextResponse.json(
        { ok: false, message: logsRes.error.message },
        { status: 500 }
      );
    }

    const nameByRegId = new Map<string, string>();
    for (const r of regsRes.data ?? []) {
      nameByRegId.set(r.id, r.applicant_name || "참가자");
    }

    const { batchCount } = countDistinctManualBatches(recentManualRes.data ?? []);

    const logs = (logsRes.data ?? []).map((row) => ({
      id: row.id,
      registrationId: row.registration_id,
      recipientName: row.registration_id
        ? nameByRegId.get(row.registration_id) || "참가자"
        : "호스트",
      recipientContact: maskRecipientContact(row.recipient_email || ""),
      channel: row.channel as "alimtalk" | "email",
      eventType: row.event_type as NotificationEventType,
      status: row.status as "sent" | "skipped_no_key" | "failed",
      subject: row.subject || "",
      errorMessage: row.error_message || "",
      batchId: row.batch_id || "",
      createdAt: row.created_at,
    }));

    return NextResponse.json({
      ok: true,
      logs,
      batchesLast24h: batchCount,
      maxBatchesPer24h: MAX_MANUAL_BATCHES_PER_24H,
    });
  } catch (err) {
    console.error("[notifications/send GET] unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "발송 이력 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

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
      audience?: BulkAudience;
      registrationIds?: string[];
      customMessage?: string;
      scheduledAt?: string;
    } | null;

    const eventType = body?.eventType;
    if (!eventType || !VALID_EVENTS.has(eventType)) {
      return NextResponse.json(
        { ok: false, message: "유효하지 않은 알림 이벤트 유형입니다." },
        { status: 400 }
      );
    }

    const isBulkManualDispatch =
      eventType === "host_notice" ||
      eventType === "dday_reminder" ||
      (Boolean(body?.audience) &&
        !body?.registrationId &&
        BULK_ALLOWED_EVENTS.has(eventType));

    // ============================================================
    // 1. HOST / STAFF MANUAL BULK DISPATCH (Alimtalk Center & D-Day)
    // ============================================================
    if (isBulkManualDispatch) {
      const sessionId = body?.sessionId?.trim();
      if (!sessionId) {
        return NextResponse.json(
          { ok: false, message: "세션 ID가 필요합니다." },
          { status: 400 }
        );
      }

      const customMessage = (body?.customMessage ?? "").trim();
      if (eventType === "host_notice") {
        if (!customMessage) {
          return NextResponse.json(
            { ok: false, message: "공지 내용을 입력해 주세요." },
            { status: 400 }
          );
        }
        if (customMessage.length > 300) {
          return NextResponse.json(
            { ok: false, message: "공지 내용은 최대 300자까지 입력할 수 있습니다." },
            { status: 400 }
          );
        }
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
          {
            ok: false,
            message: "해당 세션의 호스트 또는 운영진만 일괄 알림을 발송할 수 있습니다.",
          },
          { status: 403 }
        );
      }

      const rawScheduledAt =
        typeof body?.scheduledAt === "string" ? body.scheduledAt.trim() : "";
      let scheduledDateObj: Date | null = null;

      if (rawScheduledAt) {
        const dt = new Date(rawScheduledAt);
        if (Number.isNaN(dt.getTime())) {
          return NextResponse.json(
            { ok: false, message: "유효하지 않은 예약 일시입니다." },
            { status: 400 }
          );
        }
        const nowMs = Date.now();
        if (
          dt.getTime() < nowMs + MIN_SCHEDULE_LEAD_MS ||
          dt.getTime() > nowMs + MAX_SCHEDULE_WINDOW_MS
        ) {
          return NextResponse.json(
            {
              ok: false,
              message:
                "예약 시간은 현재 시각보다 최소 1분 이후, 6개월 이내로 설정해 주세요.",
            },
            { status: 400 }
          );
        }
        if (isBrandMessageEvent(eventType) && isKstNightRestricted(dt)) {
          return NextResponse.json(
            {
              ok: false,
              message:
                "브랜드 메시지는 20:50 ~ 다음 날 08:00 야간 발송이 제한됩니다. 08:00 ~ 20:49 사이로 예약해 주세요.",
            },
            { status: 400 }
          );
        }
        scheduledDateObj = dt;
      } else if (isBrandMessageEvent(eventType) && isKstNightRestricted(new Date())) {
        return NextResponse.json(
          {
            ok: false,
            message:
              "현장 공지(브랜드 메시지)는 20:50 ~ 다음 날 08:00 야간 발송이 제한됩니다. '예약 발송'으로 오전 08:00 이후로 예약해 주세요.",
          },
          { status: 400 }
        );
      }

      // Spam & Cost Bomb Defense Guard:
      // 1) Block duplicate manual batch within 60 seconds
      // 2) Cap manual batches per session to 5 within rolling 24 hours
      const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { data: recentManualRows, error: guardErr } = await supabase
        .from("notification_logs")
        .select("batch_id, event_type, created_at")
        .eq("session_id", sessionId)
        .gte("created_at", since24h)
        .or("batch_id.neq.,event_type.eq.host_notice,event_type.eq.dday_reminder")
        .order("created_at", { ascending: false })
        .limit(200);

      if (guardErr) {
        console.error("[notifications/send] rate-limit query error:", guardErr.message);
      } else if (recentManualRows && recentManualRows.length > 0) {
        const { batchCount, latestCreatedMs } = countDistinctManualBatches(recentManualRows);
        if (
          latestCreatedMs !== null &&
          Date.now() - latestCreatedMs < MIN_BATCH_COOLDOWN_MS
        ) {
          const waitSec = Math.max(
            1,
            Math.ceil((MIN_BATCH_COOLDOWN_MS - (Date.now() - latestCreatedMs)) / 1000)
          );
          return NextResponse.json(
            {
              ok: false,
              message: `중복 발송 방지를 위해 ${waitSec}초 뒤에 다시 발송할 수 있습니다.`,
            },
            { status: 429 }
          );
        }
        if (batchCount >= MAX_MANUAL_BATCHES_PER_24H) {
          return NextResponse.json(
            {
              ok: false,
              message: `스팸 및 과금 방지를 위해 세션당 24시간 내 일괄 발송은 최대 ${MAX_MANUAL_BATCHES_PER_24H}회까지 가능합니다.`,
            },
            { status: 429 }
          );
        }
      }

      const audience: BulkAudience = body?.audience ?? "confirmed";
      const selectedIds = Array.isArray(body?.registrationIds)
        ? body!.registrationIds.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
        : [];

      if (audience === "selected" && selectedIds.length === 0) {
        return NextResponse.json(
          { ok: false, message: "발송할 참가자를 1명 이상 선택해 주세요." },
          { status: 400 }
        );
      }

      const isLegacyDdayQuickCall = eventType === "dday_reminder" && !body?.audience;

      const { data: rpcData, error: rpcErr } = await supabase.rpc(
        "get_notification_dispatch_targets",
        {
          p_session_id: sessionId,
          p_registration_id: null,
          p_include_all_statuses: !isLegacyDdayQuickCall,
          p_registration_ids: audience === "selected" ? selectedIds : null,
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
            message: rpcErr?.message || payload.message || "알림 대상 조회에 실패했습니다.",
          },
          { status: 400 }
        );
      }

      const rawTargets = payload.targets ?? [];
      const targets = isLegacyDdayQuickCall
        ? rawTargets
        : rawTargets.filter((t) => {
            if (audience === "selected") return true;
            if (audience === "all") return true;
            if (audience === "confirmed") {
              return t.status === "confirmed" || t.status === "attended";
            }
            if (audience === "pending") {
              return t.status === "pending_payment" || t.status === "waitlisted";
            }
            return true;
          });

      if (targets.length === 0) {
        return NextResponse.json({
          ok: true,
          sentCount: 0,
          alimtalkCount: 0,
          emailCount: 0,
          skippedNoKey: 0,
          failedCount: 0,
          totalTargets: 0,
          message: isLegacyDdayQuickCall
            ? "발송할 확정 참가자가 없거나 이미 모두 리마인더를 받았습니다."
            : "선택한 조건에 해당하는 수신 대상자가 없습니다.",
        });
      }

      const batchId = `batch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      let sentCount = 0;
      let alimtalkCount = 0;
      let emailCount = 0;
      let skippedNoKey = 0;
      let failedCount = 0;
      const sess = payload.session;

      const scheduledLabel = scheduledDateObj
        ? formatKstShortDateTime(scheduledDateObj)
        : "";

      for (const target of targets) {
        const result = await dispatchSmartNotification({
          payload: {
            eventType,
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
            customMessage: eventType === "host_notice" ? customMessage : undefined,
          },
          email: target.email,
          phone: target.emergency_contact,
          scheduledAt: rawScheduledAt || undefined,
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

        const loggedSubject =
          scheduledLabel && result.status === "sent"
            ? `[예약 ${scheduledLabel}] ${result.subject}`
            : result.subject;

        const { error: logErr } = await supabase.from("notification_logs").insert({
          session_id: sess.id,
          registration_id: target.registration_id,
          recipient_user_id: target.user_id,
          recipient_email: result.recipientContact,
          channel: result.channel,
          event_type: eventType,
          status: result.status,
          subject: loggedSubject,
          error_message: result.errorMessage,
          batch_id: batchId,
        });
        if (logErr) {
          console.error("[notifications/send] log insert error:", logErr.message);
        }
      }

      const channelParts: string[] = [];
      if (alimtalkCount > 0) channelParts.push(`알림톡 ${alimtalkCount}건`);
      if (emailCount > 0) channelParts.push(`이메일 폴백 ${emailCount}건`);
      const channelSummary = channelParts.join(" · ");

      const message = scheduledLabel
        ? alimtalkCount > 0
          ? `카카오 예약 발송 ${alimtalkCount}건 접수 완료 (${scheduledLabel})${
              skippedNoKey > 0 ? ` · 휴대폰 미등록 제외 ${skippedNoKey}건` : ""
            }${failedCount > 0 ? ` · 실패 ${failedCount}건` : ""}`
          : failedCount > 0
            ? `카카오 예약 발송 실패 ${failedCount}건${
                skippedNoKey > 0 ? ` · 제외 ${skippedNoKey}건` : ""
              }`
            : `예약 발송 대상이 접수되지 않았습니다. (${skippedNoKey}건 제외)`
        : skippedNoKey > 0 && sentCount === 0
          ? `대상 ${skippedNoKey}건이 기록되었습니다. (솔라피/Resend 키 설정 시 즉시 실제 발송됩니다)`
          : `${channelSummary || `${sentCount}건`} 발송 완료${
              skippedNoKey > 0 ? ` · 미설정 대기 ${skippedNoKey}건` : ""
            }${failedCount > 0 ? ` · 실패 ${failedCount}건` : ""}`;

      return NextResponse.json({
        ok: true,
        sentCount,
        alimtalkCount,
        emailCount,
        skippedNoKey,
        failedCount,
        totalTargets: targets.length,
        batchId,
        message,
      });
    }

    // ============================================================
    // 2. SINGLE-REGISTRATION AUTOMATED EVENT NOTIFICATION
    // ============================================================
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
        p_include_all_statuses: false,
        p_registration_ids: null,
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
        let allowedPromotionDispatch = false;
        if (!staffCheck && eventType === "status_approved") {
          const since2m = new Date(Date.now() - 2 * 60 * 1000).toISOString();
          const { data: recentCancel } = await supabase
            .from("registrations")
            .select("id")
            .eq("session_id", sess.id)
            .eq("user_id", user.id)
            .eq("status", "cancelled")
            .gte("updated_at", since2m)
            .limit(1)
            .maybeSingle();
          allowedPromotionDispatch = Boolean(recentCancel);
        }
        if (!staffCheck && !allowedPromotionDispatch) {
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
          applicantName: reg.applicant_name || "새 참가자",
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
      message:
        guestResult.status === "sent"
          ? guestResult.channel === "alimtalk"
            ? "카카오톡 알림톡을 발송했습니다."
            : "안내 이메일을 발송했습니다."
          : guestResult.status === "skipped_no_key"
            ? "알림 이력이 기록되었습니다."
            : guestResult.errorMessage || "알림 발송에 실패했습니다.",
    });
  } catch (err) {
    console.error("[notifications/send] unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "알림 발송 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
