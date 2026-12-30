import { createHmac, randomBytes } from "crypto";
import { formatSessionDate, getEffectiveSessionStart } from "./format";
import {
  EmailTemplatePayload,
  NotificationEventType,
  NotificationSendStatus,
  buildNotificationEmail,
  sendResendEmail,
} from "./notifications";

const TEMPLATE_ENV_MAP: Partial<Record<NotificationEventType, string>> = {
  registration_confirmed: "SOLAPI_TPL_CONFIRMED",
  registration_pending: "SOLAPI_TPL_PENDING",
  status_approved: "SOLAPI_TPL_APPROVED",
  status_cancelled: "SOLAPI_TPL_CANCELLED",
  dday_reminder: "SOLAPI_TPL_REMINDER",
  host_notice: "SOLAPI_TPL_NOTICE",
  session_reinvite: "SOLAPI_TPL_REINVITE",
  post_session_recap: "SOLAPI_TPL_POST_SESSION",
};

export interface NotificationIntegrationStatus {
  solapiReady: boolean;
  resendReady: boolean;
  templates: {
    host_notice: boolean;
    dday_reminder: boolean;
    registration_confirmed: boolean;
    registration_pending: boolean;
    status_approved: boolean;
    status_cancelled: boolean;
    session_reinvite: boolean;
    post_session_recap: boolean;
  };
  brandTemplates: {
    host_notice: boolean;
    dday_reminder: boolean;
    registration_confirmed: boolean;
    registration_pending: boolean;
    session_reinvite: boolean;
    post_session_recap: boolean;
  };
}

function isBrandMessageTemplateId(templateId?: string | null): boolean {
  return Boolean(templateId && /^KA01BP/i.test(templateId.trim()));
}

export function isBrandMessageEvent(eventType: NotificationEventType): boolean {
  return (
    eventType === "session_reinvite" ||
    isBrandMessageTemplateId(getTemplateIdForEvent(eventType))
  );
}

export function isKstNightRestricted(date: Date): boolean {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const h = kst.getUTCHours();
  const m = kst.getUTCMinutes();
  return h > 20 || (h === 20 && m >= 50) || h < 8;
}

export function getNotificationIntegrationStatus(): NotificationIntegrationStatus {
  const apiKey = Boolean(process.env.SOLAPI_API_KEY?.trim());
  const apiSecret = Boolean(process.env.SOLAPI_API_SECRET?.trim());
  const pfId = Boolean(process.env.SOLAPI_PFID?.trim());
  const sender = Boolean((process.env.SOLAPI_SENDER_PHONE?.trim() || "").replace(/[^\d]/g, ""));
  const solapiReady = apiKey && apiSecret && pfId && sender;
  const resendReady = Boolean(process.env.RESEND_API_KEY?.trim());

  const noticeTpl = process.env.SOLAPI_TPL_NOTICE?.trim();
  const reminderTpl = process.env.SOLAPI_TPL_REMINDER?.trim();
  const confirmedTpl = process.env.SOLAPI_TPL_CONFIRMED?.trim();
  const pendingTpl = process.env.SOLAPI_TPL_PENDING?.trim();
  const reinviteTpl = process.env.SOLAPI_TPL_REINVITE?.trim();
  const postSessionTpl = process.env.SOLAPI_TPL_POST_SESSION?.trim();

  return {
    solapiReady,
    resendReady,
    templates: {
      host_notice: Boolean(noticeTpl),
      dday_reminder: Boolean(reminderTpl),
      registration_confirmed: Boolean(confirmedTpl),
      registration_pending: Boolean(pendingTpl),
      status_approved: Boolean(process.env.SOLAPI_TPL_APPROVED?.trim()),
      status_cancelled: Boolean(process.env.SOLAPI_TPL_CANCELLED?.trim()),
      session_reinvite: Boolean(reinviteTpl),
      post_session_recap: Boolean(postSessionTpl),
    },
    brandTemplates: {
      host_notice: isBrandMessageTemplateId(noticeTpl),
      dday_reminder: isBrandMessageTemplateId(reminderTpl),
      registration_confirmed: isBrandMessageTemplateId(confirmedTpl),
      registration_pending: isBrandMessageTemplateId(pendingTpl),
      session_reinvite: true,
      post_session_recap: isBrandMessageTemplateId(postSessionTpl),
    },
  };
}

