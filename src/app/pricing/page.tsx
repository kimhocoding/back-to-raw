"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { getTossClientKey, isTossTestMode } from "@/lib/payments";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";

type PlanTier = "plus" | "pro" | "premium";
type PlusModalTab = "card" | "beta";

interface PlanCardConfig {
  id: "free" | PlanTier;
  kicker: string;
  name: string;
  subtitle: string;
  desc: string;
  price: string;
  unit: string;
  priceNote: string;
  servicePeriod?: string;
  badge?: string;
  features: string[];
  highlighted?: boolean;
  dark?: boolean;
  comingSoon?: boolean;
}

const PLAN_CARDS: PlanCardConfig[] = [
  {
    id: "free",
    kicker: "STARTER",
    name: "Free",
    subtitle: "기본 무료",
    desc: "소규모 러닝·웰니스 모임을 부담 없이 시작하는 호스트",
    price: "0원",
    unit: "/ 기본",
    priceNote: "결제 수수료 0% (계좌이체 직접 정산)",
    features: [
      "세션 개설 · 초대장 · 9:16 포스터 무제한",
      "정원 20명 이하 세션 운영 (베타 기간 Plus 무료 개방)",
      "카카오 알림톡 월 50건 무료",
      "바코드 체크인 패스 & 공유 포토 앨범",
      "/@handle 공식 캘린더 홈 제공",
    ],
  },
  {
    id: "plus",
    kicker: "SINGLE SESSION",
    name: "Plus",
    subtitle: "단일 세션 패스",
    desc: "가끔 여는 대형 세션 · 유료 원데이 클래스에 딱 1회 적용",
    price: "9,900원",
    unit: "/ 1세션",
    priceNote: "구독 부담 없이 필요할 때만 1회 결제 (VAT 포함)",
    servicePeriod: "제공 기간: 선택 세션 1회 완료 시까지 (최대 1년)",
    badge: "베타 무료 개방",
    highlighted: true,
    features: [
      "해당 세션 정원 무제한 해제",
      "알림톡 · 예약 현장 공지 300건 포함",
      "/explore 추천 노출 부스트 (7일)",
      "체크인 전용 스태프 링크 발급",
      "세션 결과 리포트 (출석·성별·연령·후기)",
    ],
  },
  {
    id: "pro",
    kicker: "MONTHLY PASS",
    name: "Pro",
    subtitle: "월간 세션 패스",
    desc: "매주 정기 세션 여는 러닝 크루 · 요가/필라테스 강사",
    price: "29,000원",
    unit: "/ 월",
    priceNote: "월 3회만 열어도 Plus 대비 무조건 이득 (VAT 포함)",
    servicePeriod: "제공 기간: 결제일로부터 30일",
    badge: "오픈 예정",
    comingSoon: true,
    features: [
      "Plus 단일 세션 혜택 매월 무제한",
      "카카오 알림톡 · 공지 월 500건 포함",
      "정회원 관리 & 단골 CRM",
      "/explore 상시 우선 추천 노출",
      "정기 세션 출석 집계 · CSV 데이터 내보내기",
    ],
  },
  {
    id: "premium",
    kicker: "ANNUAL PASS",
    name: "Premium",
    subtitle: "연간 세션 패스",
    desc: "1년 내내 운영하는 대형 크루 · 웰니스 스튜디오·공간",
    price: "22,000원",
    unit: "/ 월",
    priceNote: "연 264,000원 일시 결제 (월 7,000원 절약 · VAT 포함)",
    servicePeriod: "제공 기간: 결제일로부터 365일",
    badge: "오픈 예정 · 24% 절약",
    dark: true,
    comingSoon: true,
    features: [
      "Pro 월간 패스 전체 혜택 12개월",
      "카카오 알림톡 · 공지 월 1,000건 포함",
      "초대장 · 9:16 포스터 워터마크 제거",
      "브랜드 협업 · 스폰서십 크루 우선 매칭",
      "전담 운영 지원 & 신규 기능 우선 적용",
    ],
  },
];

