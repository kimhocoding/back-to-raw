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
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";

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
    <div className="pine-mist-backdrop min-h-screen bg-[#FAFBF9]">
      <div className="mx-auto max-w-lg px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
        <div className="overflow-hidden rounded-[24px] border border-[#121F18]/[0.08] bg-white shadow-[0_24px_54px_-28px_rgba(18,31,24,0.18)]">
          {state.status === "loading" && (
            <div className="space-y-3 p-10 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#1B4332]" />
              <p className="font-jakarta text-[11px] font-bold uppercase tracking-[0.08em] text-[#7C8C83]">
                VERIFYING PAYMENT
              </p>
              <h1 className="font-display text-[20px] font-extrabold text-[#121F18]">
                결제 승인 확인 중
              </h1>
              <p className="text-[13.5px] text-[#53635A] break-keep">{state.message}</p>
            </div>
          )}

          {state.status === "success" && (
            <>
              <div className="bg-[#1B4332] px-6 py-6 text-[#FAFBF9]">
                <p className="inline-flex items-center gap-2 font-jakarta text-[11px] font-bold uppercase tracking-[0.08em] text-[#C6DDD0]">
                  PAYMENT CONFIRMED
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <CheckCircle2 className="h-6 w-6 shrink-0 text-[#9FD3B8]" />
                  <h1 className="font-display text-[22px] font-extrabold tracking-[-0.03em]">
                    {state.registrationStatus === "pending_payment"
                      ? "결제 완료 · 호스트 승인 대기"
                      : "결제 및 참여 확정 완료"}
                  </h1>
                </div>
                {state.sessionTitle && (
                  <p className="mt-1.5 text-[13.5px] text-[#D8EAE0] break-keep">
                    {state.sessionTitle}
                  </p>
                )}
              </div>

              <div className="space-y-5 p-6">
                <p className="text-[13.5px] leading-relaxed text-[#53635A] break-keep">
                  {state.message}
                </p>

                <div className="divide-y divide-[#121F18]/[0.07] rounded-[16px] border border-[#121F18]/[0.08] bg-[#FAFBF9] text-[13px]">
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[#53635A]">주문번호</span>
                    <span className="font-mono text-[12px] font-semibold text-[#121F18]">
                      {orderId}
                    </span>
                  </div>
                  {state.amount && (
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="text-[#53635A]">결제 금액</span>
                      <span className="font-display font-extrabold tabular-nums text-[#1B4332]">
                        {state.amount.toLocaleString("ko-KR")}원
                      </span>
                    </div>
                  )}
                  {state.checkinCode && (
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="text-[#53635A]">체크인 코드</span>
                      <span className="rounded-full border border-[#1B4332]/20 bg-white px-3 py-0.5 font-mono text-[12px] font-bold tabular-nums text-[#1B4332]">
                        {state.checkinCode}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2.5 pt-1">
                  {state.sessionSlug && (
                    <Link
                      href={`/s/${state.sessionSlug}`}
                      className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#1B4332] text-[14px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                    >
                      세션 상세 · 오픈채팅 확인
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/my"
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.12] bg-white text-[13px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332] hover:text-[#1B4332]"
                    >
                      <Ticket className="h-3.5 w-3.5" /> 내 일정 · 패스
                    </Link>
                    {state.receiptUrl ? (
                      <a
                        href={state.receiptUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.12] bg-[#FAFBF9] text-[13px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332] hover:text-[#1B4332]"
                      >
                        <Receipt className="h-3.5 w-3.5" /> 영수증 보기
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <Link
                        href="/explore"
                        className="inline-flex h-10 items-center justify-center rounded-full border border-[#121F18]/[0.12] bg-[#FAFBF9] text-[13px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332] hover:text-[#1B4332]"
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
            <div className="space-y-4 p-8 text-center">
              <div className="flex justify-center">
                <RawPebbleCharacter variant="default" size={56} />
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF2EF] px-3 py-1 font-jakarta text-[11px] font-bold uppercase tracking-[0.06em] text-[#B84A32]">
                <AlertCircle className="h-3.5 w-3.5" />
                PAYMENT VERIFICATION FAILED
              </span>
              <div>
                <h1 className="font-display text-[21px] font-extrabold text-[#121F18]">
                  {state.autoRefunded
                    ? "정원 마감으로 자동 환불되었습니다"
                    : "결제 승인을 완료하지 못했습니다"}
                </h1>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#53635A] break-keep">
                  {state.message}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {state.sessionSlug && (
                  <Link
                    href={`/s/${state.sessionSlug}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1B4332] px-5 text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                  >
                    세션으로 돌아가기
                  </Link>
                )}
                <Link
                  href="/my"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#121F18]/[0.12] bg-white px-5 text-[13px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332] hover:text-[#1B4332]"
                >
                  내 일정 확인
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="pine-mist-backdrop min-h-screen bg-[#FAFBF9]">
          <div className="mx-auto max-w-lg px-4 py-20 text-center text-sm text-[#53635A]">
            결제 결과를 불러오는 중...
          </div>
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