/**
 * Normalizes a Korean mobile phone number to digits-only 01x format.
 * Returns null if invalid.
 */
export function normalizeKoreanPhone(raw?: string | null): string | null {
  if (!raw) return null;
  let digits = raw.replace(/[^\d]/g, "");
  if (digits.startsWith("8210")) {
    digits = `0${digits.slice(2)}`;
  } else if (digits.startsWith("8201")) {
    digits = digits.slice(2);
  }
  return /^01[016789]\d{7,8}$/.test(digits) ? digits : null;
}

function buildSolapiAuthHeader(apiKey: string, apiSecret: string): string {
  const date = new Date().toISOString();
  const salt = randomBytes(16).toString("hex");
  const signature = createHmac("sha256", apiSecret)
    .update(date + salt)
    .digest("hex");
  return `HMAC-SHA256 apiKey=${apiKey}, date=${date}, salt=${salt}, signature=${signature}`;
}

function getTemplateIdForEvent(eventType: NotificationEventType): string | null {
  const envKey = TEMPLATE_ENV_MAP[eventType];
  if (!envKey) return null;
  const val = process.env[envKey]?.trim();
  return val ? val : null;
}

export async function sendSolapiAlimtalk(params: {
  phone?: string | null;
  payload: EmailTemplatePayload;
  scheduledAt?: string;
}): Promise<{
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  normalizedPhone?: string;
}> {
  const normalizedPhone = normalizeKoreanPhone(params.phone);
  if (!normalizedPhone) {
    return { ok: false, skipped: true, reason: "invalid_or_empty_phone" };
  }

  const apiKey = process.env.SOLAPI_API_KEY?.trim();
  const apiSecret = process.env.SOLAPI_API_SECRET?.trim();
  const pfId = process.env.SOLAPI_PFID?.trim();
  const senderRaw = process.env.SOLAPI_SENDER_PHONE?.trim() || "";
  const senderPhone = senderRaw.replace(/[^\d]/g, "");
  const templateId = getTemplateIdForEvent(params.payload.eventType);

  if (!apiKey || !apiSecret || !pfId || !senderPhone || !templateId) {
    return {
      ok: false,
      skipped: true,
      reason: "solapi_env_or_template_not_configured",
      normalizedPhone,
    };
  }

  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://backtoraw.kr").replace(
    /\/+$/,
    ""
  );
  const effectiveStart = getEffectiveSessionStart({
    scheduleType: params.payload.scheduleType ?? "short",
    startsAt: params.payload.startsAt,
    nextOccurrenceAt: params.payload.nextOccurrenceAt,
  });
  const dateLabel = formatSessionDate(effectiveStart);
  const venueText = params.payload.region
    ? `${params.payload.locationName} (${params.payload.region})`
    : params.payload.locationName;
  const linkUrl =
    params.payload.eventType === "session_reinvite"
      ? params.payload.inviteCode?.trim()
        ? `${origin}/s/${encodeURIComponent(params.payload.sessionSlug)}?ref=host&invite=${encodeURIComponent(params.payload.inviteCode.trim())}`
        : `${origin}/s/${encodeURIComponent(params.payload.sessionSlug)}?ref=host`
      : params.payload.eventType === "post_session_recap"
        ? `${origin}/s/${encodeURIComponent(params.payload.sessionSlug)}#photos`
        : params.payload.eventType === "status_cancelled"
          ? `${origin}/s/${encodeURIComponent(params.payload.sessionSlug)}`
          : `${origin}/my`;

  const variables: Record<string, string> = {
    "#{이름}": params.payload.recipientName || "러너",
    "#{호스트명}": params.payload.hostName?.trim() || "Back to Raw",
    "#{세션명}": params.payload.sessionTitle,
    "#{일시}": dateLabel,
    "#{장소}": venueText,
    "#{체크인코드}": params.payload.checkinCode || "-",
    "#{링크}": linkUrl,
    "#{공지내용}": params.payload.customMessage?.trim() || "",
  };

  const isBrandMessageTemplate = isBrandMessageTemplateId(templateId);
  const rawTargeting = process.env.SOLAPI_BMS_TARGETING?.trim().toUpperCase();
  const bmsTargeting: "I" | "M" | "N" =
    rawTargeting === "M" || rawTargeting === "N" ? rawTargeting : "I";

  const kakaoOptions: Record<string, unknown> = {
    pfId,
    templateId,
    variables,
    disableSms: true,
    ...(isBrandMessageTemplate ? { bms: { targeting: bmsTargeting } } : {}),
  };

  const scheduledDate = params.scheduledAt?.trim() || "";
  const endpoint = scheduledDate
    ? "https://api.solapi.com/messages/v4/send-many/detail"
    : "https://api.solapi.com/messages/v4/send";
  const requestBody = scheduledDate
    ? {
        scheduledDate,
        showMessageList: true,
        messages: [
          {
            to: normalizedPhone,
            from: senderPhone,
            kakaoOptions,
          },
        ],
      }
    : {
        message: {
          to: normalizedPhone,
          from: senderPhone,
          kakaoOptions,
        },
      };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: buildSolapiAuthHeader(apiKey, apiSecret),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as {
        errorCode?: string;
        errorMessage?: string;
        message?: string;
      };
      const detailParts = [
        errJson.errorCode,
        errJson.errorMessage || errJson.message,
      ].filter(Boolean);
      const reason =
        detailParts.length > 0
          ? detailParts.join(": ")
          : `Solapi HTTP ${res.status}`;
      console.error("[solapi] send failed:", {
        eventType: params.payload.eventType,
        templateIdPrefix: templateId.slice(0, 6),
        status: res.status,
        reason,
      });
      return {
        ok: false,
        skipped: false,
        reason,
        normalizedPhone,
      };
    }

    const okJson = (await res.json().catch(() => ({}))) as {
      statusCode?: string | number;
      statusMessage?: string;
      errorCode?: string;
      errorMessage?: string;
      message?: string;
      failedMessageList?: Array<{
        statusCode?: string | number;
        statusMessage?: string;
        errorCode?: string;
        errorMessage?: string;
      }>;
    };

    if (
      Array.isArray(okJson.failedMessageList) &&
      okJson.failedMessageList.length > 0
    ) {
      const firstFail = okJson.failedMessageList[0];
      const failParts = [
        firstFail?.statusCode ? String(firstFail.statusCode) : firstFail?.errorCode,
        firstFail?.statusMessage || firstFail?.errorMessage,
      ].filter(Boolean);
      const reason =
        failParts.length > 0 ? failParts.join(": ") : "Solapi 발송 거절";
      console.error("[solapi] send failed:", {
        eventType: params.payload.eventType,
        templateIdPrefix: templateId.slice(0, 6),
        status: res.status,
        reason,
      });
      return {
        ok: false,
        skipped: false,
        reason,
        normalizedPhone,
      };
    }

    const statusCodeStr =
      okJson.statusCode !== undefined && okJson.statusCode !== null
        ? String(okJson.statusCode)
        : "";
    const isOkStatusCode =
      !statusCodeStr ||
      statusCodeStr === "2000" ||
      statusCodeStr === "3000" ||
      statusCodeStr === "4000";

    if (okJson.errorCode || okJson.errorMessage || !isOkStatusCode) {
      const failParts = [
        okJson.errorCode || statusCodeStr,
        okJson.errorMessage || okJson.statusMessage || okJson.message,
      ].filter(Boolean);
      const reason =
        failParts.length > 0
          ? failParts.join(": ")
          : `Solapi 오류 (${statusCodeStr || "unknown"})`;
      console.error("[solapi] send failed:", {
        eventType: params.payload.eventType,
        templateIdPrefix: templateId.slice(0, 6),
        status: res.status,
        reason,
      });
      return {
        ok: false,
        skipped: false,
        reason,
        normalizedPhone,
      };
    }

    return { ok: true, normalizedPhone };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Solapi 네트워크 오류";
    console.error("[solapi] send failed:", {
      eventType: params.payload.eventType,
      templateIdPrefix: templateId.slice(0, 6),
      status: 0,
      reason,
    });
    return {
      ok: false,
      skipped: false,
      reason,
      normalizedPhone,
    };
  }
}

