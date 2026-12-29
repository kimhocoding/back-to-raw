import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { normalizeKrPhone } from "@/lib/format";

const AUTH_NEXT_COOKIE = "btr_auth_next";

function buildRedirectWithClearedNextCookie(url: string): NextResponse {
  const res = NextResponse.redirect(url);
  res.cookies.set(AUTH_NEXT_COOKIE, "", { path: "/", maxAge: 0, sameSite: "lax" });
  return res;
}

function getSafeNext(rawNext: string | null, fallback = "/"): string {
  if (!rawNext) return fallback;
  return rawNext.startsWith("/") && !rawNext.startsWith("//")
    ? rawNext
    : fallback;
}

function getRedirectBase(request: Request, origin: string): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  if (
    forwardedHost &&
    !forwardedHost.startsWith("localhost") &&
    !forwardedHost.startsWith("127.0.0.1")
  ) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return origin;
}

async function syncKakaoPhoneIfPresent(
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>
) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const rawPhone =
      (typeof user.phone === "string" && user.phone.trim()) ||
      (typeof meta.phone_number === "string" && meta.phone_number.trim()) ||
      (typeof meta.phone === "string" && meta.phone.trim()) ||
      (typeof meta.emergency_contact === "string" && meta.emergency_contact.trim()) ||
      "";
    if (!rawPhone) return;
    const normalized = normalizeKrPhone(rawPhone);
    if (!normalized) return;
    await supabase.rpc("sync_my_kakao_phone", { p_raw_phone: normalized });
  } catch (err) {
    console.error("[auth/callback] Kakao phone sync skipped:", err);
  }
}

async function resolvePostAuthRedirect(
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>,
  next: string
): Promise<string> {
  if (next.startsWith("/auth/reset-password") || next.startsWith("/onboarding")) {
    return next;
  }
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return next;
    const { data: profile } = await supabase
      .from("profiles")
      .select("emergency_contact")
      .eq("id", user.id)
      .maybeSingle();
    const hasPhone =
      typeof profile?.emergency_contact === "string" &&
      profile.emergency_contact.trim().length > 0;
    if (!hasPhone) {
      return `/onboarding?next=${encodeURIComponent(next)}`;
    }
  } catch (err) {
    console.error("[auth/callback] Profile phone check skipped:", err);
  }
  return next;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const errorDesc = searchParams.get("error_description") || searchParams.get("error");
  const cookieStore = await cookies();
  const cookieNextRaw = cookieStore.get(AUTH_NEXT_COOKIE)?.value;
  let cookieNext: string | null = null;
  if (cookieNextRaw) {
    try {
      cookieNext = decodeURIComponent(cookieNextRaw);
    } catch {
      cookieNext = cookieNextRaw;
    }
  }
  const rawNext = searchParams.get("next") || cookieNext;

  const redirectBase = getRedirectBase(request, origin);

  if (errorDesc) {
    return NextResponse.redirect(
      `${redirectBase}/login?auth_error=${encodeURIComponent(errorDesc)}`
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(
      `${redirectBase}/login?auth_error=${encodeURIComponent("인증 서버 설정을 확인할 수 없습니다.")}`
    );
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await syncKakaoPhoneIfPresent(supabase);
      const next = getSafeNext(
        rawNext,
        type === "recovery" ? "/auth/reset-password" : "/"
      );
      const destination = await resolvePostAuthRedirect(supabase, next);
      return buildRedirectWithClearedNextCookie(`${redirectBase}${destination}`);
    }
    return NextResponse.redirect(
      `${redirectBase}/login?auth_error=${encodeURIComponent(
        "인증 링크가 만료되었거나 이미 사용되었습니다. 다시 로그인해 주세요."
      )}`
    );
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      await syncKakaoPhoneIfPresent(supabase);
      const fallback = type === "recovery" ? "/auth/reset-password" : "/";
      const next = getSafeNext(rawNext, fallback);
      return buildRedirectWithClearedNextCookie(`${redirectBase}${next}`);
    }
    return NextResponse.redirect(
      `${redirectBase}/login?auth_error=${encodeURIComponent(
        "이메일 인증 링크가 만료되었습니다. 인증 메일을 다시 요청해 주세요."
      )}`
    );
  }

  return NextResponse.redirect(
    `${redirectBase}/login?auth_error=${encodeURIComponent("유효하지 않은 로그인 요청입니다.")}`
  );
}
