"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RotateCcw } from "lucide-react";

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
    <div className="mx-auto max-w-lg px-4 pt-16 pb-24 sm:px-6 text-center">
      <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 sm:p-10 space-y-5">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-[6px] border border-[#E8451E]/30 bg-[#E8451E]/[0.08] text-[#E8451E]">
          <AlertCircle className="h-6 w-6" />
        </span>

        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#E8451E]">
            UNEXPECTED ERROR
          </p>
          <h1 className="mt-1.5 font-display text-[23px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep">
            일시적인 오류가 발생했습니다
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
            잠시 후 다시 시도해 주세요. 문제가 계속되면 홈으로 돌아가 새로 접속해 주세요.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
          >
            <RotateCcw className="h-4 w-4" /> 다시 시도하기
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white px-5 py-3 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
          >
            홈으로 이동
          </Link>
        </div>
      </div>
    </div>
  );
}