/**
 * Dual-channel smart dispatcher:
 * 1) Attempts Kakao Alimtalk (Solapi v4) first if phone & Solapi template are configured.
 * 2) Automatically falls back to Resend Email if Alimtalk is unconfigured or fails.
 */
export async function dispatchSmartNotification(params: {
  payload: EmailTemplatePayload;
  email?: string | null;
  phone?: string | null;
  scheduledAt?: string;
}): Promise<{
  channel: "alimtalk" | "email";
  status: NotificationSendStatus;
  subject: string;
  recipientContact: string;
  errorMessage: string;
}> {
  const emailContent = buildNotificationEmail(params.payload);
  const scheduledAt = params.scheduledAt?.trim() || undefined;

  // 1. Try Kakao Alimtalk first
  const alimtalkRes = await sendSolapiAlimtalk({
    phone: params.phone,
    payload: params.payload,
    scheduledAt,
  });

  if (alimtalkRes.ok) {
    return {
      channel: "alimtalk",
      status: "sent",
      subject: emailContent.subject,
      recipientContact: alimtalkRes.normalizedPhone || params.email || "",
      errorMessage: "",
    };
  }

  // Scheduled dispatch uses Solapi native scheduling only (do not fire immediate fallback email)
  if (scheduledAt) {
    if (alimtalkRes.reason === "invalid_or_empty_phone") {
      return {
        channel: "alimtalk",
        status: "skipped_no_key",
        subject: emailContent.subject,
        recipientContact: params.email?.trim() || "",
        errorMessage: "예약 발송은 휴대폰 번호가 등록된 참가자에게만 지원됩니다.",
      };
    }
    if (!alimtalkRes.skipped) {
      return {
        channel: "alimtalk",
        status: "failed",
        subject: emailContent.subject,
        recipientContact: alimtalkRes.normalizedPhone || params.email?.trim() || "",
        errorMessage: alimtalkRes.reason || "카카오 예약 발송 실패",
      };
    }
    return {
      channel: "alimtalk",
      status: "skipped_no_key",
      subject: emailContent.subject,
      recipientContact: alimtalkRes.normalizedPhone || params.email?.trim() || "",
      errorMessage: alimtalkRes.reason || "카카오 예약 발송 설정 없음",
    };
  }

  // 2. Fallback to Resend Email
  const emailTo = params.email?.trim() || "";
  if (emailTo) {
    const emailRes = await sendResendEmail({
      to: emailTo,
      subject: emailContent.subject,
      html: emailContent.html,
    });
    if (emailRes.status === "skipped_no_key" && !alimtalkRes.skipped) {
      return {
        channel: "alimtalk",
        status: "failed",
        subject: emailContent.subject,
        recipientContact: alimtalkRes.normalizedPhone || emailTo,
        errorMessage: alimtalkRes.reason || "카카오 발송 실패",
      };
    }
    return {
      channel: "email",
      status: emailRes.status,
      subject: emailContent.subject,
      recipientContact: emailTo,
      errorMessage: emailRes.errorMessage ?? "",
    };
  }

  // Neither phone Alimtalk nor email could send
  if (alimtalkRes.skipped) {
    return {
      channel: "email",
      status: "skipped_no_key",
      subject: emailContent.subject,
      recipientContact: alimtalkRes.normalizedPhone || "",
      errorMessage: alimtalkRes.reason || "수신 이메일 및 알림톡 설정 없음",
    };
  }

  return {
    channel: "alimtalk",
    status: "failed",
    subject: emailContent.subject,
    recipientContact: alimtalkRes.normalizedPhone || "",
    errorMessage: alimtalkRes.reason || "알림톡 발송 실패",
  };
}
