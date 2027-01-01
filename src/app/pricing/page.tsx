"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { getTossClientKey, isTossTestMode } from "@/lib/payments";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";

type PlanTier = "plus" | "pro";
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
}

const PLAN_CARDS: PlanCardConfig[] = [
  {
    id: "free",
    kicker: "STARTER",
    name: "Free",
    subtitle: "소규모 모임 시작",
    desc: "부담 없이 시작하는 소규모 러닝·웰니스 호스트",
    price: "0원",
    unit: "/ 기본",
    priceNote: "결제 수수료 0% · 평생 무료",
    badge: "기본 무료",
    features: [
      "세션 개설 · 10종 양각 커버 · 9:16 포스터 무제한",
      "카카오 1초 접수 · 정회원 전용 초대 링크 자동 등록",
      "자동 알림톡 5종 + 현장 공지 · 포토·한줄평 월 50건",
      "바코드 출석 체크 · 공유 포토 앨범 · 10초 후기",
    ],
  },
  {
    id: "plus",
    kicker: "SINGLE SESSION",
    name: "Plus",
    subtitle: "단일 세션 패스",
    desc: "대형 세션 · 유료 원데이 클래스에 필요할 때 1회 적용",
    price: "9,900원",
    unit: "/ 1세션",
    priceNote: "구독 없이 1회 결제 (VAT 포함)",
    servicePeriod: "제공 기간: 선택 세션 1회 완료 시까지 (최대 1년)",
    badge: "베타 무료 개방",
    highlighted: true,
    features: [
      "Free 모든 기능 포함 · 결제 수수료 0%",
      "해당 세션 카카오 알림톡 150건 포함",
      "알림톡 예약 발송",
      "공동 운영진 초대 · 스태프 체크인 링크 · 결과 리포트 (CSV/PDF)",
    ],
  },
  {
    id: "pro",
    kicker: "MONTHLY PASS",
    name: "Pro",
    subtitle: "월간 세션 패스",
    desc: "매주 정기 세션 여는 러닝 크루 · 웰니스 스튜디오",
    price: "29,000원",
    unit: "/ 월",
    priceNote: "30일 단위 정기구독(자동갱신) · VAT 포함",
    servicePeriod: "제공 기간: 결제일로부터 30일 · 언제든 해지 가능",
    badge: "정기 크루 추천",
    dark: true,
    features: [
      "Plus 모든 혜택 매월 모든 세션 무제한",
      "카카오 알림톡 월 1,000건 포함",
      "[Pro 전용] 과거 참여자 새 세션 초대 알림톡",
      "[Pro 전용] 브랜드 협업 · 스폰서십 크루 우선 매칭",
    ],
  },
];

const PLAN_LABELS: Record<PlanTier, string> = {
  plus: "Plus (단일 세션 패스 · 9,900원)",
  pro: "Pro (월간 세션 패스 · 월 29,000원)",
};

const PLAN_CHECKOUT_META: Record<
  PlanTier,
  {
    amount: number;
    priceText: string;
    orderPrefix: string;
    orderName: string;
    displayName: string;
    servicePeriod: string;
    ctaLabel: string;
  }
