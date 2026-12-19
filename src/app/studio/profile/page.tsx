"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useApp } from "@/lib/store";
import { HostOnboardingForm } from "@/components/HostOnboardingForm";
import { StudioSubNav } from "@/components/StudioSubNav";

export default function HostProfileSettingsPage() {
  const router = useRouter();
  const { isLiveMode, isAuthenticated, openAuthModal, myHostProfile } = useApp();

  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-16 pb-24 sm:px-6 text-center">
        <div
          data-testid="profile-login-gate"
          className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 sm:p-10"
        >
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
            호스트 프로필 설정
          </p>
          <h1 className="mt-3 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep">
            먼저 5초 로그인해 주세요
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
            로그인 후 나만의 전용{" "}
            <code className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-1.5 py-0.5 font-mono text-[12px] text-[#0E0F10]">
              /@handle
            </code>{" "}
            캘린더를 등록하거나 수정할 수 있습니다.
          </p>
          <button
            type="button"
            onClick={() =>
              openAuthModal("호스트 프로필을 설정하려면 5초 로그인해 주세요.")
            }
            className="mt-6 inline-flex items-center justify-center rounded-[6px] bg-[#0E0F10] px-6 py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
          >
            5초 로그인 / 시작하기
          </button>
        </div>
      </div>
    );
  }

  if (!myHostProfile) {
    return (
      <div className="mx-auto max-w-[1160px] px-4 pt-6 pb-24 sm:pt-8 sm:px-6 md:pb-12 space-y-6">
        <div className="flex items-center gap-3 border-b border-[#E6E5E0] pb-4">
          <Link
            href="/studio"
            aria-label="호스트 스튜디오로 돌아가기"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[11.5px] font-medium text-[#5A5D62]">신규 호스트 등록</p>
            <h1 className="font-display text-[20px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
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
    <div className="mx-auto max-w-[1160px] px-4 pt-6 pb-24 sm:px-6 md:pb-12 space-y-6">
      <StudioSubNav active="profile" />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E5E0] pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/studio"
            aria-label="호스트 스튜디오로 돌아가기"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[11.5px] font-medium text-[#5A5D62]">링크인바이오 캘린더 설정</p>
            <h1 className="font-display text-[20px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
              호스트 프로필
            </h1>
          </div>
        </div>
        <Link
          href={`/@${myHostProfile.handle}`}
          className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-1.5 font-mono text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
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
