import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BUSINESS_INFO } from "@/lib/business";

export const metadata: Metadata = {
  title: "취소 및 환불 안내",
  description:
    "Back to Raw 호스트 직접 정산(계좌이체·송금 링크) 세션의 취소·환불 및 보증금 환급 기준입니다.",
};

export default function RefundPolicyPage() {
  return (
    <div className="mx-auto max-w-[820px] px-4 pt-8 pb-24 sm:px-6 md:pb-16 space-y-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> 홈으로
        </Link>
      </div>

      <header className="border-b border-[#0E0F10] pb-6">
        <h1 className="font-display text-[30px] sm:text-[34px] font-extrabold tracking-[-0.04em] text-[#0E0F10]">
          취소 및 환불 안내
        </h1>
        <p className="mt-2 font-grotesk text-[12.5px] tabular-nums text-[#8E9298]">
          시행일: 2026년 12월 23일 · 운영사: {BUSINESS_INFO.name} ({BUSINESS_INFO.serviceName})
        </p>
      </header>

      <article className="space-y-7 text-[14px] leading-[1.8] text-[#0E0F10] break-keep">
        <section className="space-y-3">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            1. 호스트 직접 정산 세션 취소 및 환불 기준
          </h2>
          <p className="text-[#5A5D62]">
            Back to Raw의 유료 참가비 및 보증금은 결제 수수료 0%로 호스트 계좌 또는 토스·카카오페이 송금 링크를 통해 직접 정산됩니다. 환불 또한 호스트가 직접 계좌이체 또는 송금으로 처리합니다.
          </p>
          <div className="overflow-hidden rounded-[6px] border border-[#E6E5E0]">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#E6E5E0] bg-[#F5F4F0]">
                  <th className="px-4 py-2.5 font-bold text-[#0E0F10]">취소 시점</th>
                  <th className="px-4 py-2.5 font-bold text-[#0E0F10]">권장 환불 기준</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E5E0] text-[#5A5D62]">
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">
                    취소 마감 전 (기본 시작 24시간 전)
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">
                    참가비 · 보증금 100% 전액 환불
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">
                    취소 마감 경과 후 / 당일 불참(노쇼)
                  </td>
                  <td className="px-4 py-3">
                    장소·인원 확정으로 환불 불가 (호스트 사전 협의 시 예외 가능)
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">
                    입금 확인 전 · 승인 대기 · 대기자 취소
                  </td>
                  <td className="px-4 py-3">
                    시점과 무관하게 자유 취소 (이미 송금한 경우 호스트 확인 후 전액 반환)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[12.5px] text-[#8E9298]">
            ※ 개별 세션 초대장에 호스트가 명시한 취소·환불 안내가 있는 경우 해당 기준이 우선 적용됩니다.
          </p>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            2. 노쇼 방지 보증금 환급
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-[#5A5D62]">
            <li>
              <strong className="font-bold text-[#0E0F10]">현장 출석 시 100% 환급:</strong> 현장 출석 체크 완료 후 호스트가 안내한 일정에 따라 보증금 전액을 계좌 또는 간편송금으로 환급합니다.
            </li>
            <li>
              <strong className="font-bold text-[#0E0F10]">취소 마감 전 취소:</strong> 마감 전 취소 시 보증금 전액을 환급합니다.
            </li>
            <li>
              <strong className="font-bold text-[#0E0F10]">무단 불참(노쇼):</strong> 노쇼 시 보증금은 환급되지 않으며 호스트의 커뮤니티 운영 정책에 따릅니다.
            </li>
          </ul>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            3. 호스트 사유 · 악천후로 인한 취소
          </h2>
          <p className="text-[#5A5D62]">
            호스트의 사정, 최소 인원 미달, 호우·폭설·기상 특보 등 불가피한 악천후로 세션이 취소되면 시점과 무관하게 참가비 및 보증금 <strong className="font-bold text-[#0E0F10]">100% 전액 환불</strong>됩니다.
          </p>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            4. 환불 절차 및 문의
          </h2>
          <p className="text-[#5A5D62]">
            환불 요청은 해당 세션 호스트에게 직접 연락하여 환불받을 계좌를 전달해 주시면 호스트 확인 후 영업일 기준 <strong className="font-bold text-[#0E0F10] tabular-nums">1~3일</strong> 이내 처리됩니다. 호스트 연락이 닿지 않거나 플랫폼 지원이 필요한 경우 {BUSINESS_INFO.supportEmail}
            {BUSINESS_INFO.supportPhone ? ` (${BUSINESS_INFO.supportPhone})` : ""}로 문의해 주세요.
          </p>
        </section>
      </article>

      <div className="flex flex-wrap gap-4 border-t border-[#E6E5E0] pt-6 text-[12.5px] font-semibold">
        <Link href="/terms" className="text-[#0E0F10] underline underline-offset-4 hover:text-[#E8451E]">
          서비스 이용약관
        </Link>
        <Link href="/privacy" className="text-[#0E0F10] underline underline-offset-4 hover:text-[#E8451E]">
          개인정보처리방침
        </Link>
      </div>
    </div>
  );
}
