"use client";

import React, { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AuthForm } from "@/components/AuthForm";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";
import { useApp } from "@/lib/store";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "/";
  const nextPath =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  const authError = searchParams.get("auth_error") || undefined;
  const showReviewerLogin = searchParams.get("review") === "1";

  const { isLiveMode, isAuthenticated, hydrated } = useApp();

  useEffect(() => {
    if (hydrated && isLiveMode && isAuthenticated) {
      router.replace(nextPath);
    }
  }, [hydrated, isLiveMode, isAuthenticated, nextPath, router]);

  return (
    <div className="relative overflow-hidden bg-[#FAFBF9]">
      {/* Subtle Deep Pine Ambient Glow Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute -right-24 -top-24 h-[460px] w-[460px] rounded-full opacity-55 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(27,67,50,0.08) 0%, rgba(250,251,249,0) 70%)",
          }}
        />
        <div
          className="absolute -bottom-28 -left-24 h-[420px] w-[420px] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(27,67,50,0.07) 0%, rgba(250,251,249,0) 70%)",
          }}
        />
      </div>

      <div className="relative mx-auto flex min-h-[calc(100dvh-64px)] max-w-[440px] flex-col justify-center px-4 py-8 sm:py-12">
        <div className="mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#53635A] transition-colors hover:text-[#121F18]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            홈으로 돌아가기
          </Link>
        </div>

        <section
          data-testid="login-page-card"
          className="rounded-[26px] border border-[#121F18]/[0.08] bg-white px-6 py-8 shadow-[0_24px_60px_-28px_rgba(18,31,24,0.14)] sm:px-9 sm:py-10"
        >
          <div className="text-center">
            <div className="flex justify-center">
              <RawPebbleCharacter variant="default" size={64} interactive />
            </div>

            <span className="mt-2 inline-flex items-center rounded-full bg-[#EEF4F0] px-3 py-1 font-jakarta text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#1B4332]">
              BACK TO RAW
            </span>

            <h1 className="mt-3.5 font-display text-[24px] font-extrabold leading-[1.28] tracking-[-0.035em] text-[#121F18] break-keep sm:text-[26px]">
              좋은 사람들과
              <br />
              좋은 에너지를 시작해요
            </h1>

            <p className="mt-2.5 text-[13.5px] leading-[1.55] text-[#53635A] break-keep">
              카카오 1초 로그인으로 세션 신청부터
              <br />
              알림톡 안내·체크인 패스까지 바로 이어집니다.
            </p>
          </div>

          <div className="mt-6">
            <AuthForm
              variant="page"
              initialError={authError}
              nextPath={nextPath}
              showReviewerLogin={showReviewerLogin}
              onSuccess={() => router.push(nextPath)}
            />
          </div>
        </section>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[440px] px-4 py-16 text-center text-sm text-[#53635A]">
          로그인 화면을 불러오는 중...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
