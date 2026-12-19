import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BUSINESS_INFO } from "@/lib/business";

export const metadata: Metadata = {
  title: "서비스 이용약관 — Back to Raw",
  description:
    "Back to Raw 스포츠·아웃도어 커뮤니티 운영 플랫폼의 서비스 이용약관입니다.",
};

export default function TermsPage() {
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
          LEGAL · TERMS OF SERVICE
        </p>
        <h1 className="mt-2.5 font-display text-[30px] sm:text-[36px] font-extrabold tracking-[-0.04em] text-[#0E0F10]">
          서비스 이용약관
        </h1>
        <p className="mt-2 font-grotesk text-[12.5px] tabular-nums text-[#8E9298]">
          시행일: 2026년 12월 19일 · 운영사: {BUSINESS_INFO.name} ({BUSINESS_INFO.serviceName})
        </p>
      </header>

      <article className="space-y-7 text-[14px] leading-[1.8] text-[#0E0F10] break-keep">
        <section className="space-y-2">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            제1조 (목적 및 통신판매중개자의 지위)
          </h2>
          <p className="text-[#5A5D62]">
            1. 본 약관은 {BUSINESS_INFO.name}(서비스명: {BUSINESS_INFO.serviceName}, 이하 &ldquo;회사&rdquo;)가 운영하는 Back to Raw 웹 플랫폼(이하 &ldquo;서비스&rdquo;)을 통해 호스트와 게스트 간 오프라인 스포츠·아웃도어 세션(이벤트·클래스·크루)을 개설, 신청, 결제 및 출석 관리함에 있어 회사와 회원 간의 권리, 의무 및 책임사항을 규정합니다.
          </p>
          <p className="text-[#5A5D62]">
            2. 회사는 통신판매중개자이며 통신판매의 당사자가 아닙니다. 개별 세션의 기획, 진행, 현장 안전 관리 및 환불 정책 이행에 관한 책임은 해당 세션을 개설한 호스트에게 있습니다.
          </p>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            제2조 (호스트 무료 운영 원칙 및 플랫폼 수수료)
          </h2>
          <p className="text-[#5A5D62]">
            1. 호스트의 캘린더 개설, 세션 등록, 참가자 관리, 출석부 운영 등 기본 운영 도구 이용료는 월 0원(무료)입니다.
          </p>
          <p className="text-[#5A5D62]">
            2. 유료 티켓 결제 시 플랫폼 이용 및 결제 처리 수수료가 적용됩니다. 호스트의 전용 공유 링크(<code className="rounded-[4px] bg-[#F5F4F0] px-1.5 py-0.5 font-mono text-[12px] text-[#0E0F10]">?ref=host</code>)를 통해 유입된 결제는 <strong className="font-bold text-[#0E0F10] tabular-nums">7%</strong>, 플랫폼 탐색을 통해 유입된 결제는 <strong className="font-bold text-[#0E0F10] tabular-nums">10%</strong>가 적용됩니다.
          </p>
          <p className="text-[#5A5D62]">
            3. 플랫폼 수수료는 게스트 부담을 원칙으로 하며, 호스트는 유료 티켓 가격의 100%를 정산받습니다. 최종 결제 화면에 게스트가 부담하는 총 결제 금액이 투명하게 표시되며, 노쇼 방지 보증금 세션의 플랫폼 수수료는 <strong className="font-bold text-[#0E0F10] tabular-nums">0%</strong>입니다.
          </p>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            제3조 (호스트 및 게스트의 의무)
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-[#5A5D62]">
            <li>호스트는 세션의 일시, 집결지, 난이도, 참가비, 취소 마감 기한 등 주요 정보를 정확히 기재해야 하며, 부득이한 일정 변경 또는 취소 시 즉시 공지하고 전액 환불 조치를 이행해야 합니다.</li>
            <li>게스트는 본인의 건강 상태와 운동 능력에 맞는 세션을 선택해야 하며, 신청 시 비상연락처를 정확히 입력하고 현장 안전 수칙과 호스트의 안내를 준수해야 합니다.</li>
            <li>무단 결석(노쇼) 및 반복적인 당일 취소는 계정의 출석 신뢰 지표에 기록되며, 보증금 환급 제한 또는 향후 참여 승인 거절의 사유가 될 수 있습니다.</li>
          </ul>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            제4조 (오프라인 스포츠 활동 안전 면책 고지)
          </h2>
          <p className="text-[#5A5D62]">
            러닝, 트레일 러닝, 하이킹, 피트니스 등 야외 및 실내 스포츠 활동에는 본질적인 부상 및 기상 변화 위험이 수반됩니다. 게스트는 세션 신청 시 전자적 방식으로 안전 면책 동의서(Waiver)에 동의함으로써 자발적 참여 의사와 자기 안전 관리 책임을 확인하며, 회사는 회사에 고의 또는 중대한 과실이 없는 한 현장 활동 중 발생한 개인 상해·장비 분실에 대하여 책임을 지지 않습니다.
          </p>
        </section>

        <section className="space-y-2 border-t border-[#E6E5E0] pt-6">
          <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
            제5조 (취소·환불 및 분쟁 해결)
          </h2>
          <p className="text-[#5A5D62]">
            결제 취소, 환불 및 보증금 환급 기준은 별도로 게시된{" "}
            <Link href="/refund-policy" className="font-bold text-[#0E0F10] underline underline-offset-2 hover:text-[#E8451E]">
              취소 및 환불 규정
            </Link>
            과 전자상거래 등에서의 소비자보호에 관한 법률을 따릅니다. 서비스 이용 관련 문의는 고객센터({BUSINESS_INFO.supportEmail}
            {BUSINESS_INFO.supportPhone ? ` · ${BUSINESS_INFO.supportPhone}` : ""})를 통해 접수할 수 있습니다.
          </p>
        </section>
      </article>

      <div className="flex flex-wrap gap-3 border-t border-[#E6E5E0] pt-6 text-[12.5px] font-semibold">
        <Link href="/privacy" className="text-[#0E0F10] underline underline-offset-4 hover:text-[#E8451E]">
          개인정보처리방침
        </Link>
        <Link href="/refund-policy" className="text-[#0E0F10] underline underline-offset-4 hover:text-[#E8451E]">
          취소 및 환불 규정
        </Link>
      </div>
    </div>
  );
}
