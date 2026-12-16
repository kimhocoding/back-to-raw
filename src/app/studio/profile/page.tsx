"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Sparkles } from "lucide-react";
import { useApp } from "@/lib/store";
import { HostOnboardingForm } from "@/components/HostOnboardingForm";

export default function HostProfileSettingsPage() {
  const router = useRouter();
  const { isLiveMode, isAuthenticated, openAuthModal, myHostProfile } = useApp();

  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-16 sm:px-6 text-center">
        <div
          data-testid="profile-login-gate"
          className="rounded-[24px] border border-black/[0.07] bg-white p-8 shadow-[0_12px_32px_-16px_rgba(17,19,21,0.12)]"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-3 py-1 text-[11px] font-bold text-[#C8FF00]">
            <Sparkles className="h-3 w-3" /> 호스트 프로필 설정
          </span>
          <h1 className="mt-4 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#111315]">
            먼저 5초 로그인해 주세요
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#5C6066]">
            로그인 후 나만의 전용{" "}
            <code className="rounded bg-black/[0.05] px-1.5 py-0.5 font-mono text-[12px] text-[#111315]">
              /@handle
            </code>{" "}
            캘린더를 등록하거나 수정할 수 있습니다.
          </p>
          <button
            type="button"
            onClick={() =>
              openAuthModal("호스트 프로필을 설정하려면 5초 로그인해 주세요.")
            }
            className="mt-6 inline-flex items-center justify-center rounded-full bg-[#111315] px-6 py-3 text-[14px] font-extrabold text-[#C8FF00] transition hover:brightness-110"
          >
            5초 로그인 / 시작하기
          </button>
        </div>
      </div>
    );
  }

  if (!myHostProfile) {
    return (
      <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:pt-8 sm:px-6 space-y-5">
        <div className="flex items-center gap-3">
          <Link
            href="/studio"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#111315] hover:bg-black/[0.1]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[12px] text-[#5C6066]">신규 호스트 등록</p>
            <h1 className="font-display text-[20px] font-extrabold text-[#111315]">
              호스트 캘린더 개설
            </h1>
          </div>
        </div>

        <HostOnboardingForm
          mode="create"
          onComplete={() => router.push("/studio")}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:pt-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/studio"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#111315] hover:bg-black/[0.1]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[12px] text-[#5C6066]">링크인바이오 캘린더 설정</p>
            <h1 className="font-display text-[20px] font-extrabold text-[#111315]">
              호스트 프로필
            </h1>
          </div>
        </div>
        <Link
          href={`/@${myHostProfile.handle}`}
          className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3.5 py-1.5 font-mono text-[12px] font-semibold text-[#111315] hover:bg-black/[0.1]"
        >
          /@{myHostProfile.handle} <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {/* Keyed sub-form prevents stale empty state after async profile hydration */}
      <HostOnboardingForm
        key={myHostProfile.id}
        mode="edit"
        initialProfile={myHostProfile}
      />
    </div>
  );
}
