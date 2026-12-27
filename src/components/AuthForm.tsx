"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bell,
  Check,
  Loader2,
  Lock,
  Mail,
  Phone,
  PlusCircle,
  ScanBarcode,
  User,
} from "lucide-react";
import { useApp } from "@/lib/store";

export type AuthTab = "signin" | "signup" | "magic" | "reset";

interface AuthFormProps {
  variant?: "page" | "modal";
  initialTab?: AuthTab;
  reason?: string;
  initialError?: string;
  nextPath?: string;
  showReviewerLogin?: boolean;
  onSuccess?: () => void;
}

export function AuthForm({
  variant = "page",
  reason,
  initialError,
  nextPath = "/",
  showReviewerLogin = false,
  onSuccess,
}: AuthFormProps) {
  const { isLiveMode, quickSignIn, signInWithOAuth, signInWithPassword } =
    useApp();

  const [kakaoLoading, setKakaoLoading] = useState(false);
  const [reviewEmail, setReviewEmail] = useState("");
  const [reviewPassword, setReviewPassword] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: "error"; text: string } | null>(
    initialError ? { type: "error", text: initialError } : null
  );

  // Offline local demo fallback state (!isLiveMode only)
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const handleKakaoLogin = async () => {
    setNotice(null);
    setKakaoLoading(true);
    try {
      const res = await signInWithOAuth("kakao", nextPath);
      if (!res.ok) {
        setNotice({ type: "error", text: res.message });
      }
    } finally {
      setKakaoLoading(false);
    }
  };

  const handleReviewerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewEmail.trim() || !reviewPassword) return;
    setNotice(null);
    setReviewLoading(true);
    try {
      const res = await signInWithPassword(reviewEmail.trim(), reviewPassword);
      if (!res.ok) {
        setNotice({ type: "error", text: res.message });
        return;
      }
      onSuccess?.();
    } finally {
      setReviewLoading(false);
    }
  };

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    quickSignIn(name.trim(), email.trim(), phone.trim());
    onSuccess?.();
  };

  const trimmedReason = reason?.trim();

  if (!isLiveMode) {
    return (
      <div className="space-y-4">
        {trimmedReason && (
          <div className="rounded-full border border-[#121F18]/[0.07] bg-[#F5F8F6] px-4 py-2 text-center text-[13px] font-medium text-[#53635A] break-keep">
            {trimmedReason}
          </div>
        )}

        {notice && (
          <div className="flex items-start gap-2 rounded-[14px] border border-[#B84A32]/20 bg-[#FDF2EF] px-3.5 py-2.5 text-[12.5px] font-medium text-[#B84A32] break-keep">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{notice.text}</span>
          </div>
        )}

        <form onSubmit={handleDemoSubmit} className="space-y-3">
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#121F18]">
              이름
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8C83]" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="김민준"
                className="w-full rounded-[14px] border border-[#121F18]/[0.10] bg-[#F7F9F7] py-2.5 pl-10 pr-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#121F18]">
              휴대폰 번호
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8C83]" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="010-1234-5678"
                className="w-full rounded-[14px] border border-[#121F18]/[0.10] bg-[#F7F9F7] py-2.5 pl-10 pr-3.5 text-[13.5px] tabular-nums text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#121F18]">
              이메일
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8C83]" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="runner@example.com"
                className="w-full rounded-[14px] border border-[#121F18]/[0.10] bg-[#F7F9F7] py-2.5 pl-10 pr-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
              />
            </div>
          </div>

          <button
            type="submit"
            className="flex h-[48px] w-full items-center justify-center rounded-full bg-[#1B4332] text-[14px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] active:scale-[0.99]"
          >
            로컬 데모 시작하기
          </button>
        </form>
      </div>
    );
  }

  return (
    <div>
      {trimmedReason && (
        <div
          data-testid="auth-reason-badge"
          className="mb-4 rounded-full border border-[#121F18]/[0.07] bg-[#F5F8F6] px-4 py-2 text-center text-[13px] font-medium text-[#53635A] break-keep"
        >
          {trimmedReason}
        </div>
      )}

      {notice && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-[14px] border border-[#B84A32]/20 bg-[#FDF2EF] px-3.5 py-2.5 text-[12.5px] font-medium text-[#B84A32] break-keep"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Single Primary CTA — Kakao 1-Second Login */}
      <button
        type="button"
        data-testid="auth-kakao-login-btn"
        disabled={kakaoLoading}
        onClick={() => void handleKakaoLogin()}
        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#FEE500] text-[15px] font-bold text-[#191919] shadow-[0_8px_20px_-10px_rgba(210,185,0,0.65)] transition-all hover:bg-[#F5DC00] active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
      >
        {kakaoLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-[#191919]" />
        ) : (
          <svg
            className="h-[18px] w-[18px]"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#191919"
              d="M12 3C6.477 3 2 6.463 2 10.735c0 2.748 1.825 5.16 4.572 6.535-.199.742-.723 2.69-.828 3.106-.13.516.189.509.398.37.164-.109 2.607-1.771 3.662-2.487.705.1 1.437.152 2.196.152 5.523 0 10-3.463 10-7.676C22 6.463 17.523 3 12 3z"
            />
          </svg>
        )}
        <span>
          {variant === "modal" ? "카카오로 계속하기" : "카카오로 1초 시작하기"}
        </span>
      </button>

      {/* PG Reviewer Hidden Email/Password Form (/login?review=1 only) */}
      {showReviewerLogin && (
        <form
          onSubmit={handleReviewerLogin}
          data-testid="reviewer-login-form"
          className="mt-5 space-y-3 rounded-[18px] border border-[#1B4332]/15 bg-[#F5F9F6] p-4 text-left"
        >
          <div>
            <span className="inline-flex items-center rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332]">
              PG 심사 전용 테스트 로그인
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8C83]" />
              <input
                type="email"
                required
                autoComplete="email"
                aria-label="심사관 테스트 이메일"
                data-testid="reviewer-email-input"
                value={reviewEmail}
                onChange={(e) => setReviewEmail(e.target.value)}
                placeholder="reviewer@backtoraw.kr"
                className="h-10 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-white pl-10 pr-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
              />
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8C83]" />
              <input
                type="password"
                required
                autoComplete="current-password"
                aria-label="심사관 테스트 비밀번호"
                data-testid="reviewer-password-input"
                value={reviewPassword}
                onChange={(e) => setReviewPassword(e.target.value)}
                placeholder="비밀번호 입력"
                className="h-10 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-white pl-10 pr-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
              />
            </div>
          </div>

          <button
            type="submit"
            data-testid="reviewer-login-submit"
            disabled={reviewLoading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] active:scale-[0.99] disabled:opacity-60"
          >
            {reviewLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{reviewLoading ? "로그인 중..." : "테스트 계정으로 로그인"}</span>
          </button>
        </form>
      )}

      {/* Trust Guide Block */}
      {variant === "page" ? (
        <ul className="mt-6 space-y-3.5 border-t border-[#121F18]/[0.07] pt-5">
          <li className="flex items-start gap-3 text-left">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF4F0] text-[#1B4332]">
              <Bell className="h-4 w-4 stroke-[1.9]" />
            </span>
            <div>
              <p className="text-[13px] font-bold leading-snug text-[#121F18]">
                카카오 알림톡 즉시 수신
              </p>
              <p className="mt-0.5 text-[12px] leading-snug text-[#7C8C83] break-keep">
                확정 · 시작 전 리마인더 · 현장 공지 자동 도착
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3 text-left">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF4F0] text-[#1B4332]">
              <ScanBarcode className="h-4 w-4 stroke-[1.9]" />
            </span>
            <div>
              <p className="text-[13px] font-bold leading-snug text-[#121F18]">
                디지털 바코드 체크인 패스
              </p>
              <p className="mt-0.5 text-[12px] leading-snug text-[#7C8C83] break-keep">
                현장에서 바코드 스캔으로 1초 출석 완료
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3 text-left">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF4F0] text-[#1B4332]">
              <PlusCircle className="h-4 w-4 stroke-[1.9]" />
            </span>
            <div>
              <p className="text-[13px] font-bold leading-snug text-[#121F18]">
                30초 세션 개설 · 수수료 0원
              </p>
              <p className="mt-0.5 text-[12px] leading-snug text-[#7C8C83] break-keep">
                누구나 호스트로 첫 웰니스 세션 바로 열기
              </p>
            </div>
          </li>
        </ul>
      ) : (
        <ul className="mt-5 space-y-2.5">
          <li className="flex items-center gap-2.5 text-left">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF4F0] text-[#1B4332]">
              <Check className="h-3 w-3 stroke-[2.5]" />
            </span>
            <span className="text-[12.5px] font-medium text-[#53635A] break-keep">
              확정 · 리마인더 · 현장 공지 카카오 알림톡 자동 발송
            </span>
          </li>

          <li className="flex items-center gap-2.5 text-left">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF4F0] text-[#1B4332]">
              <Check className="h-3 w-3 stroke-[2.5]" />
            </span>
            <span className="text-[12.5px] font-medium text-[#53635A] break-keep">
              디지털 바코드 체크인 패스 즉시 발급
            </span>
          </li>
        </ul>
      )}

      {/* Footer Terms & Contact Sync Notice */}
      <div className="mt-5 text-center text-[11.5px] leading-[1.6] text-[#7C8C83] break-keep">
        {variant === "page" ? (
          <>
            <p>
              시작 시{" "}
              <Link
                href="/terms"
                onClick={() => onSuccess?.()}
                className="underline underline-offset-2 transition-colors hover:text-[#121F18]"
              >
                이용약관
              </Link>{" "}
              및{" "}
              <Link
                href="/privacy"
                onClick={() => onSuccess?.()}
                className="underline underline-offset-2 transition-colors hover:text-[#121F18]"
              >
                개인정보처리방침
              </Link>
              에 동의하게 됩니다.
            </p>
            <p>알림톡 발송을 위해 카카오 계정 연락처가 자동 연동됩니다.</p>
          </>
        ) : (
          <p>
            시작 시{" "}
            <Link
              href="/terms"
              onClick={() => onSuccess?.()}
              className="underline underline-offset-2 transition-colors hover:text-[#121F18]"
            >
              이용약관
            </Link>{" "}
            및{" "}
            <Link
              href="/privacy"
              onClick={() => onSuccess?.()}
              className="underline underline-offset-2 transition-colors hover:text-[#121F18]"
            >
              개인정보처리방침
            </Link>
            에 동의합니다.
          </p>
        )}
      </div>
    </div>
  );
}
