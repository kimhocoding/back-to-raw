import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BUSINESS_INFO } from "@/lib/business";

export const metadata: Metadata = {
  title: "취소 및 환불 안내 — Back to Raw",
  description:
    "Back to Raw 유료 패스(소프트웨어 이용권)의 서비스 제공 기간·환불 기준 및 호스트 직접 정산 세션 취소 안내입니다.",
};

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAFBF9]">
      <div className="mx-auto max-w-[820px] space-y-8 px-4 pb-24 pt-8 sm:px-6 md:pb-16">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#53635A] transition-colors hover:text-[#121F18]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            홈으로 돌아가기
          </Link>
        </div>

        <header className="border-b border-[#121F18]/[0.09] pb-6">
          <span className="inline-flex items-center rounded-full bg-[#EEF4F0] px-3 py-1 font-jakarta text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#1B4332]">
            LEGAL · REFUND POLICY
          </span>
          <h1 className="mt-3 font-display text-[28px] font-extrabold tracking-[-0.04em] text-[#121F18] sm:text-[34px]">
            취소 및 환불 안내
          </h1>
          <p className="mt-2 font-grotesk text-[12.5px] tabular-nums text-[#7C8C83]">
            시행일: 2027년 1월 1일 · 운영사: {BUSINESS_INFO.name} (
            {BUSINESS_INFO.serviceName})
          </p>
        </header>

        <article className="space-y-7 text-[14px] leading-[1.8] text-[#121F18] break-keep">
          {/* SECTION 1: SaaS 유료 패스 결제 및 환불 규정 */}
          <section
            data-testid="refund-saas-pass-section"
            className="space-y-3.5"
          >
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              1. Back to Raw 유료 패스(소프트웨어 이용권) 결제 및 환불 규정
            </h2>
            <p className="text-[#53635A]">
              회사가 직접 판매하는 커뮤니티 운영 소프트웨어 유료 패스(Plus · Pro)의 서비스 제공 기간 및 청약철회·환불 기준은 전자상거래 등에서의 소비자보호에 관한 법률을 따릅니다.
            </p>

            {/* Mobile Stacked Cards (< 640px) */}
            <div className="space-y-3 sm:hidden">
              <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 shadow-[0_10px_28px_-22px_rgba(18,31,24,0.14)]">
                <div className="border-b border-[#121F18]/[0.07] pb-2.5">
                  <p className="font-display text-[15px] font-extrabold text-[#121F18]">
                    Plus
                  </p>
                  <p className="mt-0.5 text-[12.5px] font-semibold text-[#1B4332]">
                    단일 세션 패스 · 9,900원 (VAT 포함)
                  </p>
                </div>
                <dl className="mt-3 space-y-2.5 text-[13px] leading-[1.65]">
                  <div>
                    <dt className="text-[11.5px] font-bold text-[#7C8C83]">
                      서비스 제공 기간
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#121F18]">
                      선택 세션 1회 운영 완료 시까지 (미사용 시 결제일로부터 1년)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] font-bold text-[#7C8C83]">
                      취소 및 환불 기준
                    </dt>
                    <dd className="mt-0.5 text-[#53635A]">
                      결제일로부터 7일 이내 미사용(세션 적용·알림톡 발송 전) 시{" "}
                      <strong className="font-bold text-[#1B4332]">
                        100% 전액 환불
                      </strong>
                      . 세션 적용 등 디지털 서비스 개시 이후에는 전자상거래법 제17조 제2항에 따라 환불 제한(단, 회사 귀책·시스템 장애 시 전액 환불)
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 shadow-[0_10px_28px_-22px_rgba(18,31,24,0.14)]">
                <div className="border-b border-[#121F18]/[0.07] pb-2.5">
                  <p className="font-display text-[15px] font-extrabold text-[#121F18]">
                    Pro
                  </p>
                  <p className="mt-0.5 text-[12.5px] font-semibold text-[#53635A]">
                    월간 세션 패스 · 월 29,000원 (VAT 포함)
                  </p>
                </div>
                <dl className="mt-3 space-y-2.5 text-[13px] leading-[1.65]">
                  <div>
                    <dt className="text-[11.5px] font-bold text-[#7C8C83]">
                      서비스 제공 기간
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#121F18]">
                      결제일로부터 30일 (30일 단위 정기구독 · 자동갱신)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] font-bold text-[#7C8C83]">
                      취소 및 환불 기준
                    </dt>
                    <dd className="mt-0.5 text-[#53635A]">
                      결제일로부터 7일 이내 미사용 시{" "}
                      <strong className="font-bold text-[#1B4332]">
                        100% 전액 환불
                      </strong>
                      . 이용 개시 후 중도 해지 시 실제 이용 일수를 일할 계산하여 공제한 잔액 환불. 정기결제 자동갱신은 다음 결제 예정일 전까지 내 공간 또는 고객센터를 통해 언제든 해지 가능(해지 시 잔여 기간까지 정상 이용 후 차기 결제 중단)
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Desktop Table (>= 640px) */}
            <div className="hidden overflow-x-auto rounded-[18px] border border-[#121F18]/[0.08] bg-white shadow-[0_10px_28px_-22px_rgba(18,31,24,0.14)] sm:block">
              <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#121F18]/[0.08] bg-[#EEF4F0]/70">
                    <th className="w-[26%] px-4 py-3 font-bold text-[#121F18]">
                      상품명 · 가격
                    </th>
                    <th className="w-[26%] px-4 py-3 font-bold text-[#121F18]">
                      서비스 제공 기간
                    </th>
                    <th className="w-[48%] px-4 py-3 font-bold text-[#121F18]">
                      취소 및 환불 기준
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#121F18]/[0.07] text-[#53635A]">
                  <tr>
                    <td className="px-4 py-3.5 align-top font-bold text-[#121F18]">
                      Plus
                      <span className="mt-0.5 block text-[12px] font-semibold text-[#1B4332]">
                        단일 세션 패스 · 9,900원 (VAT 포함)
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top font-medium text-[#121F18]">
                      선택 세션 1회 운영 완료 시까지 (미사용 시 결제일로부터 1년)
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      결제일로부터 7일 이내 미사용(세션 적용·알림톡 발송 전) 시{" "}
                      <strong className="font-bold text-[#1B4332]">
                        100% 전액 환불
                      </strong>
                      . 세션 적용 등 디지털 서비스 개시 이후에는 전자상거래법 제17조 제2항에 따라 환불 제한(단, 회사 귀책·시스템 장애 시 전액 환불)
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3.5 align-top font-bold text-[#121F18]">
                      Pro
                      <span className="mt-0.5 block text-[12px] font-semibold text-[#53635A]">
                        월간 세션 패스 · 월 29,000원 (VAT 포함)
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top font-medium text-[#121F18]">
                      결제일로부터 30일 (30일 단위 정기구독 · 자동갱신)
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      결제일로부터 7일 이내 미사용 시{" "}
                      <strong className="font-bold text-[#1B4332]">
                        100% 전액 환불
                      </strong>
                      . 이용 개시 후 중도 해지 시 실제 이용 일수를 일할 계산하여 공제한 잔액 환불. 정기결제 자동갱신은 다음 결제 예정일 전까지 내 공간 또는 고객센터를 통해 언제든 해지 가능(해지 시 잔여 기간까지 정상 이용 후 차기 결제 중단)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-[16px] border border-[#1B4332]/15 bg-[#F5F9F6] px-4 py-3.5 text-[13px] leading-[1.7] text-[#53635A]">
              <strong className="font-bold text-[#121F18]">
                환불 절차 및 소요 기간:{" "}
              </strong>
              환불 요청은 고객센터 이메일({BUSINESS_INFO.supportEmail}
              {BUSINESS_INFO.supportPhone
                ? ` 또는 ${BUSINESS_INFO.supportPhone}`
                : ""}
              )로 주문번호와 함께 접수해 주시면, 확인 후{" "}
              <strong className="font-bold tabular-nums text-[#121F18]">
                영업일 기준 3~5일 이내
              </strong>{" "}
              원결제수단(신용·체크카드 등) 승인 취소로 처리됩니다.
            </div>
          </section>

          {/* SECTION 2: 호스트 직접 정산 세션 안내 */}
          <section className="space-y-3 border-t border-[#121F18]/[0.08] pt-6">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              2. 호스트 직접 정산 세션 취소 및 환불 기준 (참고)
            </h2>
            <p className="text-[#53635A]">
              개별 웰니스 세션의 유료 참가비 및 보증금은 회사가 PG로 중개 결제하지 않으며,{" "}
              <strong className="font-bold text-[#121F18]">
                호스트가 안내한 계좌이체를 통한 직접 정산(결제 수수료 0%)
              </strong>
              으로 운영됩니다. 환불 또한 호스트가 직접 계좌이체로 처리합니다.
            </p>
            {/* Mobile Stacked Cards (< 640px) */}
            <div className="divide-y divide-[#121F18]/[0.07] rounded-[18px] border border-[#121F18]/[0.08] bg-white shadow-[0_10px_28px_-22px_rgba(18,31,24,0.14)] sm:hidden">
              <div className="p-4 text-[13px] leading-[1.65]">
                <p className="font-bold text-[#121F18]">
                  취소 마감 전 (기본 시작 24시간 전)
                </p>
                <p className="mt-1 font-semibold text-[#1B4332]">
                  참가비 · 보증금 100% 전액 환불
                </p>
              </div>
              <div className="p-4 text-[13px] leading-[1.65]">
                <p className="font-bold text-[#121F18]">
                  취소 마감 경과 후 / 당일 불참(노쇼)
                </p>
                <p className="mt-1 text-[#53635A]">
                  장소·인원 확정으로 환불 불가 (호스트 사전 협의 시 예외 가능)
                </p>
              </div>
              <div className="p-4 text-[13px] leading-[1.65]">
                <p className="font-bold text-[#121F18]">
                  입금 확인 전 · 승인 대기 · 대기자 취소
                </p>
                <p className="mt-1 text-[#53635A]">
                  시점과 무관하게 자유 취소 (이미 입금한 경우 호스트 확인 후 전액 반환)
                </p>
              </div>
            </div>

            {/* Desktop Table (>= 640px) */}
            <div className="hidden overflow-x-auto rounded-[18px] border border-[#121F18]/[0.08] bg-white shadow-[0_10px_28px_-22px_rgba(18,31,24,0.14)] sm:block">
              <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#121F18]/[0.08] bg-[#EEF4F0]/65">
                    <th className="px-4 py-3 font-bold text-[#121F18]">
                      취소 시점
                    </th>
                    <th className="px-4 py-3 font-bold text-[#121F18]">
                      권장 환불 기준
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#121F18]/[0.07] text-[#53635A]">
                  <tr>
                    <td className="px-4 py-3.5 font-semibold text-[#121F18]">
                      취소 마감 전 (기본 시작 24시간 전)
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#1B4332]">
                      참가비 · 보증금 100% 전액 환불
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3.5 font-semibold text-[#121F18]">
                      취소 마감 경과 후 / 당일 불참(노쇼)
                    </td>
                    <td className="px-4 py-3.5">
                      장소·인원 확정으로 환불 불가 (호스트 사전 협의 시 예외 가능)
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3.5 font-semibold text-[#121F18]">
                      입금 확인 전 · 승인 대기 · 대기자 취소
                    </td>
                    <td className="px-4 py-3.5">
                      시점과 무관하게 자유 취소 (이미 입금한 경우 호스트 확인 후 전액 반환)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[12.5px] text-[#7C8C83]">
              ※ 개별 세션 초대장에 호스트가 명시한 취소·환불 안내가 있는 경우 해당 기준이 우선 적용됩니다.
            </p>
          </section>

          {/* SECTION 3 */}
          <section className="space-y-2.5 border-t border-[#121F18]/[0.08] pt-6">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              3. 노쇼 방지 보증금 환급
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-[#53635A]">
              <li>
                <strong className="font-bold text-[#121F18]">
                  현장 출석 시 100% 환급:
                </strong>{" "}
                현장 출석 체크 완료 후 호스트가 안내한 일정에 따라 보증금 전액을 계좌이체로 환급합니다.
              </li>
              <li>
                <strong className="font-bold text-[#121F18]">
                  취소 마감 전 취소:
                </strong>{" "}
                마감 전 취소 시 보증금 전액을 환급합니다.
              </li>
              <li>
                <strong className="font-bold text-[#121F18]">
                  무단 불참(노쇼):
                </strong>{" "}
                노쇼 시 보증금은 환급되지 않으며 호스트의 커뮤니티 운영 정책에 따릅니다.
              </li>
            </ul>
          </section>

          {/* SECTION 4 */}
          <section className="space-y-2.5 border-t border-[#121F18]/[0.08] pt-6">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              4. 호스트 사유 · 악천후 취소 및 문의
            </h2>
            <p className="text-[#53635A]">
              호스트의 사정, 최소 인원 미달, 호우·폭설·기상 특보 등 불가피한 악천후로 세션이 취소되면 시점과 무관하게 참가비 및 보증금{" "}
              <strong className="font-bold text-[#121F18]">100% 전액 환불</strong>
              됩니다. 호스트 직접 정산 세션의 환불 요청은 해당 세션 호스트에게 직접 연락하여 환불받을 계좌를 전달해 주시면 확인 후 영업일 기준{" "}
              <strong className="font-bold tabular-nums text-[#121F18]">
                1~3일
              </strong>{" "}
              이내 처리됩니다. 호스트 연락이 닿지 않거나 유료 패스·플랫폼 지원이 필요한 경우{" "}
              {BUSINESS_INFO.supportEmail}
              {BUSINESS_INFO.supportPhone ? ` (${BUSINESS_INFO.supportPhone})` : ""}
              로 문의해 주세요.
            </p>
          </section>
        </article>

        <div className="flex flex-wrap gap-3 border-t border-[#121F18]/[0.08] pt-6 text-[12.5px] font-semibold">
          <Link
            href="/pricing"
            className="rounded-full border border-[#121F18]/[0.09] bg-white px-4 py-2 text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
          >
            요금제 안내
          </Link>
          <Link
            href="/terms"
            className="rounded-full border border-[#121F18]/[0.09] bg-white px-4 py-2 text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
          >
            서비스 이용약관
          </Link>
          <Link
            href="/privacy"
            className="rounded-full border border-[#121F18]/[0.09] bg-white px-4 py-2 text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
          >
            개인정보처리방침
          </Link>
        </div>
      </div>
    </div>
  );
}
