"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RotateCcw } from "lucide-react";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Back to Raw runtime error:", error);
  }, [error]);

  return (
    <div className="pine-mist-backdrop min-h-screen bg-[#FAFBF9]">
      <div className="mx-auto max-w-lg px-4 pb-24 pt-16 text-center sm:px-6">
        <div className="space-y-5 rounded-[28px] border border-[#121F18]/[0.08] bg-white p-8 shadow-[0_24px_54px_-28px_rgba(18,31,24,0.18)] sm:p-10">
          <div className="flex justify-center">
            <RawPebbleCharacter variant="default" size={58} />
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF2EF] px-3.5 py-1 font-jakarta text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#B84A32]">
            <AlertCircle className="h-3.5 w-3.5" />
            UNEXPECTED ERROR
          </div>

          <div>
            <h1 className="font-display text-[23px] font-extrabold tracking-[-0.03em] text-[#121F18] break-keep">
              일시적인 오류가 발생했어요
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#53635A] break-keep">
              잠시 후 다시 시도해 주세요. 문제가 계속되면 홈으로 돌아가 새로 접속해 주세요.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-6 text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
            >
              <RotateCcw className="h-4 w-4" />
              다시 시도하기
            </button>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-full border border-[#121F18]/[0.12] bg-white px-6 text-[13px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332] hover:text-[#1B4332]"
            >
              홈으로 이동
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
