"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Receipt,
} from "lucide-react";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";

interface ConfirmedPaymentResult {
  isTestMode: boolean;
  orderId: string;
  orderName: string;
  totalAmount: number;
  method: string;
  approvedAt: string;
  receiptUrl: string | null;
}

function formatApprovedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function PlanPaymentSuccessContent() {
  const searchParams = useSearchParams();
  const paymentKey = (searchParams.get("paymentKey") ?? "").trim();
  const orderId = (searchParams.get("orderId") ?? "").trim();
  const amountRaw = (searchParams.get("amount") ?? "").trim();
  const plan = (searchParams.get("plan") ?? "plus").trim();
  const buyer = (searchParams.get("buyer") ?? "").trim();

  const amountNum = Number(amountRaw);
  const hasValidParams =
    Boolean(paymentKey) &&
    Boolean(orderId) &&
    Number.isFinite(amountNum) &&
    amountNum > 0;

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    hasValidParams ? "loading" : "error"
  );
  const [result, setResult] = useState<ConfirmedPaymentResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>(
    hasValidParams ? "" : "결제 확인에 필요한 주문 정보가 올바르지 않습니다."
  );

  const calledRef = useRef(false);

  useEffect(() => {
    if (!hasValidParams || calledRef.current) return;
    calledRef.current = true;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/payments/plan-confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentKey,
            orderId,
            amount: amountNum,
            plan,
            buyerName: buyer,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          message?: string;
          isTestMode?: boolean;
          orderId?: string;
          orderName?: string;
          totalAmount?: number;
          method?: string;
          approvedAt?: string;
          receiptUrl?: string | null;
        };

        if (cancelled) return;

        if (!res.ok || !json.ok) {
          setStatus("error");
          setErrorMessage(
            json.message || "결제 승인 확인에 실패했습니다. 잠시 후 다시 시도해 주세요."
          );
          return;
        }

        setResult({
          isTestMode: Boolean(json.isTestMode),
          orderId: json.orderId || orderId,
          orderName: json.orderName || "Back to Raw Plus 단일 세션 패스",
          totalAmount:
            typeof json.totalAmount === "number" ? json.totalAmount : amountNum,
          method: json.method || "카드",
          approvedAt: json.approvedAt || new Date().toISOString(),
          receiptUrl: json.receiptUrl ?? null,
        });
        setStatus("success");
      } catch {
        if (cancelled) return;
        setStatus("error");
        setErrorMessage("네트워크 오류로 결제 승인을 확인하지 못했습니다.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hasValidParams, paymentKey, orderId, amountNum, plan, buyer]);

  return (
    <div className="pine-mist-backdrop min-h-[78vh] bg-[#FAFBF9] px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
      <div className="mx-auto max-w-[520px]">
        <div
          data-testid="plan-payment-success-card"
          className="rounded-[26px] border border-[#121F18]/[0.08] bg-white p-7 text-center shadow-[0_24px_60px_-28px_rgba(18,31,24,0.22)] sm:p-9"
        >
          {status === "loading" && (
            <div className="space-y-4 py-8">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF4F0] text-[#1B4332]">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
              <h1 className="font-display text-[20px] font-extrabold tracking-[-0.03em] text-[#121F18]">
                결제 승인을 안전하게 확인하고 있습니다...
              </h1>
              <p className="text-[13px] text-[#53635A] break-keep">
                잠시만 기다려 주세요. 창을 닫지 마세요.
              </p>
            </div>
          )}

          {status === "success" && result && (
            <div className="space-y-6">
              <div className="flex flex-col items-center">
                <RawPebbleCharacter variant="default" size={56} interactive />
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#EEF4F0] px-3.5 py-1 text-[11.5px] font-extrabold text-[#1B4332]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {result.isTestMode
                    ? "테스트 결제 승인 완료 (실제 미청구)"
                    : "결제 완료"}
                </span>
                <h1 className="mt-3 font-display text-[23px] font-extrabold tracking-[-0.03em] text-[#121F18] break-keep">
                  유료 패스 결제가 완료되었습니다
                </h1>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#53635A] break-keep">
                  지금 바로 세션을 개설하고 Plus 단일 세션 패스 혜택을 이용해 보세요.
                </p>
              </div>

              <dl className="space-y-2.5 rounded-[18px] border border-[#121F18]/[0.08] bg-[#FAFBF9] p-4 text-left text-[13px]">
                <div className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-[#7C8C83]">상품명</dt>
                  <dd className="text-right font-bold text-[#121F18] break-keep">
                    {result.orderName}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-[#7C8C83]">주문번호</dt>
                  <dd className="break-all text-right font-mono text-[12px] font-semibold text-[#53635A]">
                    {result.orderId}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-[#121F18]/[0.06] pt-2.5">
                  <dt className="shrink-0 text-[#7C8C83]">결제금액</dt>
                  <dd className="font-display text-[17px] font-extrabold tabular-nums text-[#1B4332]">
                    {result.totalAmount.toLocaleString("ko-KR")}원
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="shrink-0 text-[#7C8C83]">결제수단</dt>
                  <dd className="font-semibold text-[#121F18]">{result.method}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="shrink-0 text-[#7C8C83]">승인시각</dt>
                  <dd className="font-grotesk text-[12px] tabular-nums text-[#53635A]">
                    {formatApprovedAt(result.approvedAt)}
                  </dd>
                </div>
              </dl>

              {result.receiptUrl && (
                <a
                  href={result.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-[#1B4332]/25 bg-[#F5F9F6] px-4 text-[13px] font-bold text-[#1B4332] transition-colors hover:bg-[#EEF4F0]"
                >
                  <Receipt className="h-3.5 w-3.5" />
                  <span>카드 매출전표(영수증) 보기</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href="/new"
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-[#1B4332] px-5 text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                >
                  세션 만들러 가기
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-full border border-[#121F18]/[0.12] bg-white px-5 text-[13.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
                >
                  요금제로 돌아가기
                </Link>
              </div>
            </div>
          )}

          {status === "error" && (
            <div className="space-y-5 py-2">
              <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF2EF] text-[#B84A32]">
                <AlertCircle className="h-6 w-6" />
              </span>
              <div>
                <h1 className="font-display text-[21px] font-extrabold tracking-[-0.03em] text-[#121F18]">
                  결제 승인을 완료하지 못했습니다
                </h1>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#53635A] break-keep">
                  {errorMessage}
                </p>
              </div>
              <div className="rounded-[16px] border border-[#121F18]/[0.08] bg-[#FAFBF9] px-4 py-3 text-[12.5px] leading-relaxed text-[#53635A] break-keep">
                승인이 완료되지 않은 결제는 청구되지 않습니다. 요금제 페이지로 돌아가 다시 시도하거나 취소·환불 규정을 확인해 주세요.
              </div>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href="/pricing"
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-[#1B4332] px-5 text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                >
                  요금제로 돌아가기
                </Link>
                <Link
                  href="/refund-policy"
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-full border border-[#121F18]/[0.12] bg-white px-5 text-[13.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
                >
                  취소·환불 규정 보기
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PlanPaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[72vh] items-center justify-center bg-[#FAFBF9] px-4 py-20 text-center text-sm text-[#53635A]">
          결제 승인 정보를 불러오는 중...
        </div>
      }
    >
      <PlanPaymentSuccessContent />
    </Suspense>
  );
}