> = {
  plus: {
    amount: 9900,
    priceText: "9,900원",
    orderPrefix: "BTR-PLAN-PLUS",
    orderName: "Back to Raw Plus 단일 세션 패스",
    displayName: "Back to Raw Plus (단일 세션 패스)",
    servicePeriod: "선택 세션 1회 운영 완료 시까지 (미사용 시 1년)",
    ctaLabel: "Plus 구매 · 베타 체험",
  },
  pro: {
    amount: 29000,
    priceText: "29,000원",
    orderPrefix: "BTR-PLAN-PRO",
    orderName: "Back to Raw Pro 월간 세션 패스",
    displayName: "Back to Raw Pro (월간 세션 패스)",
    servicePeriod: "결제일로부터 30일 (30일 단위 정기구독 · 자동갱신)",
    ctaLabel: "Pro 구독 · 결제하기",
  },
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
      const planMeta = PLAN_CHECKOUT_META[selectedTier];
      const orderId = `${planMeta.orderPrefix}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)
        .toUpperCase()}`;
      const phoneDigits = contactInfo.replace(/\D/g, "");

      await payment.requestPayment({
        method: "CARD",
        amount: { currency: "KRW", value: planMeta.amount },
        orderId,
        orderName: planMeta.orderName,
        successUrl: `${window.location.origin}/payments/plan-success?plan=${selectedTier}&buyer=${encodeURIComponent(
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
      <div className="mx-auto max-w-[1060px] px-4 pb-24 pt-10 sm:px-7 sm:pt-14">
        {/* Top Unified Segment Switcher + Editorial Hero */}
        <header className="mx-auto max-w-[740px] text-center">
          <nav
            aria-label="요금제 및 브랜드 협업 전환"
            data-testid="pricing-partner-switcher"
            className="inline-grid grid-cols-2 gap-1 rounded-full bg-[#EAEFEA] p-1"
          >
            <Link
              href="/pricing"
              aria-current="page"
              className="rounded-full bg-[#1B4332] px-5 py-2 text-[13px] font-bold text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.5)] transition-colors"
            >
              호스트 요금제
            </Link>
            <Link
              href="/partner"
              data-testid="switcher-to-partner"
              className="rounded-full px-5 py-2 text-[13px] font-bold text-[#53635A] transition-colors hover:text-[#121F18]"
            >
              브랜드 협업 문의
            </Link>
          </nav>

          <h1 className="mt-6 font-display text-[28px] font-extrabold leading-[1.2] tracking-[-0.04em] text-[#121F18] break-keep sm:text-[38px]">
            복잡한 운영은 덜어내고, 세션에만 집중
          </h1>

          <p className="mt-2.5 text-[14px] leading-[1.6] text-[#53635A] break-keep sm:text-[15px]">
            기본 기능은 평생 무료. 정기 세션과 대형 모임에는 Plus·Pro로 여유를 더하세요.
          </p>

          <span
            data-testid="pricing-beta-banner"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#1B4332]/12 bg-[#EEF4F0] px-3.5 py-1 text-[11.5px] font-bold text-[#1B4332] break-keep"
          >
            <Sparkles className="h-3 w-3 shrink-0" />
            BETA OPEN · 유료 패스 정식 결제 및 베타 무료 체험 지원
          </span>
        </header>

        {/* 3-Plan Editorial Grid: Mobile 1col / Desktop 3col */}
        <section
          aria-label="요금제 목록"
          className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-3"
        >
          {PLAN_CARDS.map((plan) => {
            const isDark = Boolean(plan.dark);
            const isHighlighted = Boolean(plan.highlighted);

            return (
              <div
                key={plan.id}
                data-testid={`pricing-card-${plan.id}`}
                className={`flex flex-col justify-between rounded-[24px] p-6 transition-all ${
                  isDark
                    ? "border border-[#1B4332] bg-[#122D21] text-[#FAFBF9] shadow-[0_24px_56px_-26px_rgba(18,31,24,0.45)]"
                    : isHighlighted
                      ? "border-[1.8px] border-[#1B4332] bg-white text-[#121F18] shadow-[0_22px_50px_-28px_rgba(27,67,50,0.26)]"
                      : "border border-[#121F18]/[0.09] bg-white text-[#121F18] shadow-[0_14px_34px_-24px_rgba(18,31,24,0.14)]"
                }`}
              >
                <div>
                  {/* Internal Top Row: Kicker + Clean Aligned Badge (No Floating -top-3) */}
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`font-jakarta text-[10.5px] font-extrabold uppercase tracking-[0.09em] ${
                        isDark ? "text-[#9FD3B8]" : "text-[#7C8C83]"
                      }`}
                    >
                      {plan.kicker}
                    </p>
                    {plan.badge && (
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          isDark
                            ? "bg-white/14 text-[#D9EDE1]"
                            : isHighlighted
                              ? "bg-[#1B4332] text-[#FAFBF9]"
                              : "bg-[#F1F4F1] text-[#53635A]"
                        }`}
                      >
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-baseline gap-2">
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

                  <div className="mt-4 flex items-baseline gap-1">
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

                  <div className="mt-1.5 space-y-0.5">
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
                    className={`mt-5 space-y-2.5 border-t pt-5 text-[13px] leading-[1.5] ${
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
                  ) : (
                    <button
                      type="button"
                      data-testid={`pricing-cta-${plan.id}`}
                      onClick={() => openModalForTier(plan.id as PlanTier)}
                      className={`flex h-11 w-full items-center justify-center gap-1.5 rounded-full text-[13.5px] font-bold transition-colors ${
                        isDark
                          ? "bg-[#FAFBF9] text-[#1B4332] hover:bg-white"
                          : "bg-[#1B4332] text-[#FAFBF9] hover:bg-[#245741]"
                      }`}
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>{PLAN_CHECKOUT_META[plan.id as PlanTier].ctaLabel}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Compact Subscription & Refund Policy Notice */}
        <section
          aria-label="결제·구독 및 환불 안내"
          className="mt-7 rounded-[18px] border border-[#121F18]/[0.07] bg-[#F5F8F5] px-5 py-4 text-[12.5px] leading-[1.65] text-[#53635A] sm:px-6"
        >
          <p className="break-keep">
            <strong className="font-bold text-[#121F18]">
              결제·구독 및 해지 안내:
            </strong>{" "}
            Plus(9,900원)는 1회 결제 단일 세션 패스이며, Pro(월 29,000원)는 30일 단위 정기구독(자동갱신) 상품입니다. 정기구독은 다음 결제 예정일 전까지{" "}
            <span className="font-semibold text-[#121F18]">내 공간</span> 또는{" "}
            <span className="font-semibold text-[#121F18]">고객센터</span>를 통해 언제든 해지할 수 있으며, 해지 시 잔여 기간까지 정상 이용 후 차기 결제가 중단됩니다. 유료 패스는 회원 계정(호스트)에 적용됩니다.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] font-semibold">
            <Link
              href="/refund-policy"
              className="text-[#1B4332] underline underline-offset-2 transition-opacity hover:opacity-75"
            >
              취소·환불 및 청약철회 규정 보기
            </Link>
            <Link
              href="/terms"
              className="text-[#53635A] underline underline-offset-2 transition-colors hover:text-[#121F18]"
            >
              서비스 이용약관
            </Link>
          </div>
        </section>

        {/* Slim Bottom B2B Partner Strip */}
        <section className="mt-4 flex flex-col items-start justify-between gap-3 rounded-[18px] border border-[#121F18]/[0.07] bg-white/80 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded-full bg-[#EEF4F0] px-2.5 py-0.5 font-jakarta text-[10.5px] font-extrabold tracking-[0.06em] text-[#1B4332]">
              BRAND PARTNER
            </span>
            <p className="text-[13.5px] font-semibold text-[#121F18] break-keep">
              브랜드 팝업 · 시착회 · 전국 크루 매칭이 필요하신가요?
            </p>
          </div>

          <Link
            href="/partner"
            data-testid="pricing-partner-cta"
            className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-[#1B4332] transition-opacity hover:opacity-75"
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
          aria-label={`${PLAN_CHECKOUT_META[selectedTier].displayName} 결제 및 사전 신청`}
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
                    카드 결제 ({PLAN_CHECKOUT_META[selectedTier].priceText})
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
                          {PLAN_CHECKOUT_META[selectedTier].displayName}
                        </dd>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <dt className="shrink-0 text-[#7C8C83]">제공 기간</dt>
                        <dd className="text-right font-medium text-[#53635A] break-keep">
                          {PLAN_CHECKOUT_META[selectedTier].servicePeriod}
                        </dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 border-t border-[#121F18]/[0.06] pt-2">
                        <dt className="shrink-0 font-semibold text-[#121F18]">
                          결제 금액
                        </dt>
                        <dd className="text-right font-display text-[17px] font-extrabold tabular-nums text-[#1B4332]">
                          {PLAN_CHECKOUT_META[selectedTier].priceText}{" "}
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
                      <span>
                        {paying
                          ? "결제창 여는 중..."
                          : `${PLAN_CHECKOUT_META[selectedTier].priceText} 결제하기`}
                      </span>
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
