"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { useApp } from "@/lib/store";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { updatePassword, isAuthenticated, hydrated } = useApp();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (password.length < 6) {
      setErrorMsg("새 비밀번호는 6자 이상 입력해 주세요.");
      return;
    }
    if (password !== confirm) {
      setErrorMsg("비밀번호 확인이 일치하지 않습니다.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await updatePassword(password);
      if (!res.ok) {
        setErrorMsg(res.message);
      } else {
        setDone(true);
        window.setTimeout(() => {
          router.replace("/");
        }, 1200);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 pt-10 pb-20 sm:pt-16">
      <div className="mb-6">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          로그인으로
        </Link>
      </div>

      <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="inline-flex items-center gap-1.5 font-display text-[13px] font-extrabold uppercase tracking-[0.07em] text-[#0E0F10]">
            <span>BACK TO RAW</span>
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
          </div>
          <h1 className="mt-2.5 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10]">
            새 비밀번호 설정
          </h1>
          <p className="mt-1 text-[13px] text-[#5A5D62]">
            계정에 사용할 새 비밀번호를 입력해 주세요.
          </p>
        </div>

        {done ? (
          <div className="rounded-[6px] border border-[#0E0F10] bg-[#F5F4F0] p-5 text-center space-y-2">
            <CheckCircle2 className="mx-auto h-7 w-7 text-[#0E0F10]" />
            <p className="text-[14px] font-bold text-[#0E0F10]">
              비밀번호가 안전하게 변경되었습니다.
            </p>
            <p className="text-[12px] text-[#5A5D62]">
              잠시 후 홈으로 이동합니다...
            </p>
          </div>
        ) : hydrated && !isAuthenticated ? (
          <div className="rounded-[6px] border border-[#E6E5E0] border-l-2 border-l-[#E8451E] bg-[#F5F4F0] p-5 text-center space-y-3">
            <p className="text-[13px] font-semibold text-[#0E0F10]">
              재설정 링크가 만료되었거나 인증 세션이 없습니다.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
            >
              비밀번호 재설정 링크 다시 받기
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {errorMsg && (
              <div className="rounded-[6px] border border-[#E8451E]/35 bg-[#E8451E]/[0.06] px-3.5 py-2.5 text-[12px] font-medium text-[#B93212]">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-[#0E0F10]">
                새 비밀번호 <span className="font-normal text-[#8E9298]">(6자 이상)</span>
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E9298]" />
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] py-2.5 pl-10 pr-10 text-sm text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "비밀번호 숨기기" : "비밀번호 보기"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E9298] hover:text-[#0E0F10]"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-[#0E0F10]">
                새 비밀번호 확인
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E9298]" />
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] py-2.5 pl-10 pr-3.5 text-sm text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              비밀번호 변경 완료
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
