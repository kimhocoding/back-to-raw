import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BUSINESS_INFO } from "@/lib/business";

export const metadata: Metadata = {
  title: "서비스 이용약관 — Back to Raw",
  description:
    "Back to Raw 전국 웰니스 커뮤니티 OS 서비스 이용약관입니다.",
};

export default function TermsPage() {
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
            LEGAL · TERMS OF SERVICE
          </span>
          <h1 className="mt-3 font-display text-[28px] font-extrabold tracking-[-0.04em] text-[#121F18] sm:text-[34px]">
            서비스 이용약관
          </h1>
          <p className="mt-2 font-grotesk text-[12.5px] tabular-nums text-[#7C8C83]">
            시행일: 2026년 12월 26일 · 운영사: {BUSINESS_INFO.name} (
            {BUSINESS_INFO.serviceName})
          </p>
        </header>

        <article className="space-y-7 text-[14px] leading-[1.8] text-[#121F18] break-keep">
          <section className="space-y-2.5">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              제1조 (목적 및 플랫폼의 지위)
            </h2>
            <p className="text-[#53635A]">
              1. 본 약관은 {BUSINESS_INFO.name}(서비스명: {BUSINESS_INFO.serviceName}, 이하 &ldquo;회사&rdquo;)가 운영하는 Back to Raw 웹 플랫폼(이하 &ldquo;서비스&rdquo;)을 통해 호스트와 게스트 간 오프라인 웰니스 세션(움직임 · 회복/마음 · 라이프/리추얼 전반)을 개설, 신청, 안내 및 출석 관리함에 있어 회사와 회원 간의 권리, 의무 및 책임사항을 규정합니다.
            </p>
            <p className="text-[#53635A]">
              2. 회사는 호스트가 자체 커뮤니티와 세션을 운영할 수 있도록 지원하는{" "}
              <strong className="font-bold text-[#121F18]">
                커뮤니티 운영 소프트웨어(OS) 제공자
              </strong>
              이며, 개별 세션의 주최자 또는 참가비 거래의 당사자가 아닙니다. 개별 세션의 기획, 진행, 참가비 수령, 현장 안전 관리 및 환불 이행에 관한 책임은 해당 세션을 개설한 호스트에게 있습니다.
            </p>
          </section>

          <section className="space-y-2.5 border-t border-[#121F18]/[0.08] pt-6">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              제2조 (핵심 운영 기능 무료 · 결제 수수료 0% 원칙)
            </h2>
            <p className="text-[#53635A]">
              1. 호스트의 세션 개설, 초대장 발행, 참가자 관리, 출석부, 공유 포토 앨범 및{" "}
              <code className="rounded-[6px] bg-[#EEF4F0] px-1.5 py-0.5 font-mono text-[12px] text-[#1B4332]">
                /@handle
              </code>{" "}
              캘린더 등{" "}
              <strong className="font-bold text-[#121F18]">
                핵심 운영 기능은 무료 · 결제 수수료 0원
              </strong>
              으로 제공됩니다.
            </p>
            <p className="text-[#53635A]">
              2. 유료 참가비 또는 노쇼 방지 보증금은 회사가 대금을 보관하거나 중개하지 않으며,{" "}
              <strong className="font-bold text-[#121F18]">
                호스트가 안내한 계좌이체를 통한 직접 정산(결제 수수료 0%)
              </strong>
              으로 이루어집니다.
            </p>
            <p className="text-[#53635A]">
              3. 선택형 유료 패스(
              <Link
                href="/pricing"
                className="font-bold text-[#1B4332] underline underline-offset-2 hover:text-[#121F18]"
              >
                Plus · Pro · Premium
              </Link>
              )는 회사가 호스트에게 직접 판매하는 커뮤니티 운영 소프트웨어 이용권이며, 각 상품의 가격, 서비스 제공 기간, 청약철회 및 환불 기준은{" "}
              <Link
                href="/pricing"
                className="font-bold text-[#1B4332] underline underline-offset-2 hover:text-[#121F18]"
              >
                요금제 안내(/pricing)
              </Link>{" "}
              및{" "}
              <Link
                href="/refund-policy"
                className="font-bold text-[#1B4332] underline underline-offset-2 hover:text-[#121F18]"
              >
                취소·환불 안내(/refund-policy)
              </Link>
              에 따릅니다. 호스트가 자발적으로 선택한 경우에만 적용되며, 베타 기간 동안은 Plus(단일 세션 패스) 혜택을 무료로 이용할 수 있습니다.
            </p>
          </section>

          <section className="space-y-2.5 border-t border-[#121F18]/[0.08] pt-6">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              제3조 (호스트 및 게스트의 의무)
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-[#53635A]">
              <li>
                호스트는 세션의 일시, 장소, 참가비·보증금, 취소 및 환불 기준 등 주요 정보를 정확히 기재해야 하며, 부득이한 일정 변경 또는 취소 시 즉시 공지하고 전액 환불 조치를 이행해야 합니다.
              </li>
              <li>
                게스트는 본인의 건강 상태에 맞는 웰니스 세션을 선택해야 하며, 현장 안전 수칙과 호스트의 안내를 준수해야 합니다.
              </li>
              <li>
                무단 불참(노쇼)은 출석 이력에 기록되며, 보증금 환급 제한 또는 향후 세션 승인 거절의 사유가 될 수 있습니다.
              </li>
              <li>
                회사는 웰니스 본질과 무관한 유흥·불법·허위 모임에 대해 사전 통보 없이 노출 제한 또는 이용 정지 조치를 취할 수 있습니다.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5 border-t border-[#121F18]/[0.08] pt-6">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              제4조 (오프라인 웰니스 활동 안전 면책)
            </h2>
            <p className="text-[#53635A]">
              러닝, 트레일, 하이킹, 피트니스, 요가, 아웃도어 등 신체 활동에는 부상 및 기상 변화 위험이 수반될 수 있습니다. 호스트가 안전 면책 동의서를 활성화한 세션의 경우, 게스트는 신청 시 전자적 방식으로 동의함으로써 자발적 참여 및 자기 안전 관리 책임을 확인합니다. 회사는 회사의 고의 또는 중대한 과실이 없는 한 현장 활동 중 발생한 개인 상해·소지품 분실에 책임을 지지 않습니다.
            </p>
          </section>

          <section className="space-y-2.5 border-t border-[#121F18]/[0.08] pt-6">
            <h2 className="font-display text-[17px] font-extrabold text-[#121F18]">
              제5조 (취소·환불 및 문의)
            </h2>
            <p className="text-[#53635A]">
              세션 취소, 환불 및 보증금 환급 기준은{" "}
              <Link
                href="/refund-policy"
                className="font-bold text-[#1B4332] underline underline-offset-2 transition-colors hover:text-[#121F18]"
              >
                취소 및 환불 안내
              </Link>
              와 개별 세션 페이지의 호스트 고지를 따릅니다. 문의는{" "}
              {BUSINESS_INFO.supportEmail}
              {BUSINESS_INFO.supportPhone ? ` · ${BUSINESS_INFO.supportPhone}` : ""}
              로 접수해 주세요.
            </p>
          </section>
        </article>

        <div className="flex flex-wrap gap-3 border-t border-[#121F18]/[0.08] pt-6 text-[12.5px] font-semibold">
          <Link
            href="/privacy"
            className="rounded-full border border-[#121F18]/[0.09] bg-white px-4 py-2 text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
          >
            개인정보처리방침
          </Link>
          <Link
            href="/refund-policy"
            className="rounded-full border border-[#121F18]/[0.09] bg-white px-4 py-2 text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
          >
            취소 및 환불 안내
          </Link>
          <Link
            href="/pricing"
            className="rounded-full border border-[#121F18]/[0.09] bg-white px-4 py-2 text-[#121F18] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332]"
          >
            요금제 안내
          </Link>
        </div>
      </div>
    </div>
  );
}