const PLAN_LABELS: Record<PlanTier, string> = {
  plus: "Plus (단일 세션 패스 · 9,900원)",
  pro: "Pro (월간 세션 패스 · 월 29,000원)",
  premium: "Premium (연간 세션 패스 · 연 264,000원)",
};

export default function PricingPage() {
  const { isAuthenticated, currentUser, myHostProfile, showToast } = useApp();

  const [selectedTier, setSelectedTier] = useState<PlanTier | null>(null);
  const [modalTab, setModalTab] = useState<PlusModalTab>("card");
  const [hostName, setHostName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [memo, setMemo] = useState("");
  const [paying, setPaying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tossTestMode = isTossTestMode();

  const openModalForTier = (tier: PlanTier) => {
    setSelectedTier(tier);
    setModalTab("card");
    setSubmittedMessage(null);
    setErrorMsg(null);
    setAgreedTerms(false);
    if (isAuthenticated) {
      const defaultHost =
        myHostProfile?.name?.trim() ||
        (currentUser.displayName !== "게스트" ? currentUser.displayName : "") ||
        "";
      const defaultContact = currentUser.emergencyContact?.trim() || "";
      const defaultEmail = currentUser.email?.trim() || "";
      setHostName((prev) => prev || defaultHost);
      setContactInfo((prev) => prev || defaultContact);
      setBuyerEmail((prev) => prev || defaultEmail);
    }
  };

  useEffect(() => {
    if (!selectedTier) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedTier(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedTier]);

  const handleTossCardPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTier) return;
    setErrorMsg(null);

    if (!hostName.trim()) {
      setErrorMsg("구매자(호스트) 이름을 입력해 주세요.");
      return;
    }
    if (!contactInfo.trim()) {
      setErrorMsg("연락처를 입력해 주세요.");
      return;
    }
    if (!buyerEmail.trim() || !buyerEmail.includes("@")) {
      setErrorMsg("영수증을 받을 유효한 이메일 주소를 입력해 주세요.");
      return;
    }
    if (!agreedTerms) {
      setErrorMsg("상품 정보·이용약관 및 취소·환불 규정에 동의해 주세요.");
      return;
    }

    setPaying(true);
    try {
      const { loadTossPayments, ANONYMOUS } = await import(
        "@tosspayments/tosspayments-sdk"
      );
      const clientKey = getTossClientKey();
      const tossPayments = await loadTossPayments(clientKey);
      const sanitizedUid =
        isAuthenticated && currentUser.id
          ? `btr_${currentUser.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40)}`
          : "";
      const customerKey = sanitizedUid.length >= 22 ? sanitizedUid : ANONYMOUS;
      const payment = tossPayments.payment({ customerKey });
      const orderId = `BTR-PLAN-PLUS-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)
        .toUpperCase()}`;
      const phoneDigits = contactInfo.replace(/\D/g, "");

      await payment.requestPayment({
        method: "CARD",
        amount: { currency: "KRW", value: 9900 },
        orderId,
        orderName: "Back to Raw Plus 단일 세션 패스",
        successUrl: `${window.location.origin}/payments/plan-success?plan=plus&buyer=${encodeURIComponent(
          hostName.trim()
        )}`,
        failUrl: `${window.location.origin}/payments/fail?from=pricing`,
        customerName: hostName.trim(),
        customerEmail: buyerEmail.trim(),
        customerMobilePhone:
          phoneDigits.length >= 8 && phoneDigits.length <= 15
            ? phoneDigits
            : undefined,
        card: {
          useEscrow: false,
          flowMode: "DEFAULT",
          useCardPoint: false,
          useAppCardOnly: false,
        },
      });
    } catch (err) {
      const errObj = err as { code?: string; message?: string } | null;
      const errCode = (errObj?.code ?? "").toUpperCase();
      if (errCode.includes("USER_CANCEL") || errCode.includes("PAY_PROCESS_CANCELED")) {
        setErrorMsg("결제창이 닫혔습니다. 원하실 때 다시 시도해 주세요.");
      } else {
        setErrorMsg(
          errObj?.message ||
            "결제창을 불러오는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."
        );
      }
    } finally {
      setPaying(false);
    }
  };

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTier) return;
    setErrorMsg(null);

    if (!hostName.trim() || !contactInfo.trim()) {
      setErrorMsg("호스트/크루명과 연락처를 모두 입력해 주세요.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/plan-inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planTier: selectedTier,
          hostName: hostName.trim(),
          contactInfo: contactInfo.trim(),
          memo: memo.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.message || "사전 신청 접수에 실패했습니다.");
        return;
      }
      const okMsg =
        json.message ||
        "사전 신청이 접수되었습니다. 베타 기간 동안 Plus(단일 세션 패스) 혜택을 무료로 바로 이용하실 수 있습니다.";
      setSubmittedMessage(okMsg);
      setMemo("");
      showToast("사전 신청이 접수되었습니다.", "volt");
    } catch {
      setErrorMsg("네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pine-mist-backdrop min-h-screen bg-[#FAFBF9]">
      <div className="mx-auto max-w-[1160px] px-4 pb-24 pt-10 sm:px-7 sm:pt-14">
        {/* Beta Open Banner + Hero Copy */}
        <header className="mx-auto max-w-[740px] text-center">
          <span
            data-testid="pricing-beta-banner"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1B4332]/15 bg-[#EEF4F0] px-4 py-1.5 text-[12px] font-bold text-[#1B4332] break-keep"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            BETA OPEN · PG 정식 오픈 전까지 Plus(단일 세션 패스) 혜택을 무료로 이용할 수 있습니다
          </span>

          <h1 className="mt-5 font-display text-[30px] font-extrabold leading-[1.2] tracking-[-0.04em] text-[#121F18] break-keep sm:text-[40px]">
            우리 크루와 세션 규모에 맞게 선택하세요
          </h1>

          <p className="mt-3 text-[14.5px] leading-[1.65] text-[#53635A] break-keep sm:text-[15.5px]">
            유료 참가비는 호스트 계좌로 100% 직접 정산됩니다(결제 수수료 0%). 대규모 세션과 결과 리포트가 필요할 때 Back to Raw 유료 패스를 선택해 보세요.
          </p>
        </header>

        {/* 4-Plan Grid: Mobile 1col / Tablet 2col / Desktop 4col */}
        <section
          aria-label="요금제 목록"
          className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4"
        >
          {PLAN_CARDS.map((plan) => {
            const isDark = Boolean(plan.dark);
            const isHighlighted = Boolean(plan.highlighted);
            const isComingSoon = Boolean(plan.comingSoon);

            return (
              <div
                key={plan.id}
                data-testid={`pricing-card-${plan.id}`}
                className={`relative flex flex-col justify-between rounded-[24px] p-6 transition-all ${
                  isDark
                    ? "border border-[#1B4332] bg-[#122D21] text-[#FAFBF9] shadow-[0_24px_56px_-26px_rgba(18,31,24,0.45)]"
                    : isHighlighted
                      ? "border-2 border-[#1B4332] bg-white text-[#121F18] shadow-[0_22px_50px_-26px_rgba(27,67,50,0.28)]"
                      : "border border-[#121F18]/[0.09] bg-white text-[#121F18] shadow-[0_14px_34px_-24px_rgba(18,31,24,0.16)]"
                } ${isComingSoon ? "opacity-85" : ""}`}
              >
                {plan.badge && (
                  <span
                    className={`absolute -top-3 left-6 inline-flex items-center rounded-full px-3 py-1 text-[11px] font-extrabold ${
                      isDark
                        ? "bg-white/18 text-[#E5F0E9]"
                        : isComingSoon
                          ? "border border-[#121F18]/[0.10] bg-[#EEF2EF] text-[#53635A]"
                          : "bg-[#1B4332] text-[#FAFBF9]"
                    }`}
                  >
                    {plan.badge}
                  </span>
                )}

                <div>
                  <p
                    className={`font-jakarta text-[10.5px] font-extrabold uppercase tracking-[0.09em] ${
                      isDark ? "text-[#9FD3B8]" : "text-[#7C8C83]"
                    }`}
                  >
                    {plan.kicker}
                  </p>

                  <div className="mt-1.5 flex items-baseline gap-2">
                    <h2 className="font-display text-[22px] font-extrabold tracking-[-0.03em]">
                      {plan.name}
                    </h2>
                    <span
                      className={`text-[13px] font-semibold ${
                        isDark ? "text-[#C6DDD0]" : "text-[#53635A]"
                      }`}
                    >
                      {plan.subtitle}
                    </span>
                  </div>

                  <p
                    className={`mt-2 min-h-[38px] text-[12.5px] leading-[1.55] break-keep ${
                      isDark ? "text-[#B5CFC0]" : "text-[#53635A]"
                    }`}
                  >
                    {plan.desc}
                  </p>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="font-display text-[32px] font-extrabold tracking-[-0.04em] tabular-nums">
                      {plan.price}
                    </span>
                    <span
                      className={`text-[13px] font-semibold ${
                        isDark ? "text-[#A7C5B4]" : "text-[#7C8C83]"
                      }`}
                    >
                      {plan.unit}
                    </span>
                  </div>

                  <div className="mt-1.5 space-y-1">
                    <p
                      className={`text-[11.5px] font-medium ${
                        isDark ? "text-[#9FD3B8]" : "text-[#7C8C83]"
                      }`}
                    >
                      {plan.priceNote}
                    </p>
                    {plan.servicePeriod && (
                      <p
                        className={`text-[11.5px] font-semibold ${
                          isDark ? "text-[#D4E8DC]" : "text-[#1B4332]"
                        }`}
                      >
                        {plan.servicePeriod}
                      </p>
                    )}
                  </div>

                  <ul
                    className={`mt-6 space-y-2.5 border-t pt-5 text-[13px] leading-[1.5] ${
                      isDark
                        ? "border-white/12 text-[#E5F0E9]"
                        : "border-[#121F18]/[0.07] text-[#121F18]"
                    }`}
                  >
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <span
                          className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full ${
                            isDark
                              ? "bg-white/14 text-[#9FD3B8]"
                              : "bg-[#EEF4F0] text-[#1B4332]"
                          }`}
                        >
                          <Check className="h-3 w-3 stroke-[2.5]" />
                        </span>
                        <span className="break-keep">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7">
                  {plan.id === "free" ? (
                    <Link
                      href="/new"
                      data-testid="pricing-cta-free"
                      className="flex h-11 w-full items-center justify-center rounded-full border border-[#121F18]/[0.14] bg-white text-[13.5px] font-bold text-[#121F18] transition-colors hover:border-[#1B4332] hover:text-[#1B4332]"
                    >
                      무료로 시작하기
                    </Link>
                  ) : isComingSoon ? (
                    <button
                      type="button"
                      disabled
                      data-testid={`pricing-cta-${plan.id}`}
                      aria-disabled="true"
                      className={`flex h-11 w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-full text-[13px] font-bold ${
                        isDark
                          ? "border border-white/15 bg-white/10 text-[#A7C5B4]"
                          : "border border-[#121F18]/[0.09] bg-[#F3F5F2] text-[#7C8C83]"
                      }`}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>정식 오픈 예정</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid={`pricing-cta-${plan.id}`}
                      onClick={() => openModalForTier(plan.id as PlanTier)}
                      className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#1B4332] text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>Plus 구매 · 베타 체험</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Bottom B2B Partner Banner */}
        <section className="mt-8 flex flex-col items-start justify-between gap-4 rounded-[22px] border border-[#121F18]/[0.08] bg-white px-6 py-5 shadow-[0_14px_34px_-24px_rgba(18,31,24,0.14)] sm:flex-row sm:items-center sm:px-7">
          <div className="flex items-start gap-3.5 sm:items-center">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#EEF4F0] font-jakarta text-[12px] font-extrabold text-[#1B4332]">
              B2B
            </span>
            <div>
              <h2 className="font-display text-[16px] font-extrabold text-[#121F18] break-keep">
                웰니스 · 러닝 브랜드 팝업·시착회를 준비 중이신가요?
              </h2>
              <p className="mt-0.5 text-[13px] text-[#53635A] break-keep">
                전용 초대장 · 카카오 1초 접수 · 바코드 체크인 · 결과 리포트 + 전국 크루 매칭까지 턴키로 운영해 드립니다.
              </p>
            </div>
          </div>

          <Link
            href="/partner"
            data-testid="pricing-partner-cta"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#121F18] px-5 text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#1B4332]"
          >
            <span>브랜드 협업 문의</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      </div>

      {/* Plus Purchase (Toss SDK v2) + Beta Pre-Registration Dual-Tab Modal */}
      {selectedTier && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Plus 패스 결제 및 사전 신청"
          data-testid="plan-inquiry-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedTier(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#121F18]/50 p-4 backdrop-blur-sm"
        >
          <div
            data-testid="plan-inquiry-modal"
            className="relative max-h-[90vh] w-full max-w-[460px] overflow-y-auto rounded-[26px] border border-[#121F18]/[0.08] bg-white p-6 shadow-[0_28px_70px_-22px_rgba(18,31,24,0.32)] sm:p-7"
          >
            <button
              type="button"
              onClick={() => setSelectedTier(null)}
              aria-label="닫기"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-[#121F18]/[0.08] bg-white text-[#53635A] transition-colors hover:border-[#1B4332]/30 hover:text-[#121F18]"
            >
              <X className="h-4 w-4" />
            </button>

            {submittedMessage ? (
              <div className="py-4 text-center">
                <div className="flex justify-center">
                  <RawPebbleCharacter variant="default" size={56} interactive />
                </div>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#EEF4F0] px-3 py-1 text-[11.5px] font-bold text-[#1B4332]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  사전 신청 완료
                </div>
                <h3 className="mt-3 font-display text-[19px] font-extrabold text-[#121F18]">
                  신청이 접수되었어요
                </h3>
                <p className="mt-2 text-[13px] leading-[1.6] text-[#53635A] break-keep">
                  {submittedMessage}
                </p>
                <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                  <Link
                    href="/new"
                    onClick={() => setSelectedTier(null)}
                    className="flex h-11 flex-1 items-center justify-center rounded-full bg-[#1B4332] text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                  >
                    지금 무료로 세션 열기
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedTier(null)}
                    className="flex h-11 items-center justify-center rounded-full border border-[#121F18]/[0.12] px-5 text-[13px] font-semibold text-[#53635A] hover:text-[#121F18]"
                  >
                    닫기
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <span className="inline-flex items-center rounded-full bg-[#EEF4F0] px-3 py-1 text-[11px] font-extrabold text-[#1B4332]">
                  {PLAN_LABELS[selectedTier]}
                </span>

                {/* 2-Tab Switcher: Card Payment (Default) | Beta Free Pre-Registration */}
                <div
                  role="tablist"
                  aria-label="이용 방식 선택"
                  className="mt-4 grid grid-cols-2 gap-1 rounded-full border border-[#121F18]/[0.06] bg-[#EEF2EF] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modalTab === "card"}
                    data-testid="pricing-modal-tab-card"
                    onClick={() => {
                      setModalTab("card");
                      setErrorMsg(null);
                    }}
                    className={`h-[34px] rounded-full text-[12.5px] transition-all ${
                      modalTab === "card"
                        ? "bg-[#1B4332] font-bold text-[#FAFBF9] shadow-[0_6px_14px_-8px_rgba(27,67,50,0.5)]"
                        : "font-semibold text-[#53635A] hover:text-[#121F18]"
                    }`}
                  >
                    카드 결제 (9,900원)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modalTab === "beta"}
                    data-testid="pricing-modal-tab-beta"
                    onClick={() => {
                      setModalTab("beta");
                      setErrorMsg(null);
                    }}
                    className={`h-[34px] rounded-full text-[12.5px] transition-all ${
                      modalTab === "beta"
                        ? "bg-[#1B4332] font-bold text-[#FAFBF9] shadow-[0_6px_14px_-8px_rgba(27,67,50,0.5)]"
                        : "font-semibold text-[#53635A] hover:text-[#121F18]"
                    }`}
                  >
                    베타 무료 사전 신청
                  </button>
                </div>

                {modalTab === "card" ? (
                  <form onSubmit={handleTossCardPayment} className="mt-4 space-y-3.5">
                    {/* Order Summary Box */}
                    <dl className="space-y-1.5 rounded-[16px] border border-[#121F18]/[0.08] bg-[#FAFBF9] p-4 text-[12.5px]">
                      <div className="flex items-start justify-between gap-2">
                        <dt className="shrink-0 text-[#7C8C83]">상품명</dt>
                        <dd className="text-right font-bold text-[#121F18]">
                          Back to Raw Plus (단일 세션 패스)
                        </dd>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <dt className="shrink-0 text-[#7C8C83]">제공 기간</dt>
                        <dd className="text-right font-medium text-[#53635A] break-keep">
                          선택 세션 1회 운영 완료 시까지 (미사용 시 1년)
                        </dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 border-t border-[#121F18]/[0.06] pt-2">
                        <dt className="shrink-0 font-semibold text-[#121F18]">
                          결제 금액
                        </dt>
                        <dd className="text-right font-display text-[17px] font-extrabold tabular-nums text-[#1B4332]">
                          9,900원{" "}
                          <span className="font-sans text-[11px] font-medium text-[#7C8C83]">
                            (VAT 포함)
                          </span>
                        </dd>
                      </div>
                    </dl>

                    {tossTestMode && (
                      <p
                        data-testid="pricing-toss-test-badge"
                        className="rounded-[12px] border border-[#1B4332]/15 bg-[#F5F9F6] px-3.5 py-2 text-[11.5px] leading-[1.55] font-medium text-[#1B4332] break-keep"
                      >
                        PG 심사 테스트 결제 모드 · 토스페이먼츠 테스트 키가 연결되어 있어 실제 금액은 청구되지 않습니다.
                      </p>
                    )}

                    <div className="space-y-1">
                      <label
                        htmlFor="card-buyer-name"
                        className="block text-[12px] font-bold text-[#121F18]"
                      >
                        구매자(호스트) 이름 <span className="text-[#B84A32]">*</span>
                      </label>
                      <input
                        id="card-buyer-name"
                        data-testid="pricing-buyer-name"
                        type="text"
                        required
                        value={hostName}
                        onChange={(e) => setHostName(e.target.value)}
                        placeholder="예: 홍길동 / 성수 모닝 러너스"
                        className="h-10 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="card-buyer-phone"
                        className="block text-[12px] font-bold text-[#121F18]"
                      >
                        연락처 <span className="text-[#B84A32]">*</span>
                      </label>
                      <input
                        id="card-buyer-phone"
                        data-testid="pricing-buyer-phone"
                        type="tel"
                        required
                        value={contactInfo}
                        onChange={(e) => setContactInfo(e.target.value)}
                        placeholder="010-0000-0000"
                        className="h-10 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 text-[13.5px] tabular-nums text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="card-buyer-email"
                        className="block text-[12px] font-bold text-[#121F18]"
                      >
                        영수증 이메일 <span className="text-[#B84A32]">*</span>
                      </label>
                      <input
                        id="card-buyer-email"
                        data-testid="pricing-buyer-email"
                        type="email"
                        required
                        value={buyerEmail}
                        onChange={(e) => setBuyerEmail(e.target.value)}
                        placeholder="example@domain.com"
                        className="h-10 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                      />
                    </div>

                    {/* Mandatory Terms & Refund Agreement Checkbox */}
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-[#121F18]/[0.08] bg-[#FAFBF9] px-3.5 py-2.5 text-[12px] leading-[1.55] text-[#53635A] break-keep">
                      <input
                        type="checkbox"
                        data-testid="pricing-terms-checkbox"
                        checked={agreedTerms}
                        onChange={(e) => {
                          setAgreedTerms(e.target.checked);
                          if (e.target.checked) setErrorMsg(null);
                        }}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#121F18]/25 accent-[#1B4332]"
                      />
                      <span>
                        <strong className="font-bold text-[#121F18]">[필수]</strong>{" "}
                        상품 가격·제공 기간을 확인했으며,{" "}
                        <Link
                          href="/terms"
                          target="_blank"
                          className="font-bold text-[#1B4332] underline underline-offset-2"
                        >
                          이용약관
                        </Link>{" "}
                        및{" "}
                        <Link
                          href="/refund-policy"
                          target="_blank"
                          className="font-bold text-[#1B4332] underline underline-offset-2"
                        >
                          취소·환불 규정
                        </Link>
                        에 동의합니다.
                      </span>
                    </label>

                    {errorMsg && (
                      <p className="rounded-[12px] border border-[#B84A32]/20 bg-[#FDF2EF] px-3 py-2 text-[12px] font-medium text-[#B84A32] break-keep">
                        {errorMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      data-testid="pricing-toss-pay-btn"
                      disabled={paying || !agreedTerms}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] text-[14px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      {paying ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CreditCard className="h-4 w-4" />
                      )}
                      <span>{paying ? "결제창 여는 중..." : "9,900원 결제하기"}</span>
                    </button>
                  </form>
                ) : (
                  <div className="mt-4">
                    <p className="rounded-[14px] border border-[#1B4332]/12 bg-[#F5F9F6] px-3.5 py-2.5 text-[12px] leading-[1.6] text-[#53635A] break-keep">
                      현재 PG 정식 결제 심사 중으로, 베타 기간 동안 Plus(단일 세션 패스) 혜택을 무료로 바로 이용하실 수 있습니다. 사전 신청을 남겨주시면 정식 오픈 시 얼리버드 혜택과 함께 안내드립니다.
                    </p>

                    <form onSubmit={handleSubmitInquiry} className="mt-4 space-y-3.5">
                      <div className="space-y-1">
                        <label
                          htmlFor="plan-host-name"
                          className="block text-[12px] font-bold text-[#121F18]"
                        >
                          호스트 / 크루명 <span className="text-[#B84A32]">*</span>
                        </label>
                        <input
                          id="plan-host-name"
                          data-testid="plan-inquiry-host"
                          type="text"
                          required
                          value={hostName}
                          onChange={(e) => setHostName(e.target.value)}
                          placeholder="예: 성수 모닝 러너스 / 김호진"
                          className="h-10 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="plan-contact"
                          className="block text-[12px] font-bold text-[#121F18]"
                        >
                          연락처 <span className="text-[#B84A32]">*</span>
                        </label>
                        <input
                          id="plan-contact"
                          data-testid="plan-inquiry-contact"
                          type="text"
                          required
                          value={contactInfo}
                          onChange={(e) => setContactInfo(e.target.value)}
                          placeholder="010-0000-0000 또는 이메일"
                          className="h-10 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="plan-memo"
                          className="block text-[12px] font-bold text-[#121F18]"
                        >
                          간단 메모 <span className="font-normal text-[#7C8C83]">(선택)</span>
                        </label>
                        <textarea
                          id="plan-memo"
                          rows={2}
                          value={memo}
                          onChange={(e) => setMemo(e.target.value)}
                          placeholder="월 세션 횟수나 기대하는 기능이 있다면 알려주세요"
                          className="w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 py-2.5 text-[13px] text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                        />
                      </div>

                      {errorMsg && (
                        <p className="rounded-[12px] border border-[#B84A32]/20 bg-[#FDF2EF] px-3 py-2 text-[12px] font-medium text-[#B84A32]">
                          {errorMsg}
                        </p>
                      )}

                      <button
                        type="submit"
                        data-testid="plan-inquiry-submit"
                        disabled={submitting}
                        className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] text-[14px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-60"
                      >
                        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>
                          {submitting ? "신청 중..." : "사전 신청 남기고 무료 이용하기"}
                        </span>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
