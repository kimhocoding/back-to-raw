import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";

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

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const errorDesc = searchParams.get("error_description") || searchParams.get("error");
  const rawNext = searchParams.get("next");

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
      const next = getSafeNext(rawNext, type === "recovery" ? "/auth/reset-password" : "/");
      return NextResponse.redirect(`${redirectBase}${next}`);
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
      const fallback = type === "recovery" ? "/auth/reset-password" : "/";
      const next = getSafeNext(rawNext, fallback);
      return NextResponse.redirect(`${redirectBase}${next}`);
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
