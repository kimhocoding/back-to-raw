"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Receipt,
  Ticket,
} from "lucide-react";
import { useApp } from "@/lib/store";

interface ConfirmState {
  status: "loading" | "success" | "error";
  message: string;
  sessionSlug?: string;
  sessionTitle?: string;
  checkinCode?: string;
  receiptUrl?: string | null;
  amount?: number;
  registrationStatus?: string;
  autoRefunded?: boolean;
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const { refreshData } = useApp();
  const paymentKey = searchParams.get("paymentKey") || "";
  const orderId = searchParams.get("orderId") || "";
  const amount = searchParams.get("amount") || "";

  const calledRef = useRef(false);
  const [state, setState] = useState<ConfirmState>(() =>
    !paymentKey || !orderId || !amount
      ? {
          status: "error",
          message: "결제 승인 정보가 올바르지 않습니다. 내 일정에서 신청 상태를 확인해 주세요.",
        }
      : {
          status: "loading",
          message: "결제 승인과 자리 확정을 안전하게 검증하고 있습니다...",
        }
  );

  useEffect(() => {
    if (!paymentKey || !orderId || !amount || calledRef.current) return;
    calledRef.current = true;

    const confirm = async () => {
      try {
        const res = await fetch("/api/payments/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentKey,
            orderId,
            amount: Number(amount),
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          message?: string;
          sessionSlug?: string;
          sessionTitle?: string;
          checkinCode?: string;
          receiptUrl?: string | null;
          amount?: number;
          status?: string;
          autoRefunded?: boolean;
        };

        if (!res.ok || !data.ok) {
          setState({
            status: "error",
            message: data.message || "결제 승인 검증에 실패했습니다.",
            sessionSlug: data.sessionSlug,
            autoRefunded: data.autoRefunded,
          });
          return;
        }

        await refreshData();
        setState({
          status: "success",
          message: data.message || "결제 및 세션 참여가 완료되었습니다.",
          sessionSlug: data.sessionSlug,
          sessionTitle: data.sessionTitle,
          checkinCode: data.checkinCode,
          receiptUrl: data.receiptUrl,
          amount: data.amount ?? Number(amount),
          registrationStatus: data.status,
        });
      } catch {
        setState({
          status: "error",
          message: "결제 승인 요청 중 네트워크 오류가 발생했습니다.",
        });
      }
    };

    void confirm();
  }, [paymentKey, orderId, amount, refreshData]);

  return (
    <div className="mx-auto max-w-lg px-4 pt-12 pb-24 sm:px-6">
      <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white">
        {state.status === "loading" && (
          <div className="p-10 text-center space-y-3">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#0E0F10]" />
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E9298]">
              VERIFYING PAYMENT
            </p>
            <h1 className="font-display text-[20px] font-extrabold text-[#0E0F10]">
              결제 승인 확인 중
            </h1>
            <p className="text-[13.5px] text-[#5A5D62] break-keep">{state.message}</p>
          </div>
        )}

        {state.status === "success" && (
          <>
            <div className="border-b border-[#E6E5E0] bg-[#0E0F10] px-6 py-6 text-white">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-white/75">
                <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                PAYMENT CONFIRMED
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-[#E8451E]" />
                <h1 className="font-display text-[23px] font-extrabold tracking-[-0.03em]">
                  {state.registrationStatus === "pending_payment"
                    ? "결제 완료 · 호스트 승인 대기"
                    : "결제 및 참여 확정 완료"}
                </h1>
              </div>
              {state.sessionTitle && (
                <p className="mt-1.5 text-[13.5px] text-white/75 break-keep">
                  {state.sessionTitle}
                </p>
              )}
            </div>

            <div className="space-y-5 p-6">
              <p className="text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
                {state.message}
              </p>

              <div className="divide-y divide-[#E6E5E0] rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] text-[13px]">
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#5A5D62]">주문번호</span>
                  <span className="font-mono text-[12px] font-semibold text-[#0E0F10]">
                    {orderId}
                  </span>
                </div>
                {state.amount && (
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[#5A5D62]">결제 금액</span>
                    <span className="font-display font-extrabold tabular-nums text-[#0E0F10]">
                      {state.amount.toLocaleString("ko-KR")}원
                    </span>
                  </div>
                )}
                {state.checkinCode && (
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[#5A5D62]">체크인 코드</span>
                    <span className="rounded-[4px] border border-[#DCDAD3] bg-white px-2.5 py-0.5 font-mono text-[12px] font-bold tabular-nums text-[#0E0F10]">
                      {state.checkinCode}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                {state.sessionSlug && (
                  <Link
                    href={`/s/${state.sessionSlug}`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E]"
                  >
                    세션 상세 · 오픈채팅 확인
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/my"
                    className="inline-flex items-center justify-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white py-2.5 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                  >
                    <Ticket className="h-3.5 w-3.5" /> 내 일정 · 패스
                  </Link>
                  {state.receiptUrl ? (
                    <a
                      href={state.receiptUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] py-2.5 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                    >
                      <Receipt className="h-3.5 w-3.5" /> 영수증 보기
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <Link
                      href="/"
                      className="inline-flex items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] py-2.5 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                    >
                      다른 세션 탐색
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {state.status === "error" && (
          <div className="p-8 text-center space-y-4">
            <AlertCircle className="mx-auto h-9 w-9 text-[#E8451E]" />
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#E8451E]">
                PAYMENT VERIFICATION FAILED
              </p>
              <h1 className="mt-1.5 font-display text-[21px] font-extrabold text-[#0E0F10]">
                {state.autoRefunded
                  ? "정원 마감으로 자동 환불되었습니다"
                  : "결제 승인을 완료하지 못했습니다"}
              </h1>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
                {state.message}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {state.sessionSlug && (
                <Link
                  href={`/s/${state.sessionSlug}`}
                  className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
                >
                  세션으로 돌아가기
                </Link>
              )}
              <Link
                href="/my"
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
              >
                내 일정 확인
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-20 text-center text-sm text-[#5A5D62]">
          결제 결과를 불러오는 중...
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
