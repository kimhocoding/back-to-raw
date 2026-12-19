import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BUSINESS_INFO } from "@/lib/business";

export const metadata: Metadata = {
  title: "개인정보처리방침 — Back to Raw",
  description: "Back to Raw의 개인정보 수집, 이용, 제3자 제공 및 보호 정책입니다.",
};

export default function PrivacyPage() {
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
          LEGAL · PRIVACY POLICY
        </p>
        <h1 className="mt-2.5 font-display text-[30px] sm:text-[36px] font-extrabold tracking-[-0.04em] text-[#0E0F10]">
          개인정보처리방침
        </h1>
        <p className="mt-2 font-grotesk text-[12.5px] tabular-nums text-[#8E9298]">
          시행일: 2026년 12월 19일 · 운영사: {BUSINESS_INFO.name} ({BUSINESS_INFO.serviceName})
        </p>
      </header>

      <article className="space-y-7 text-[14px] leading-[1.8] text-[#0E0F10] break-keep">
        <section className="space-y-2">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            1. 수집하는 개인정보 항목 및 수집 목적
          </h2>
          <div className="overflow-hidden rounded-[6px] border border-[#E6E5E0]">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#E6E5E0] bg-[#F5F4F0]">
                  <th className="px-4 py-2.5 font-bold text-[#0E0F10]">구분</th>
                  <th className="px-4 py-2.5 font-bold text-[#0E0F10]">수집 항목</th>
                  <th className="px-4 py-2.5 font-bold text-[#0E0F10]">이용 목적</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E5E0] text-[#5A5D62]">
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">회원가입·로그인</td>
                  <td className="px-4 py-3">이메일, 이름(닉네임), 프로필 이미지</td>
                  <td className="px-4 py-3">회원 식별, 로그인 유지, 출석 신뢰 프로필 관리</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">세션 참여 신청</td>
                  <td className="px-4 py-3">비상연락처, 선택 옵션, 사전 질문 답변, 면책 동의 시각</td>
                  <td className="px-4 py-3">현장 안전사고 대비, 조 편성, 출석 체크</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">유료·보증금 결제</td>
                  <td className="px-4 py-3">주문번호, 결제수단, 결제금액, 결제승인키(paymentKey), 영수증 URL</td>
                  <td className="px-4 py-3">결제 승인 검증, 보증금 자동 환급 및 취소·환불 처리</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0E0F10]">호스트 등록</td>
                  <td className="px-4 py-3">호스트명, 핸들, 인스타그램 ID, 정산 계좌 안내(선택)</td>
                  <td className="px-4 py-3">전용 캘린더 개설, 티켓 대금 정산</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            2. 개인정보의 보유 및 이용 기간
          </h2>
          <p className="text-[#5A5D62]">
            회원 탈퇴 시 지체 없이 파기함을 원칙으로 합니다. 단, 관계 법령에 따라 아래 기간 동안 안전하게 보관합니다.
          </p>
          <ul className="list-disc space-y-1 pl-5 text-[#5A5D62] tabular-nums">
            <li>계약 또는 청약철회, 대금결제 및 재화 등의 공급에 관한 기록: 5년 (전자상거래법)</li>
            <li>소비자의 불만 또는 분쟁처리에 관한 기록: 3년 (전자상거래법)</li>
            <li>웹사이트 방문 및 접속 로그 기록: 3개월 (통신비밀보호법)</li>
          </ul>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            3. 개인정보의 제3자 제공 및 처리 위탁
          </h2>
          <p className="text-[#5A5D62]">
            1. <strong className="font-bold text-[#0E0F10]">세션 호스트 및 공동 운영진 제공:</strong> 게스트가 특정 세션에 참여 신청한 경우에 한하여, 안전한 행사 진행과 출석 확인 목적으로 이름, 비상연락처, 선택 옵션, 사전 질문 답변, 출석률 정보가 해당 세션의 호스트 및 지정된 공동 운영진에게 제공됩니다.
          </p>
          <p className="text-[#5A5D62]">
            2. <strong className="font-bold text-[#0E0F10]">결제 처리 위탁:</strong> 전자결제 대행 및 환불 처리를 위해 (주)토스페이먼츠에 결제에 필요한 최소한의 주문·결제 정보가 전달되며, 회사는 카드번호나 결제 비밀번호를 직접 저장하지 않습니다.
          </p>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            4. 정보주체의 권리 및 개인정보 보호책임자
          </h2>
          <p className="text-[#5A5D62]">
            회원은 언제든지 <Link href="/my" className="font-bold text-[#0E0F10] underline underline-offset-2">내 일정</Link> 화면에서 본인의 개인정보를 열람·수정할 수 있으며, 삭제 및 처리 정지를 요청할 수 있습니다.
          </p>
          <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 text-[13px] text-[#5A5D62] space-y-1">
            <p><strong className="font-bold text-[#0E0F10]">운영사:</strong> {BUSINESS_INFO.name} ({BUSINESS_INFO.serviceName})</p>
            <p><strong className="font-bold text-[#0E0F10]">개인정보 보호책임자:</strong> {BUSINESS_INFO.owner}</p>
            <p>
              <strong className="font-bold text-[#0E0F10]">문의 이메일:</strong> {BUSINESS_INFO.supportEmail}
              {BUSINESS_INFO.supportPhone ? ` · ${BUSINESS_INFO.supportPhone}` : ""}
            </p>
          </div>
        </section>
      </article>

      <div className="flex flex-wrap gap-3 border-t border-[#E6E5E0] pt-6 text-[12.5px] font-semibold">
        <Link href="/terms" className="text-[#0E0F10] underline underline-offset-4 hover:text-[#E8451E]">
          서비스 이용약관
        </Link>
        <Link href="/refund-policy" className="text-[#0E0F10] underline underline-offset-4 hover:text-[#E8451E]">
          취소 및 환불 규정
        </Link>
      </div>
    </div>
  );
}
