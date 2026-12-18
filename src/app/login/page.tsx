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
    <div className="mx-auto max-w-md px-4 pt-10 pb-20 sm:pt-14">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          홈으로
        </Link>
      </div>

      <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="inline-flex items-center gap-1.5 font-display text-[13px] font-extrabold uppercase tracking-[0.07em] text-[#0E0F10]">
            <span>BACK TO RAW</span>
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
          </div>
          <h1 className="mt-2.5 font-display text-[24px] font-extrabold tracking-[-0.035em] text-[#0E0F10] break-keep">
            함께 움직일 준비 되셨나요?
          </h1>
          <p className="mt-1.5 text-[13px] text-[#5A5D62] break-keep">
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
