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
  const from = searchParams.get("from") || "";

  const isFromPricing = from === "pricing";
  const isUserCancel =
    code.toUpperCase().includes("CANCEL") || message.includes("취소");

  return (
    <div className="pine-mist-backdrop min-h-[78vh] bg-[#FAFBF9] px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
      <div className="mx-auto max-w-[500px]">
        <div
          data-testid="payment-fail-card"
          className="space-y-5 rounded-[26px] border border-[#121F18]/[0.08] bg-white p-7 text-center shadow-[0_24px_60px_-28px_rgba(18,31,24,0.22)] sm:p-9"
        >
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#B84A32]/20 bg-[#FDF2EF] text-[#B84A32]">
            <AlertCircle className="h-6 w-6" />
          </span>

          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7C8C83]">
              {code}
            </p>
            <h1 className="mt-1.5 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#121F18] break-keep">
              {isUserCancel ? "결제가 취소되었습니다" : "결제 처리에 실패했습니다"}
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#53635A] break-keep">
              {message}
            </p>
          </div>

          <div className="rounded-[16px] border border-[#121F18]/[0.08] bg-[#FAFBF9] px-4 py-3.5 text-[12.5px] leading-relaxed text-[#53635A] break-keep">
            {isFromPricing
              ? "결제 금액은 청구되지 않았습니다. 요금제 페이지로 돌아가 다시 시도할 수 있습니다."
              : "결제 금액은 청구되지 않았습니다. 세션 페이지로 돌아가 결제 수단을 다시 선택하거나 계좌이체로 신청할 수 있습니다."}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            {isFromPricing ? (
              <Link
                href="/pricing"
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-5 text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
              >
                <ArrowLeft className="h-4 w-4" />
                요금제로 돌아가기
              </Link>
            ) : slug ? (
              <Link
                href={`/s/${slug}`}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-5 text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
              >
                <ArrowLeft className="h-4 w-4" />
                세션으로 돌아가 다시 신청
              </Link>
            ) : (
              <Link
                href="/"
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-5 text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
              >
                <ArrowLeft className="h-4 w-4" />
                홈으로 돌아가기
              </Link>
            )}
            <Link
              href="/refund-policy"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-full border border-[#121F18]/[0.12] bg-white px-5 text-[13px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
            >
              취소·환불 규정 보기
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PaymentFailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[72vh] items-center justify-center bg-[#FAFBF9] px-4 py-20 text-center text-sm text-[#53635A]">
          결제 안내를 불러오는 중...
        </div>
      }
    >
      <PaymentFailContent />
    </Suspense>
  );
}
