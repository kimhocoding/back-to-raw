"use client";

import React, { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AuthForm } from "@/components/AuthForm";
import { useApp } from "@/lib/store";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "/";
  const nextPath = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  const authError = searchParams.get("auth_error") || undefined;
  const initialTabParam = searchParams.get("tab");
  const initialTab =
    initialTabParam === "signup" || initialTabParam === "magic" || initialTabParam === "reset"
      ? initialTabParam
      : "signin";

  const { isLiveMode, isAuthenticated, hydrated } = useApp();

  useEffect(() => {
    if (hydrated && isLiveMode && isAuthenticated) {
      router.replace(nextPath);
    }
  }, [hydrated, isLiveMode, isAuthenticated, nextPath, router]);

  return (
    <div className="mx-auto max-w-md px-4 pt-10 pb-16 sm:pt-14">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3 py-1.5 text-[12px] font-semibold text-[#5C6066] transition hover:bg-black/[0.09] hover:text-[#111315]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          홈으로
        </Link>
      </div>

      <div className="overflow-hidden rounded-[26px] border border-black/[0.07] bg-white p-6 sm:p-8 shadow-[0_20px_50px_-20px_rgba(17,19,21,0.12)]">
        <div className="mb-6 text-center">
          <div className="inline-flex items-center gap-1.5 font-display text-[14px] font-extrabold tracking-[-0.03em] text-[#111315]">
            <span>Back to Raw</span>
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#C8FF00] text-[9px]">
              ✦
            </span>
          </div>
          <h1 className="mt-2 font-display text-[24px] font-extrabold tracking-[-0.035em] text-[#111315]">
            함께 움직일 준비 되셨나요?
          </h1>
          <p className="mt-1.5 text-[13px] text-[#5C6066]">
            5초 로그인으로 세션 신청, 체크인 패스, 월 0원 호스트 스튜디오를 바로 시작하세요.
          </p>
        </div>

        <AuthForm
          initialTab={initialTab}
          initialError={authError}
          nextPath={nextPath}
          onSuccess={() => router.push(nextPath)}
        />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-[#5C6066]">
          로그인 화면을 불러오는 중...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
