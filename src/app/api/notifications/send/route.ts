import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";
import { NotificationEventType } from "@/lib/notifications";
import {
  dispatchSmartNotification,
  isBrandMessageEvent,
  isKstNightRestricted,
  normalizeKoreanPhone,
} from "@/lib/alimtalk";
import { getSessionAlimtalkQuota } from "@/lib/plans";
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
  "session_reinvite",
  "post_session_recap",
]);

const BULK_ALLOWED_EVENTS = new Set<NotificationEventType>([
  "host_notice",
  "dday_reminder",
  "registration_confirmed",
  "registration_pending",
  "session_reinvite",
  "post_session_recap",
]);

const MIN_SCHEDULE_LEAD_MS = 60 * 1000;
const MAX_SCHEDULE_WINDOW_MS = 180 * 24 * 60 * 60 * 1000;

function isValidKrMobilePhone(raw?: string | null): boolean {
  if (!raw) return false;
  let digits = raw.replace(/[^\d]/g, "");
  if (digits.startsWith("8210")) digits = `0${digits.slice(2)}`;
  else if (digits.startsWith("8201")) digits = digits.slice(2);
  return /^01[016789]\d{7,8}$/.test(digits);
}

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

/**
 * GET /api/notifications/send?sessionId=<uuid>
 * Returns recent 20 notification_logs for host/staff + plan-based Alimtalk quota snapshot.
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

    const adminClient = createAdminSupabaseClient();

    const [logsRes, regsRes, quota] = await Promise.all([
      supabase
        .from("notification_logs")
        .select(
          "id, session_id, registration_id, recipient_user_id, recipient_email, channel, event_type, status, subject, error_message, batch_id, created_at"
        )
        .eq("session_id", sessionId)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("registrations")
        .select("id, applicant_name")
        .eq("session_id", sessionId),
      getSessionAlimtalkQuota(adminClient ?? supabase, sessionId),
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

    const reinviteUserIds = Array.from(
      new Set(
        (logsRes.data ?? [])
          .filter(
            (row) =>
              !row.registration_id &&
              row.event_type === "session_reinvite" &&
              row.recipient_user_id
          )
          .map((row) => row.recipient_user_id as string)
      )
    );
    const nameByUserId = new Map<string, string>();
    if (reinviteUserIds.length > 0) {
      const db = adminClient ?? supabase;
      const { data: profs } = await db
        .from("profiles")
        .select("id, display_name")
        .in("id", reinviteUserIds);
      for (const p of profs ?? []) {
        if (p.display_name) {
          nameByUserId.set(p.id as string, (p.display_name as string).trim());
        }
      }
    }

    const logs = (logsRes.data ?? []).map((row) => {
      let recipientName = "호스트";
      if (row.registration_id) {
        recipientName = nameByRegId.get(row.registration_id) || "참가자";
      } else if (row.event_type === "session_reinvite") {
        const uid = row.recipient_user_id as string | null;
        recipientName = (uid && nameByUserId.get(uid)) || "과거 참여자";
      }
      return {
        id: row.id,
        registrationId: row.registration_id,
        recipientName,
        recipientContact: maskRecipientContact(row.recipient_email || ""),
        channel: row.channel as "alimtalk" | "email",
        eventType: row.event_type as NotificationEventType,
        status: row.status as "sent" | "skipped_no_key" | "failed",
        subject: row.subject || "",
        errorMessage: row.error_message || "",
        batchId: row.batch_id || "",
        createdAt: row.created_at,
      };
    });

    return NextResponse.json({
      ok: true,
      logs,
      quota,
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
      targetUserIds?: string[];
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
      eventType === "session_reinvite" ||
      eventType === "post_session_recap" ||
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
      if (eventType === "session_reinvite") {
        if (!customMessage) {
          return NextResponse.json(
            { ok: false, message: "호스트 초대 한마디를 입력해 주세요." },
            { status: 400 }
          );
        }
        if (customMessage.length > 200) {
          return NextResponse.json(
            { ok: false, message: "초대 한마디는 최대 200자까지 입력할 수 있습니다." },
            { status: 400 }
          );
        }
      }
      if (eventType === "post_session_recap") {
        if (!customMessage) {
          return NextResponse.json(
            { ok: false, message: "호스트 마무리 한마디를 입력해 주세요." },
            { status: 400 }
          );
        }
        if (customMessage.length > 300) {
          return NextResponse.json(
            { ok: false, message: "마무리 한마디는 최대 300자까지 입력할 수 있습니다." },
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
              eventType === "session_reinvite"
                ? "새 세션 초대(브랜드 메시지)는 20:50 ~ 다음 날 08:00 야간 발송이 제한됩니다. '예약 발송'에서 원하시는 시간으로 예약해 주세요."
                : eventType === "post_session_recap"
                  ? "종료 후 포토 · 한줄평(브랜드 메시지)은 20:50 ~ 다음 날 08:00 야간 발송이 제한됩니다. '예약 발송'에서 원하시는 시간으로 예약해 주세요."
                  : "현장 공지(브랜드 메시지)는 20:50 ~ 다음 날 08:00 야간 발송이 제한됩니다. '예약 발송'에서 원하시는 시간으로 예약해 주세요.",
          },
          { status: 400 }
        );
      }

      // ============================================================
      // 1-A. PAST ATTENDEES REINVITE DISPATCH (eventType === "session_reinvite")
      // ============================================================
      if (eventType === "session_reinvite") {
        const db = createAdminSupabaseClient() ?? supabase;

        const [sessionRes, currentRegsRes, quota] = await Promise.all([
          db
            .from("sessions")
            .select(
              "id, host_id, slug, title, visibility, starts_at, schedule_type, next_occurrence_at, location_name, region"
            )
            .eq("id", sessionId)
            .maybeSingle(),
          db
            .from("registrations")
            .select("user_id, emergency_contact, status")
            .eq("session_id", sessionId)
            .neq("status", "cancelled"),
          getSessionAlimtalkQuota(db, sessionId),
        ]);

        if (sessionRes.error || !sessionRes.data) {
          return NextResponse.json(
            { ok: false, message: "세션 정보를 찾을 수 없습니다." },
            { status: 404 }
          );
        }

        const sessRow = sessionRes.data;
        const { data: hostRow } = await db
          .from("hosts")
          .select("name")
          .eq("id", sessRow.host_id)
          .maybeSingle();

        let memberInviteCode = "";
        if (sessRow.visibility === "members_only") {
          const { data: privRow } = await db
            .from("session_private_info")
            .select("invite_code")
            .eq("session_id", sessRow.id)
            .maybeSingle();
          memberInviteCode = (privRow?.invite_code as string | null)?.trim() || "";
        }

        const currentUserIds = new Set<string>();
        const currentPhones = new Set<string>();
        for (const r of currentRegsRes.data ?? []) {
          if (r.user_id) currentUserIds.add(r.user_id as string);
          const norm = normalizeKoreanPhone(
            r.emergency_contact as string | null | undefined
          );
          if (norm) currentPhones.add(norm);
        }

        const { data: otherSessions } = await db
          .from("sessions")
          .select("id")
          .eq("host_id", sessRow.host_id)
          .neq("id", sessionId);

        const pastSessionIds = (otherSessions ?? []).map((s) => s.id as string);
        if (pastSessionIds.length === 0) {
          return NextResponse.json({
            ok: true,
            sentCount: 0,
            alimtalkCount: 0,
            emailCount: 0,
            skippedNoKey: 0,
            failedCount: 0,
            totalTargets: 0,
            quota,
            message: "초대할 과거 세션 참여자가 없습니다.",
          });
        }

        const { data: pastRegs } = await db
          .from("registrations")
          .select("session_id, user_id, applicant_name, emergency_contact, created_at")
          .in("session_id", pastSessionIds)
          .in("status", ["confirmed", "attended"])
          .order("created_at", { ascending: false });

        const candidateIds = Array.from(
          new Set(
            (pastRegs ?? [])
              .map((r) => r.user_id as string | null)
              .filter((id): id is string => Boolean(id))
          )
        );

        const profileMap = new Map<
          string,
          { displayName: string; email: string; phone: string | null }
        >();
        if (candidateIds.length > 0) {
          const { data: profs } = await db
            .from("profiles")
            .select("id, display_name, email, emergency_contact")
            .in("id", candidateIds);
          for (const p of profs ?? []) {
            profileMap.set(p.id as string, {
              displayName: (p.display_name as string | null)?.trim() || "",
              email: (p.email as string | null)?.trim() || "",
              phone: normalizeKoreanPhone(
                p.emergency_contact as string | null | undefined
              ),
            });
          }
        }

        if (currentUserIds.size > 0) {
          const { data: curProfs } = await db
            .from("profiles")
            .select("emergency_contact")
            .in("id", Array.from(currentUserIds));
          for (const p of curProfs ?? []) {
            const norm = normalizeKoreanPhone(
              p.emergency_contact as string | null | undefined
            );
            if (norm) currentPhones.add(norm);
          }
        }

        const targetMap = new Map<
          string,
          { userId: string; name: string; phone: string | null; email: string }
        >();

        for (const r of pastRegs ?? []) {
          const uid = r.user_id as string | null;
          if (!uid) continue;
          const prof = profileMap.get(uid);
          const regPhone = normalizeKoreanPhone(
            r.emergency_contact as string | null | undefined
          );
          const bestPhone = regPhone || prof?.phone || null;
          const bestEmail = prof?.email || "";
          const bestName =
            (r.applicant_name as string | null)?.trim() ||
            prof?.displayName ||
            "러너";

          const existing = targetMap.get(uid);
          if (!existing) {
            targetMap.set(uid, {
              userId: uid,
              name: bestName,
              phone: bestPhone,
              email: bestEmail,
            });
          } else {
            if (!existing.phone && bestPhone) existing.phone = bestPhone;
            if (!existing.email && bestEmail) existing.email = bestEmail;
          }
        }

        const requestedIds = Array.isArray(body?.targetUserIds)
          ? body!.targetUserIds.filter(
              (id): id is string => typeof id === "string" && id.trim().length > 0
            )
          : null;

        if (requestedIds && requestedIds.length === 0) {
          return NextResponse.json(
            { ok: false, message: "초대할 과거 참여자를 1명 이상 선택해 주세요." },
            { status: 400 }
          );
        }

        const requestedSet = requestedIds ? new Set(requestedIds) : null;
        const reinviteTargets = Array.from(targetMap.values()).filter((t) => {
          if (currentUserIds.has(t.userId)) return false;
          if (t.phone && currentPhones.has(t.phone)) return false;
          if (!t.phone && !t.email) return false;
          if (requestedSet && !requestedSet.has(t.userId)) return false;
          return true;
        });

        if (reinviteTargets.length === 0) {
          return NextResponse.json({
            ok: true,
            sentCount: 0,
            alimtalkCount: 0,
            emailCount: 0,
            skippedNoKey: 0,
            failedCount: 0,
            totalTargets: 0,
            quota,
            message: "초대 가능한 과거 참여자가 없습니다.",
          });
        }

        const alimtalkTargetCount = reinviteTargets.filter((t) =>
          Boolean(t.phone)
        ).length;
        if (alimtalkTargetCount > 0 && alimtalkTargetCount > quota.remaining) {
          return NextResponse.json(
            {
              ok: false,
              code: "QUOTA_EXCEEDED",
              quota,
              requiredCount: alimtalkTargetCount,
              message: `남은 카카오 알림톡 건수(${quota.remaining}건)가 발송 대상(${alimtalkTargetCount}명)보다 부족합니다. Plus(150건) 또는 Pro(월 1,000건) 요금제로 업그레이드해 주세요.`,
            },
            { status: 402 }
          );
        }

        const batchId = `reinvite-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        let sentCount = 0;
        let alimtalkCount = 0;
        let emailCount = 0;
        let skippedNoKey = 0;
        let failedCount = 0;
        const scheduledLabel = scheduledDateObj
          ? formatKstShortDateTime(scheduledDateObj)
          : "";
        const hostName = (hostRow?.name as string | null)?.trim() || "호스트";

        for (const target of reinviteTargets) {
          const result = await dispatchSmartNotification({
            payload: {
              eventType: "session_reinvite",
              recipientName: target.name,
              sessionTitle: sessRow.title as string,
              sessionSlug: sessRow.slug as string,
              sessionId: sessRow.id as string,
              startsAt: sessRow.starts_at as string,
              scheduleType: (sessRow.schedule_type as ScheduleType | undefined) ?? "short",
              nextOccurrenceAt: (sessRow.next_occurrence_at as string | null) ?? null,
              locationName: sessRow.location_name as string,
              region: (sessRow.region as string | undefined) ?? undefined,
              hostName,
              customMessage,
              inviteCode: memberInviteCode || undefined,
            },
            email: target.email,
            phone: target.phone,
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

          const { error: logErr } = await db.from("notification_logs").insert({
            session_id: sessRow.id,
            registration_id: null,
            recipient_user_id: target.userId,
            recipient_email: result.recipientContact,
            channel: result.channel,
            event_type: "session_reinvite",
            status: result.status,
            subject: loggedSubject,
            error_message: result.errorMessage,
            batch_id: batchId,
          });
          if (logErr) {
            console.error(
              "[notifications/send reinvite] log insert error:",
              logErr.message
            );
          }
        }

        const channelParts: string[] = [];
        if (alimtalkCount > 0) channelParts.push(`카카오 초대 ${alimtalkCount}건`);
        if (emailCount > 0) channelParts.push(`이메일 폴백 ${emailCount}건`);
        const channelSummary = channelParts.join(" · ");

        const message = scheduledLabel
          ? alimtalkCount > 0
            ? `새 세션 초대 예약 발송 ${alimtalkCount}건 접수 완료 (${scheduledLabel})${
                skippedNoKey > 0 ? ` · 제외 ${skippedNoKey}건` : ""
              }${failedCount > 0 ? ` · 실패 ${failedCount}건` : ""}`
            : failedCount > 0
              ? `새 세션 초대 예약 발송 실패 ${failedCount}건${
                  skippedNoKey > 0 ? ` · 제외 ${skippedNoKey}건` : ""
                }`
              : `예약 발송 대상이 접수되지 않았습니다. (${skippedNoKey}건 제외)`
          : skippedNoKey > 0 && sentCount === 0
            ? `과거 참여자 ${skippedNoKey}건이 기록되었습니다. (솔라피 템플릿 설정 시 즉시 실제 발송됩니다)`
            : `${channelSummary || `${sentCount}건`} 발송 완료${
                skippedNoKey > 0 ? ` · 미설정 대기 ${skippedNoKey}건` : ""
              }${failedCount > 0 ? ` · 실패 ${failedCount}건` : ""}`;

        const nextUsed = quota.used + alimtalkCount;
        const updatedQuota = {
          ...quota,
          used: nextUsed,
          remaining: Math.max(0, quota.limit - nextUsed),
        };

        return NextResponse.json({
          ok: true,
          sentCount,
          alimtalkCount,
          emailCount,
          skippedNoKey,
          failedCount,
          totalTargets: reinviteTargets.length,
          batchId,
          quota: updatedQuota,
          message,
        });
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

      const adminClient = createAdminSupabaseClient();
      const quota = await getSessionAlimtalkQuota(
        adminClient ?? supabase,
        sessionId
      );

      if (targets.length === 0) {
        return NextResponse.json({
          ok: true,
          sentCount: 0,
          alimtalkCount: 0,
          emailCount: 0,
          skippedNoKey: 0,
          failedCount: 0,
          totalTargets: 0,
          quota,
          message: isLegacyDdayQuickCall
            ? "발송할 확정 참가자가 없거나 이미 모두 리마인더를 받았습니다."
            : "선택한 조건에 해당하는 수신 대상자가 없습니다.",
        });
      }

      // Plan-based Alimtalk quota pre-check (block before dispatch when insufficient)
      const alimtalkTargetCount = targets.filter((t) =>
        isValidKrMobilePhone(t.emergency_contact)
      ).length;
      if (alimtalkTargetCount > 0 && alimtalkTargetCount > quota.remaining) {
        return NextResponse.json(
          {
            ok: false,
            code: "QUOTA_EXCEEDED",
            quota,
            requiredCount: alimtalkTargetCount,
            message: `남은 카카오 알림톡 건수(${quota.remaining}건)가 발송 대상(${alimtalkTargetCount}명)보다 부족합니다. Plus(150건) 또는 Pro(월 1,000건) 요금제로 업그레이드해 주세요.`,
          },
          { status: 402 }
        );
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
            customMessage:
              eventType === "host_notice" || eventType === "post_session_recap"
                ? customMessage
                : undefined,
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

      const nextUsed = quota.used + alimtalkCount;
      const updatedQuota = {
        ...quota,
        used: nextUsed,
        remaining: Math.max(0, quota.limit - nextUsed),
      };

      return NextResponse.json({
        ok: true,
        sentCount,
        alimtalkCount,
        emailCount,
        skippedNoKey,
        failedCount,
        totalTargets: targets.length,
        batchId,
        quota: updatedQuota,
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

    const adminClient = createAdminSupabaseClient();

    // Respect per-session auto_alimtalk_settings (graceful fallback if column is absent)
    const autoSettingKey: "apply" | "confirm" | "status" | null =
      eventType === "registration_pending"
        ? "apply"
        : eventType === "registration_confirmed"
          ? "confirm"
          : eventType === "status_approved" || eventType === "status_cancelled"
            ? "status"
            : null;
    if (autoSettingKey) {
      const settingsRes = await (adminClient ?? supabase)
        .from("sessions")
        .select("auto_alimtalk_settings")
        .eq("id", sess.id)
        .maybeSingle();
      const rawSettings = settingsRes.data?.auto_alimtalk_settings as
        | Record<string, unknown>
        | null
        | undefined;
      if (rawSettings && rawSettings[autoSettingKey] === false) {
        return NextResponse.json({
          ok: true,
          skipped: true,
          reason: "auto_alimtalk_disabled",
          message: "세션 설정에서 해당 자동 알림이 꺼져 있어 발송을 건너뛰었습니다.",
        });
      }
    }

    const autoQuota = await getSessionAlimtalkQuota(
      adminClient ?? supabase,
      sess.id
    );
    let remainingAutoAlimtalk = autoQuota.remaining;

    // 1) Guest notification (Alimtalk first when quota allows → Email automatic fallback)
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
      phone: remainingAutoAlimtalk > 0 ? reg.emergency_contact : undefined,
    });

    if (guestResult.status === "sent" && guestResult.channel === "alimtalk") {
      remainingAutoAlimtalk = Math.max(0, remainingAutoAlimtalk - 1);
    }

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
        phone: remainingAutoAlimtalk > 0 ? sess.host_phone : undefined,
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
