import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BUSINESS_INFO } from "@/lib/business";

export const metadata: Metadata = {
  title: "취소 및 환불 규정 — Back to Raw",
  description:
    "Back to Raw 유료 세션 취소·환불 기준 및 노쇼 방지 보증금 100% 자동 환급 규정입니다.",
};

export default function RefundPolicyPage() {
  return (
    <div className="mx-auto max-w-[820px] px-4 pt-8 pb-24 sm:px-6 md:pb-16 space-y-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> 탐색으로 돌아가기
        </Link>
      </div>

      <header className="border-b border-[#0E0F10] pb-6">
        <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
          <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
          LEGAL · REFUND & CANCELLATION POLICY
        </p>
        <h1 className="mt-2.5 font-display text-[30px] sm:text-[36px] font-extrabold tracking-[-0.04em] text-[#0E0F10]">
          취소 및 환불 규정
        </h1>
        <p className="mt-2 font-grotesk text-[12.5px] tabular-nums text-[#8E9298]">
          시행일: 2026년 12월 19일 · 운영사: {BUSINESS_INFO.name} ({BUSINESS_INFO.serviceName}) · 전자상거래법 기준 준수
        </p>
      </header>

      <article className="space-y-7 text-[14px] leading-[1.8] text-[#0E0F10] break-keep">
        <section className="space-y-3">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            1. 유료 세션 (원데이 이벤트 · 클래스) 취소 및 환불
          </h2>
          <div className="overflow-hidden rounded-[6px] border border-[#E6E5E0]">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#E6E5E0] bg-[#F5F4F0]">
                  <th className="px-4 py-2.5 font-bold text-[#0E0F10]">취소 시점</th>
                  <th className="px-4 py-2.5 font-bold text-[#0E0F10]">환불 기준</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E5E0] text-[#5A5D62]">
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">
                    세션별 취소 마감 기한 전 (기본 시작 24시간 전)
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">
                    결제 금액 100% 전액 자동 환불 (플랫폼 수수료 포함)
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">
                    취소 마감 기한 경과 후 / 당일 불참(노쇼)
                  </td>
                  <td className="px-4 py-3">
                    장소 대관·강사 배정·인원 확정 완료로 인해 직접 취소 및 환불 불가 (단, 호스트 승인 시 예외 환불 가능)
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">
                    승인 대기 · 대기자 상태에서의 취소
                  </td>
                  <td className="px-4 py-3">
                    시점과 관계없이 언제든 자유롭게 취소 및 전액 환불 가능
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[12.5px] text-[#8E9298]">
            ※ 개별 세션 페이지에 별도의 취소 마감 기한(예: 48시간 전, 12시간 전)이 명시된 경우 해당 기준이 우선 적용됩니다.
          </p>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            2. 노쇼 방지 보증금 세션 환급 기준
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-[#5A5D62]">
            <li>
              <strong className="font-bold text-[#0E0F10]">현장 출석 시 100% 자동 환급:</strong> 호스트 또는 스태프가 현장 출석 체크를 완료하면 결제하신 보증금 전액이 결제 수단으로 자동 환급(결제 취소)됩니다.
            </li>
            <li>
              <strong className="font-bold text-[#0E0F10]">취소 마감 전 취소:</strong> 취소 마감 기한 전 신청 취소 시 보증금 전액이 환불됩니다.
            </li>
            <li>
              <strong className="font-bold text-[#0E0F10]">당일 무단 불참(노쇼):</strong> 노쇼 시 보증금은 환급되지 않으며, 크루 운영 및 노쇼 방어 정책에 따라 처리됩니다.
            </li>
          </ul>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            3. 호스트 사유 또는 악천후로 인한 세션 취소
          </h2>
          <p className="text-[#5A5D62]">
            호스트의 사정, 최소 인원 미달, 호우·폭설·미세먼지 경보 등 불가피한 기상 악화로 세션이 취소되는 경우 결제하신 참가비 및 보증금은 시점과 무관하게 <strong className="font-bold text-[#0E0F10]">100% 전액 환불</strong>됩니다.
          </p>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            4. 환불 소요 기간 및 문의
          </h2>
          <p className="text-[#5A5D62]">
            토스페이·카카오페이·신용/체크카드 결제 취소는 즉시 PG사로 전송되며, 카드사 및 간편결제사 영업일 기준 <strong className="font-bold text-[#0E0F10] tabular-nums">1~3영업일</strong> 이내에 승인 취소 또는 계좌 환급이 완료됩니다. 환불 관련 문의는 {BUSINESS_INFO.supportEmail}
            {BUSINESS_INFO.supportPhone ? ` (${BUSINESS_INFO.supportPhone})` : ""}로 연락해 주세요.
          </p>
        </section>
      </article>

      <div className="flex flex-wrap gap-3 border-t border-[#E6E5E0] pt-6 text-[12.5px] font-semibold">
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
