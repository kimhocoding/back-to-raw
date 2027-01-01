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
            LEGAL · PRIVACY POLICY
          </span>
          <h1 className="mt-3 font-display text-[28px] font-extrabold tracking-[-0.04em] text-[#121F18] sm:text-[34px]">
            개인정보처리방침
          </h1>
          <p className="mt-2 font-grotesk text-[12.5px] tabular-nums text-[#7C8C83]">
            시행일: 2027년 1월 1일 · 운영사: {BUSINESS_INFO.name} (
            {BUSINESS_INFO.serviceName})
          </p>
        </header>

        <article className="space-y-7 text-[14px] leading-[1.8] text-[#121F18] break-keep">
          <section className="space-y-3">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              1. 수집하는 개인정보 항목 및 수집 목적
            </h2>
            <div className="overflow-x-auto rounded-[18px] border border-[#121F18]/[0.08] bg-white shadow-[0_10px_28px_-22px_rgba(18,31,24,0.14)]">
              <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#121F18]/[0.08] bg-[#EEF4F0]/65">
                    <th className="px-4 py-3 font-bold text-[#121F18]">구분</th>
                    <th className="px-4 py-3 font-bold text-[#121F18]">수집 항목</th>
                    <th className="px-4 py-3 font-bold text-[#121F18]">이용 목적</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#121F18]/[0.07] text-[#53635A]">
                  <tr>
                    <td className="px-4 py-3.5 font-semibold text-[#121F18]">
                      회원가입·로그인
                    </td>
                    <td className="px-4 py-3.5">
                      [필수] 이름(닉네임), 휴대전화번호(카카오계정 전화번호), 성별, 출생 연도, 연령대 / [선택] 이메일, 프로필 이미지
                    </td>
                    <td className="px-4 py-3.5">
                      회원 식별 및 로그인 유지, 세션 예약 확정·시작 전 리마인더·현장 긴급 공지 카카오 알림톡 발송, 오프라인 현장 출석 본인 확인, 성인·연령·성별 맞춤 세션 참여 자격 확인 및 안전한 조 편성
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3.5 font-semibold text-[#121F18]">
                      세션 참여 신청
                    </td>
                    <td className="px-4 py-3.5">
                      비상연락처, 선택 옵션, 사전 질문 답변, 면책 동의 시각
                    </td>
                    <td className="px-4 py-3.5">
                      현장 안전사고 대비, 조 편성, 출석 체크
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3.5 font-semibold text-[#121F18]">
                      유료 패스(Plus·Pro) 결제
                    </td>
                    <td className="px-4 py-3.5">
                      주문번호, 결제수단, 결제금액, 결제승인키(paymentKey), 영수증 URL
                    </td>
                    <td className="px-4 py-3.5">
                      유료 패스 결제 승인 검증, 영수증 발급 및 취소·환불 처리
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3.5 font-semibold text-[#121F18]">
                      호스트 등록
                    </td>
                    <td className="px-4 py-3.5">
                      호스트명, 핸들, 인스타그램 ID, 정산 계좌 안내(선택)
                    </td>
                    <td className="px-4 py-3.5">
                      전용 캘린더 개설 및 호스트 직접 정산 계좌 안내 표시
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-2.5 border-t border-[#121F18]/[0.08] pt-6">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              2. 개인정보의 보유 및 이용 기간
            </h2>
            <p className="text-[#53635A]">
              회원 탈퇴 시 지체 없이 파기함을 원칙으로 합니다. 단, 관계 법령에 따라 아래 기간 동안 안전하게 보관합니다.
            </p>
            <ul className="list-disc space-y-1 pl-5 tabular-nums text-[#53635A]">
              <li>계약 또는 청약철회, 대금결제 및 재화 등의 공급에 관한 기록: 5년 (전자상거래법)</li>
              <li>소비자의 불만 또는 분쟁처리에 관한 기록: 3년 (전자상거래법)</li>
              <li>웹사이트 방문 및 접속 로그 기록: 3개월 (통신비밀보호법)</li>
            </ul>
          </section>

          <section className="space-y-3 border-t border-[#121F18]/[0.08] pt-6">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              3. 개인정보의 제3자 제공 및 처리 위탁
            </h2>
            <p className="text-[#53635A]">
              1.{" "}
              <strong className="font-bold text-[#121F18]">
                세션 호스트 및 공동 운영진 제공:
              </strong>{" "}
              게스트가 특정 세션에 참여 신청한 경우에 한하여, 안전한 행사 진행과 출석 확인 목적으로 이름, 비상연락처, 선택 옵션, 사전 질문 답변, 출석률 정보가 해당 세션의 호스트 및 지정된 공동 운영진에게 제공됩니다.
            </p>
            <p className="text-[#53635A]">
              2.{" "}
              <strong className="font-bold text-[#121F18]">
                결제 처리 위탁:
              </strong>{" "}
              전자결제 대행 및 환불 처리를 위해 (주)토스페이먼츠에 결제에 필요한 최소한의 주문·결제 정보가 전달되며, 회사는 카드번호나 결제 비밀번호를 직접 저장하지 않습니다.
            </p>
            <p className="text-[#53635A]">
              3.{" "}
              <strong className="font-bold text-[#121F18]">
                알림톡 및 안내 메시지 발송 위탁:
              </strong>{" "}
              세션 예약 확정, 시작 전 리마인더, 현장 긴급 공지 등 알림톡 및 안내 메시지 발송을 위해 (주)솔라피(Solapi)에 수신자 이름과 휴대전화번호 등 발송에 필요한 최소한의 정보가 위탁 처리됩니다.
            </p>
          </section>

          <section className="space-y-3 border-t border-[#121F18]/[0.08] pt-6">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              4. 정보주체의 권리 및 개인정보 보호책임자
            </h2>
            <p className="text-[#53635A]">
              회원은 언제든지{" "}
              <Link
                href="/my"
                className="font-bold text-[#1B4332] underline underline-offset-2 transition-colors hover:text-[#121F18]"
              >
                내 공간
              </Link>{" "}
              화면에서 본인의 개인정보를 열람·수정할 수 있으며, 삭제 및 처리 정지를 요청할 수 있습니다.
            </p>
            <div className="space-y-1.5 rounded-[18px] border border-[#121F18]/[0.08] bg-white p-5 text-[13px] text-[#53635A] shadow-[0_10px_28px_-22px_rgba(18,31,24,0.14)]">
              <p>
                <strong className="font-bold text-[#121F18]">운영사:</strong>{" "}
                {BUSINESS_INFO.name} ({BUSINESS_INFO.serviceName})
              </p>
              <p>
                <strong className="font-bold text-[#121F18]">
                  개인정보 보호책임자:
                </strong>{" "}
                {BUSINESS_INFO.owner}
              </p>
              <p>
                <strong className="font-bold text-[#121F18]">문의 이메일:</strong>{" "}
                {BUSINESS_INFO.supportEmail}
                {BUSINESS_INFO.supportPhone ? ` · ${BUSINESS_INFO.supportPhone}` : ""}
              </p>
            </div>
          </section>
        </article>

        <div className="flex flex-wrap gap-3 border-t border-[#121F18]/[0.08] pt-6 text-[12.5px] font-semibold">
          <Link
            href="/terms"
            className="rounded-full border border-[#121F18]/[0.09] bg-white px-4 py-2 text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
          >
            서비스 이용약관
          </Link>
          <Link
            href="/refund-policy"
            className="rounded-full border border-[#121F18]/[0.09] bg-white px-4 py-2 text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
          >
            취소 및 환불 규정
          </Link>
        </div>
      </div>
    </div>
  );
}
