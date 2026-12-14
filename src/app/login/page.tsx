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
  const nextPath = searchParams.get("next") || "/";
  const { isLiveMode, isAuthenticated, hydrated } = useApp();

  useEffect(() => {
    if (hydrated && isLiveMode && isAuthenticated) {
      router.replace(nextPath.startsWith("/") ? nextPath : "/");
    }
  }, [hydrated, isLiveMode, isAuthenticated, nextPath, router]);

  return (
    <div className="mx-auto max-w-md px-4 pt-10 pb-16 sm:pt-16">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3 py-1.5 text-[12px] font-medium text-[#474B52] transition hover:bg-black/[0.09] hover:text-[#131517]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          홈으로
        </Link>
      </div>

      <div className="overflow-hidden rounded-[26px] border border-black/[0.07] bg-white p-6 sm:p-8 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.12)]">
        <div className="mb-6 text-center">
          <p className="text-[12px] font-medium text-[#696D73]">
            Back to Raw ✦ · Return to Raw Energy
          </p>
          <h1 className="mt-1.5 text-[24px] font-semibold tracking-[-0.03em] text-[#131517]">
            살아있는 에너지가 모이는 공간
          </h1>
          <p className="mt-1.5 text-[13px] text-[#696D73]">
            5초 로그인으로 세션 신청, 체크인 패스, 월 0원 호스트 스튜디오를 바로 시작하세요.
          </p>
        </div>

        <AuthForm
          initialTab="signin"
          nextPath={nextPath}
          onSuccess={() => router.push(nextPath.startsWith("/") ? nextPath : "/")}
        />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-[#696D73]">
          로그인 화면을 불러오는 중...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
