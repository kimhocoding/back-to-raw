"use client";

import React, { useState } from "react";
import {
  Mail,
  Lock,
  Loader2,
  User,
  Phone,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useApp } from "@/lib/store";

export type AuthTab = "signin" | "signup" | "magic" | "reset";

interface AuthFormProps {
  initialTab?: AuthTab;
  reason?: string;
  initialError?: string;
  nextPath?: string;
  onSuccess?: () => void;
}

export function AuthForm({
  initialTab = "signin",
  reason,
  initialError,
  nextPath = "/",
  onSuccess,
}: AuthFormProps) {
  const {
    isLiveMode,
    enabledOAuthProviders,
    quickSignIn,
    signInWithPassword,
    signUpWithPassword,
    signInWithMagicLink,
    resendSignupEmail,
    requestPasswordReset,
    signInWithOAuth,
  } = useApp();

  const [authTab, setAuthTab] = useState<AuthTab>(initialTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [canResendEmail, setCanResendEmail] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "kakao" | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "error"; text: string } | null>(
    initialError ? { type: "error", text: initialError } : null
  );

  const hasAnyOAuth =
    isLiveMode && (enabledOAuthProviders.google || enabledOAuthProviders.kakao);

  const switchTab = (next: AuthTab) => {
    setAuthTab(next);
    setNotice(null);
    setCanResendEmail(false);
  };

  const handleOAuth = async (provider: "google" | "kakao") => {
    setNotice(null);
    setOauthLoading(provider);
    try {
      const res = await signInWithOAuth(provider, nextPath);
      if (!res.ok) {
        setNotice({ type: "error", text: res.message });
      }
    } finally {
      setOauthLoading(null);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      setNotice({ type: "error", text: "인증 메일을 받을 이메일을 입력해 주세요." });
      return;
    }
    setResending(true);
    try {
      const res = await resendSignupEmail(email, nextPath);
      setNotice({ type: res.ok ? "ok" : "error", text: res.message });
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setCanResendEmail(false);

    if (!isLiveMode) {
      if (!name.trim() || !email.trim()) return;
      quickSignIn(name, email, phone);
      onSuccess?.();
      return;
    }

    setLoading(true);
    try {
      if (authTab === "signin") {
        const res = await signInWithPassword(email, password);
        if (!res.ok) {
          setNotice({ type: "error", text: res.message });
          if (res.needsEmailVerify) setCanResendEmail(true);
        } else {
          onSuccess?.();
        }
      } else if (authTab === "signup") {
        if (!name.trim()) {
          setNotice({ type: "error", text: "이름을 입력해 주세요." });
          return;
        }
        if (password.length < 6) {
          setNotice({ type: "error", text: "비밀번호는 6자 이상 입력해 주세요." });
          return;
        }
        const res = await signUpWithPassword(name, email, password, phone, nextPath);
        if (!res.ok) {
          setNotice({ type: "error", text: res.message });
        } else if (res.needsEmailConfirm) {
          setNotice({ type: "ok", text: res.message });
          setCanResendEmail(true);
        } else {
          onSuccess?.();
        }
      } else if (authTab === "magic") {
        const res = await signInWithMagicLink(email, nextPath);
        setNotice({
          type: res.ok ? "ok" : "error",
          text: res.message,
        });
      } else {
        const res = await requestPasswordReset(email);
        setNotice({
          type: res.ok ? "ok" : "error",
          text: res.message,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {reason && (
        <div className="rounded-xl bg-[#F8F8F5] border border-black/[0.06] px-3.5 py-2.5 text-[12px] font-medium text-[#111315]">
          {reason}
        </div>
      )}

      {/* Dynamic OAuth Buttons (only shown when enabled in Supabase Auth) */}
      {hasAnyOAuth && (
        <div className="space-y-2.5">
          {enabledOAuthProviders.google && (
            <button
              type="button"
              disabled={oauthLoading !== null || loading}
              onClick={() => handleOAuth("google")}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-black/[0.1] bg-white py-2.5 text-[13px] font-semibold text-[#111315] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:bg-[#F8F8F5] hover:border-black/25 disabled:opacity-60"
            >
              {oauthLoading === "google" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.615 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.64 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
              )}
              Google로 계속하기
            </button>
          )}

          {enabledOAuthProviders.kakao && (
            <button
              type="button"
              disabled={oauthLoading !== null || loading}
              onClick={() => handleOAuth("kakao")}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#FEE500] py-2.5 text-[13px] font-bold text-[#191919] transition hover:brightness-95 disabled:opacity-60"
            >
              {oauthLoading === "kakao" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#191919"
                    d="M12 3C6.477 3 2 6.463 2 10.73c0 2.742 1.842 5.15 4.614 6.517-.204.756-.738 2.742-.845 3.168-.132.525.193.518.406.377.167-.111 2.66-1.806 3.743-2.54.677.097 1.374.148 2.082.148 5.523 0 10-3.463 10-7.73S17.523 3 12 3z"
                  />
                </svg>
              )}
              카카오로 3초 시작하기
            </button>
          )}

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-black/[0.08]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[11px] font-medium text-[#8B9098]">
                또는 이메일로 계속하기
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Email Mode Tabs */}
      {isLiveMode && authTab !== "reset" && (
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/[0.05] p-1 text-[12px] font-semibold">
          <button
            type="button"
            onClick={() => switchTab("signin")}
            className={`rounded-lg py-1.5 transition ${
              authTab === "signin"
                ? "bg-white text-[#111315] shadow-sm"
                : "text-[#5C6066] hover:text-[#111315]"
            }`}
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => switchTab("signup")}
            className={`rounded-lg py-1.5 transition ${
              authTab === "signup"
                ? "bg-white text-[#111315] shadow-sm"
                : "text-[#5C6066] hover:text-[#111315]"
            }`}
          >
            회원가입
          </button>
          <button
            type="button"
            onClick={() => switchTab("magic")}
            className={`rounded-lg py-1.5 transition ${
              authTab === "magic"
                ? "bg-white text-[#111315] shadow-sm"
                : "text-[#5C6066] hover:text-[#111315]"
            }`}
          >
            이메일 링크
          </button>
        </div>
      )}

      {authTab === "reset" && (
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-2.5">
          <div>
            <p className="font-display text-[14px] font-bold text-[#111315]">
              비밀번호 재설정
            </p>
            <p className="text-[11px] text-[#5C6066]">
              가입한 이메일로 재설정 링크를 보내드립니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => switchTab("signin")}
            className="text-[12px] font-semibold text-[#5C6066] underline hover:text-[#111315]"
          >
            로그인으로
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {notice && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-[12px] font-medium leading-relaxed space-y-2 ${
              notice.type === "error"
                ? "border border-rose-200 bg-rose-50 text-rose-700"
                : "border border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            <div className="flex items-start gap-2">
              {notice.type === "error" ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>

            {canResendEmail && (
              <button
                type="button"
                disabled={resending}
                onClick={handleResend}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11px] font-bold text-[#111315] shadow-sm border border-black/[0.08] hover:bg-[#F8F8F5] disabled:opacity-60"
              >
                {resending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RefreshCw className="h-3 w-3" />
                )}
                인증 메일 다시 보내기
              </button>
            )}
          </div>
        )}

        {(authTab === "signup" || !isLiveMode) && (
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#111315]">
              이름 (실명 권장)
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9098]" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="김민준"
                className="w-full rounded-xl border border-black/[0.1] bg-[#F8F8F5] py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-[#111315] focus:bg-white"
              />
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-[12px] font-semibold text-[#111315]">
            이메일
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9098]" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="runner@example.com"
              className="w-full rounded-xl border border-black/[0.1] bg-[#F8F8F5] py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-[#111315] focus:bg-white"
            />
          </div>
        </div>

        {isLiveMode && (authTab === "signin" || authTab === "signup") && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-[12px] font-semibold text-[#111315]">
                비밀번호{" "}
                {authTab === "signup" && (
                  <span className="font-normal text-[#8B9098]">(6자 이상)</span>
                )}
              </label>
              {authTab === "signin" && (
                <button
                  type="button"
                  onClick={() => switchTab("reset")}
                  className="text-[11px] font-medium text-[#5C6066] hover:text-[#111315] hover:underline"
                >
                  비밀번호를 잊으셨나요?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9098]" />
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete={authTab === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-black/[0.1] bg-[#F8F8F5] py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-[#111315] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B9098] hover:text-[#111315]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        )}

        {(authTab === "signup" || !isLiveMode) && (
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#111315]">
              비상연락처 <span className="font-normal text-[#8B9098]">(선택 · 안전 면책용)</span>
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9098]" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="010-1234-5678"
                className="w-full rounded-xl border border-black/[0.1] bg-[#F8F8F5] py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-[#111315] focus:bg-white"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || oauthLoading !== null}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111315] py-3 text-[14px] font-bold text-white transition hover:text-[#C8FF00] hover:ring-2 hover:ring-[#C8FF00]/50 disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {authTab === "signin"
            ? "이메일로 로그인"
            : authTab === "magic"
              ? "1회용 로그인 링크 받기"
              : authTab === "reset"
                ? "비밀번호 재설정 링크 받기"
                : "가입하고 바로 시작하기"}
        </button>

        {authTab === "signin" && (
          <p className="pt-1 text-center text-[12px] text-[#5C6066]">
            아직 계정이 없으신가요?{" "}
            <button
              type="button"
              onClick={() => switchTab("signup")}
              className="font-bold text-[#111315] underline"
            >
              5초 회원가입
            </button>
          </p>
        )}
      </form>
    </div>
  );
}
