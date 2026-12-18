"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";

function PaymentFailContent() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code") || "PAYMENT_CANCELLED";
  const message =
    searchParams.get("message") || "결제가 취소되었거나 완료되지 않았습니다.";
  const slug = searchParams.get("slug") || "";

  const isUserCancel =
    code.toUpperCase().includes("CANCEL") || message.includes("취소");

  return (
    <div className="mx-auto max-w-lg px-4 pt-14 pb-24 sm:px-6">
      <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white p-8 text-center space-y-5">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-[6px] border border-[#E8451E]/30 bg-[#E8451E]/[0.08] text-[#E8451E]">
          <AlertCircle className="h-6 w-6" />
        </span>

        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E9298]">
            {code}
          </p>
          <h1 className="mt-1.5 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep">
            {isUserCancel ? "결제가 취소되었습니다" : "결제 처리에 실패했습니다"}
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
            {message}
          </p>
        </div>

        <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-4 py-3 text-[12px] text-[#5A5D62] break-keep">
          결제 금액은 청구되지 않았습니다. 세션 페이지로 돌아가 결제 수단을 다시 선택하거나 계좌이체로 신청할 수 있습니다.
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          {slug ? (
            <Link
              href={`/s/${slug}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              <ArrowLeft className="h-4 w-4" />
              세션으로 돌아가 다시 신청
            </Link>
          ) : (
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              <ArrowLeft className="h-4 w-4" />
              세션 탐색으로 돌아가기
            </Link>
          )}
          <Link
            href="/refund-policy"
            className="inline-flex items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white px-5 py-3 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
          >
            취소·환불 규정 보기
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PaymentFailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-20 text-center text-sm text-[#5A5D62]">
          결제 안내를 불러오는 중...
        </div>
      }
    >
      <PaymentFailContent />
    </Suspense>
  );
}
