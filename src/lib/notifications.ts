import { formatSessionDate, getEffectiveSessionStart } from "./format";
import { ScheduleType } from "./types";

export type NotificationEventType =
  | "registration_confirmed"
  | "registration_pending"
  | "host_new_applicant"
  | "status_approved"
  | "status_cancelled"
  | "dday_reminder"
  | "host_notice"
  | "session_reinvite"
  | "post_session_recap";

export type NotificationSendStatus = "sent" | "skipped_no_key" | "failed";

export interface EmailTemplatePayload {
  eventType: NotificationEventType;
  recipientName: string;
  sessionTitle: string;
  sessionSlug: string;
  sessionId: string;
  startsAt: string;
  scheduleType?: ScheduleType;
  nextOccurrenceAt?: string | null;
  locationName: string;
  region?: string;
  hostName?: string;
  checkinCode?: string;
  selectedOption?: string;
  applicantName?: string;
  customMessage?: string;
  inviteCode?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSiteOrigin(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://backtoraw.kr").replace(/\/+$/, "");
}

export function buildNotificationEmail(payload: EmailTemplatePayload): {
  subject: string;
  html: string;
} {
  const origin = getSiteOrigin();
  const effectiveStart = getEffectiveSessionStart({
    scheduleType: payload.scheduleType ?? "short",
    startsAt: payload.startsAt,
    nextOccurrenceAt: payload.nextOccurrenceAt,
  });
  const dateLabel = formatSessionDate(effectiveStart);
  const myUrl = `${origin}/my`;
  const sessionUrl =
    payload.eventType === "session_reinvite" && payload.inviteCode?.trim()
      ? `${origin}/s/${encodeURIComponent(payload.sessionSlug)}?ref=host&invite=${encodeURIComponent(payload.inviteCode.trim())}`
      : `${origin}/s/${encodeURIComponent(payload.sessionSlug)}`;
  const photosUrl = `${origin}/s/${encodeURIComponent(payload.sessionSlug)}#photos`;
  const studioUrl = `${origin}/manage/${payload.sessionId}`;

  let kicker = "BACK TO RAW · NOTIFICATION";
  let headline = "";
  let lead = "";
  let subject = "";
  let ctaLabel = "내 일정에서 확인하기";
  let ctaHref = myUrl;

  switch (payload.eventType) {
    case "registration_confirmed":
      kicker = "CONFIRMED · 참여 확정";
      subject = `[Back to Raw] 참여 확정 · ${payload.sessionTitle}`;
      headline = `${payload.recipientName}님, 세션 참여가 확정되었습니다.`;
      lead =
        "현장 도착 시 아래 체크인 코드를 호스트에게 보여주세요. 확정자 전용 오픈채팅과 상세 집결 안내는 내 일정에서 바로 확인할 수 있습니다.";
      break;
    case "registration_pending":
      kicker = "PENDING · 접수 완료";
      subject = `[Back to Raw] 신청 접수 · ${payload.sessionTitle}`;
      headline = `${payload.recipientName}님, 세션 신청이 접수되었습니다.`;
      lead =
        "호스트 승인 또는 결제 확인이 완료되는 즉시 확정 안내와 오픈채팅 링크가 열립니다.";
      break;
    case "host_new_applicant":
      kicker = "HOST ALERT · 신규 신청";
      subject = `[Back to Raw] 새 신청자 · ${payload.applicantName || "러너"}님 (${payload.sessionTitle})`;
      headline = `${payload.applicantName || "새 참가자"}님이 세션에 신청했습니다.`;
      lead =
        "호스트 운영 콘솔에서 신청자 출석률·사전 답변을 확인하고 1클릭으로 관리할 수 있습니다.";
      ctaLabel = "운영 콘솔에서 확인하기";
      ctaHref = studioUrl;
      break;
    case "status_approved":
      kicker = "APPROVED · 최종 참여 확정";
      subject = `[Back to Raw] 참여 확정 완료 · ${payload.sessionTitle}`;
      headline = `${payload.recipientName}님, 호스트 승인이 완료되었습니다.`;
      lead =
        "이제 확정자 전용 오픈채팅 링크와 체크인 패스를 이용하실 수 있습니다. 즐겁고 안전하게 움직여 보세요.";
      break;
    case "status_cancelled":
      kicker = "CANCELLED · 신청 취소 안내";
      subject = `[Back to Raw] 신청 취소 안내 · ${payload.sessionTitle}`;
      headline = `${payload.sessionTitle} 신청이 취소 처리되었습니다.`;
      lead =
        "결제하신 유료 티켓 또는 보증금이 있는 경우 자동 환불이 진행되며, 카드사 기준 1~3영업일 내 반영됩니다.";
      ctaLabel = "세션 페이지 보기";
      ctaHref = sessionUrl;
      break;
    case "dday_reminder":
      kicker = "D-DAY REMINDER · 곧 시작됩니다";
      subject = `[Back to Raw] 곧 시작합니다 · ${payload.sessionTitle}`;
      headline = `${payload.recipientName}님, 오늘 세션 시작이 다가왔습니다.`;
      lead =
        "집결지와 시작 시각을 다시 한 번 확인하시고, 현장 도착 후 아래 체크인 코드로 출석 체크를 진행해 주세요.";
      break;
    case "host_notice":
      kicker = "HOST NOTICE · 호스트 공지";
      subject = `[Back to Raw] 호스트 공지 · ${payload.sessionTitle}`;
      headline = `${payload.hostName || "호스트"}님이 현장 공지를 보냈습니다.`;
      lead =
        payload.customMessage?.trim() ||
        "세션 진행 관련 새로운 공지가 등록되었습니다. 아래 일정 및 집결지를 확인해 주세요.";
      break;
    case "session_reinvite":
      kicker = "NEW SESSION · 새 세션 초대";
      subject = `[Back to Raw] ${payload.hostName || "호스트"}의 새 세션 초대 · ${payload.sessionTitle}`;
      headline = `${payload.hostName || "호스트"} 호스트의 새 세션이 열렸어요!`;
      lead =
        payload.customMessage?.trim() ||
        `${payload.recipientName}님, 함께했던 호스트의 새로운 세션에 초대합니다.`;
      ctaLabel = "새 세션 초대장 보기";
      ctaHref = sessionUrl;
      break;
    case "post_session_recap":
      kicker = "AFTER SESSION · 포토 · 한줄평";
      subject = `[Back to Raw] ${payload.sessionTitle} 포토 앨범과 한줄평을 남겨보세요`;
      headline = `${payload.recipientName}님, ${payload.sessionTitle}에 함께해 주셔서 감사합니다.`;
      lead =
        payload.customMessage?.trim() ||
        "공유 포토 앨범에 올라온 사진 원본을 저장하고, 10초 참여 한줄평을 남겨보세요.";
      ctaLabel = "포토 앨범 · 한줄평 보기";
      ctaHref = photosUrl;
      break;
  }

  const venueText = payload.region
    ? `${payload.locationName} (${payload.region})`
    : payload.locationName;

  const checkinRow = payload.checkinCode
    ? `
      <tr>
        <td style="padding:10px 0;border-top:1px solid #E6E5E0;color:#5A5D62;font-size:12px;width:96px;vertical-align:top;">체크인 코드</td>
        <td style="padding:10px 0;border-top:1px solid #E6E5E0;color:#0E0F10;font-size:14px;font-weight:800;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:0.06em;">${escapeHtml(payload.checkinCode)}</td>
      </tr>`
    : "";

  const optionRow = payload.selectedOption
    ? `
      <tr>
        <td style="padding:10px 0;border-top:1px solid #E6E5E0;color:#5A5D62;font-size:12px;width:96px;vertical-align:top;">선택 옵션</td>
        <td style="padding:10px 0;border-top:1px solid #E6E5E0;color:#0E0F10;font-size:13px;font-weight:600;">${escapeHtml(payload.selectedOption)}</td>
      </tr>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F5F4F0;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#0E0F10;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F5F4F0;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E6E5E0;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background-color:#0E0F10;padding:18px 24px;">
              <span style="color:#FFFFFF;font-size:13px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">BACK TO RAW</span>
              <span style="display:inline-block;width:6px;height:6px;background-color:#E8451E;margin-left:6px;vertical-align:middle;"></span>
              <span style="float:right;color:#8E9298;font-size:11px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:0.05em;">${escapeHtml(kicker)}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 24px 24px 24px;">
              <h1 style="margin:0 0 10px 0;font-size:20px;line-height:1.35;font-weight:800;letter-spacing:-0.02em;color:#0E0F10;word-break:keep-all;">
                ${escapeHtml(headline)}
              </h1>
              <p style="margin:0 0 22px 0;font-size:13.5px;line-height:1.65;color:#5A5D62;word-break:keep-all;white-space:pre-line;">
                ${escapeHtml(lead)}
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F5F4F0;border:1px solid #E6E5E0;border-radius:6px;padding:4px 18px;">
                <tr>
                  <td style="padding:12px 0;color:#5A5D62;font-size:12px;width:96px;vertical-align:top;">세션명</td>
                  <td style="padding:12px 0;color:#0E0F10;font-size:14px;font-weight:700;word-break:keep-all;">${escapeHtml(payload.sessionTitle)}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-top:1px solid #E6E5E0;color:#5A5D62;font-size:12px;width:96px;vertical-align:top;">일시</td>
                  <td style="padding:10px 0;border-top:1px solid #E6E5E0;color:#0E0F10;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;">${escapeHtml(dateLabel)}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-top:1px solid #E6E5E0;color:#5A5D62;font-size:12px;width:96px;vertical-align:top;">집결지</td>
                  <td style="padding:10px 0;border-top:1px solid #E6E5E0;color:#0E0F10;font-size:13px;font-weight:600;word-break:keep-all;">${escapeHtml(venueText)}</td>
                </tr>
                ${optionRow}
                ${checkinRow}
              </table>

              <div style="margin-top:24px;">
                <a href="${escapeHtml(ctaHref)}" style="display:inline-block;background-color:#0E0F10;color:#FFFFFF;text-decoration:none;font-size:13.5px;font-weight:700;padding:12px 22px;border-radius:6px;">
                  ${escapeHtml(ctaLabel)} →
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px;border-top:1px solid #E6E5E0;background-color:#F5F4F0;font-size:11px;line-height:1.5;color:#8E9298;">
              Back to Raw (백투로우) · Return to Raw Energy<br />
              문의: support@backtoraw.kr · <a href="${escapeHtml(origin)}" style="color:#5A5D62;text-decoration:underline;">backtoraw.kr</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, html };
}

export async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{
  ok: boolean;
  status: NotificationSendStatus;
  errorMessage?: string;
}> {
  const recipient = params.to.trim();
  if (!recipient || !recipient.includes("@")) {
    return {
      ok: false,
      status: "failed",
      errorMessage: "유효한 수신자 이메일 주소가 없습니다.",
    };
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: true,
      status: "skipped_no_key",
    };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || "Back to Raw <no-reply@backtoraw.kr>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipient],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as {
        message?: string;
        name?: string;
      };
      return {
        ok: false,
        status: "failed",
        errorMessage: errJson.message || `Resend HTTP ${res.status}`,
      };
    }

    return { ok: true, status: "sent" };
  } catch (err) {
    return {
      ok: false,
      status: "failed",
      errorMessage: err instanceof Error ? err.message : "Resend 요청 중 네트워크 오류",
    };
  }
}
