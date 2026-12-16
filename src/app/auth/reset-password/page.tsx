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
    <div className="mx-auto max-w-md px-4 pt-10 pb-16 sm:pt-16">
      <div className="mb-6">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3 py-1.5 text-[12px] font-semibold text-[#5C6066] transition hover:bg-black/[0.09] hover:text-[#111315]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          로그인으로
        </Link>
      </div>

      <div className="overflow-hidden rounded-[24px] border border-black/[0.07] bg-white p-6 sm:p-8 shadow-[0_20px_50px_-20px_rgba(17,19,21,0.12)]">
        <div className="mb-6 text-center">
          <div className="inline-flex items-center gap-1.5 font-display text-[13px] font-extrabold text-[#111315]">
            <span>Back to Raw</span>
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#C8FF00] text-[9px]">
              ✦
            </span>
          </div>
          <h1 className="mt-2 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#111315]">
            새 비밀번호 설정
          </h1>
          <p className="mt-1 text-[13px] text-[#5C6066]">
            계정에 사용할 새 비밀번호를 입력해 주세요.
          </p>
        </div>

        {done ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-2">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
            <p className="text-[14px] font-bold text-emerald-900">
              비밀번호가 안전하게 변경되었습니다!
            </p>
            <p className="text-[12px] text-emerald-800">
              잠시 후 홈으로 이동합니다...
            </p>
          </div>
        ) : hydrated && !isAuthenticated ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center space-y-3">
            <p className="text-[13px] font-semibold text-amber-950">
              재설정 링크가 만료되었거나 인증 세션이 없습니다.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl bg-[#111315] px-4 py-2 text-[13px] font-semibold text-white hover:text-[#C8FF00]"
            >
              비밀번호 재설정 링크 다시 받기
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] font-medium text-rose-700">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-[#111315]">
                새 비밀번호 <span className="font-normal text-[#8B9098]">(6자 이상)</span>
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9098]" />
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-black/[0.1] bg-[#F8F8F5] py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-[#111315] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "비밀번호 숨기기" : "비밀번호 보기"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B9098] hover:text-[#111315]"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-[#111315]">
                새 비밀번호 확인
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9098]" />
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-black/[0.1] bg-[#F8F8F5] py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-[#111315] focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111315] py-3 text-[14px] font-bold text-white transition hover:text-[#C8FF00] disabled:opacity-60"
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
