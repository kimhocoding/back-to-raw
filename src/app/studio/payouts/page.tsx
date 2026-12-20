"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Download,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { StudioSubNav } from "@/components/StudioSubNav";
import {
  HOST_PAYOUT_TAX_LABELS,
  HostPayoutAccount,
  HostPayoutTaxType,
  PILLAR_CONFIG,
  RegistrationItem,
  SessionItem,
} from "@/lib/types";
import { formatSessionDate, getEffectiveSessionStart } from "@/lib/format";
import { usePgStatus } from "@/lib/usePgStatus";

const BANK_OPTIONS = [
  "카카오뱅크",
  "토스뱅크",
  "KB국민은행",
  "신한은행",
  "우리은행",
  "하나은행",
  "NH농협은행",
  "IBK기업은행",
  "케이뱅크",
  "SC제일은행",
  "부산은행",
  "iM뱅크(대구)",
  "새마을금고",
  "신협",
  "우체국",
];

function maskAccountNumber(raw: string): string {
  const cleaned = raw.trim();
  if (cleaned.length <= 6) return cleaned;
  const head = cleaned.slice(0, 3);
  const tail = cleaned.slice(-4);
  return `${head}-${"*".repeat(Math.max(4, cleaned.length - 7))}-${tail}`;
}

function getRegistrationTicketPrice(
  session: SessionItem,
  reg: RegistrationItem
): number {
  if (session.pricingType !== "paid") return 0;
  if (session.ticketTiers && session.ticketTiers.length > 0) {
    const matched = session.ticketTiers.find(
      (t) => t.name === reg.selectedOption || t.id === reg.selectedOption
    );
    if (matched) return matched.priceKrw;
  }
  return session.priceKrw;
}

function PayoutAccountForm({
  initial,
  onSave,
}: {
  initial: HostPayoutAccount | null;
  onSave: (input: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
    taxType: HostPayoutTaxType;
    payoutMemo: string;
  }) => Promise<{ ok: boolean; message: string }>;
}) {
  const [bankName, setBankName] = useState(initial?.bankName || BANK_OPTIONS[0]);
  const [accountNumber, setAccountNumber] = useState(initial?.accountNumber || "");
  const [accountHolder, setAccountHolder] = useState(initial?.accountHolder || "");
  const [taxType, setTaxType] = useState<HostPayoutTaxType>(
    initial?.taxType || "individual"
  );
  const [payoutMemo, setPayoutMemo] = useState(initial?.payoutMemo || "");
  const [showAccountNumber, setShowAccountNumber] = useState(!initial?.accountNumber);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await onSave({
        bankName,
        accountNumber,
        accountHolder,
        taxType,
        payoutMemo,
      });
      if (res.ok) {
        setShowAccountNumber(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]";

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      data-testid="payout-account-form"
      className="rounded-[8px] border border-[#E6E5E0] bg-white p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E6E5E0] pb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#5A5D62]">
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
            PAYOUT ACCOUNT · 정산 계좌 등록 · 수정
          </p>
          <h2 className="mt-1 font-display text-[19px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
            호스트 본인 정산 계좌
          </h2>
        </div>
        {initial?.accountNumber && (
          <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#0E0F10] bg-[#0E0F10] px-2.5 py-1 text-[11px] font-bold text-white">
            <Check className="h-3 w-3 text-[#E8451E]" /> 계좌 등록됨
          </span>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="payout-bank"
            className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]"
          >
            은행 선택 <span className="text-[#E8451E]">*</span>
          </label>
          <select
            id="payout-bank"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            className={inputCls}
          >
            {BANK_OPTIONS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="payout-holder"
            className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]"
          >
            예금주명 <span className="text-[#E8451E]">*</span>
          </label>
          <input
            id="payout-holder"
            type="text"
            required
            value={accountHolder}
            onChange={(e) => setAccountHolder(e.target.value)}
            placeholder="실명 또는 법인명"
            className={inputCls}
          />
        </div>

        <div className="sm:col-span-2">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="payout-account-number"
              className="text-[12px] font-semibold text-[#5A5D62]"
            >
              계좌번호 <span className="text-[#E8451E]">*</span>
            </label>
            {accountNumber && (
              <button
                type="button"
                data-testid="toggle-account-visibility"
                onClick={() => setShowAccountNumber((v) => !v)}
                className="inline-flex items-center gap-1 rounded-[4px] border border-[#DCDAD3] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
              >
                {showAccountNumber ? (
                  <>
                    <EyeOff className="h-3 w-3" /> 마스킹 숨기기
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3" /> 번호 보기 · 수정
                  </>
                )}
              </button>
            )}
          </div>
          {showAccountNumber ? (
            <input
              id="payout-account-number"
              type="text"
              required
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="숫자와 하이픈(-)으로 입력 (예: 3333-01-1234567)"
              className={`${inputCls} font-mono tabular-nums`}
            />
          ) : (
            <div className="flex items-center justify-between rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 font-mono text-[13px] font-semibold tabular-nums text-[#0E0F10]">
              <span>{maskAccountNumber(accountNumber)}</span>
              <span className="text-[11px] font-sans font-medium text-[#8E9298]">
                마스킹 보호 중
              </span>
            </div>
          )}
        </div>

        <div className="sm:col-span-2 space-y-2">
          <p className="text-[12px] font-semibold text-[#5A5D62]">정산 유형</p>
          <div className="grid grid-cols-3 gap-2">
            {(["individual", "sole_proprietor", "corporate"] as HostPayoutTaxType[]).map(
              (t) => {
                const active = taxType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTaxType(t)}
                    className={`rounded-[6px] border px-3 py-2 text-[12px] font-semibold transition-colors ${
                      active
                        ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                        : "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                    }`}
                  >
                    {HOST_PAYOUT_TAX_LABELS[t]}
                  </button>
                );
              }
            )}
          </div>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="payout-memo"
            className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]"
          >
            정산 메모 · 세금계산서 발행 요청 사항 (선택)
          </label>
          <input
            id="payout-memo"
            type="text"
            value={payoutMemo}
            onChange={(e) => setPayoutMemo(e.target.value)}
            placeholder="예: 매월 1일·15일 정산 희망 / 사업자등록증 이메일 발송 예정"
            className={inputCls}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-[#E6E5E0] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="inline-flex items-center gap-1.5 text-[11.5px] text-[#5A5D62] break-keep">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[#0E0F10]" />
          정산 계좌 정보는 호스트 본인만 열람할 수 있도록 별도 보안 테이블(RLS)로 보호됩니다.
        </p>
        <button
          type="submit"
          disabled={saving}
          data-testid="save-payout-account-btn"
          className="inline-flex shrink-0 items-center justify-center rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-50"
        >
          {saving ? "저장 중..." : "정산 계좌 저장"}
        </button>
      </div>
    </form>
  );
}

export default function StudioPayoutsPage() {
  const {
    isLiveMode,
    isAuthenticated,
    openAuthModal,
    myHostProfile,
    sessions,
    registrations,
    hostPayoutAccount,
    saveHostPayoutAccount,
    showToast,
  } = useApp();
  const { pgActive } = usePgStatus();

  const mySessions = useMemo(
    () =>
      myHostProfile
        ? sessions.filter((s) => s.hostId === myHostProfile.id)
        : [],
    [sessions, myHostProfile]
  );

  const settlementRows = useMemo(() => {
    return mySessions
      .filter((s) => s.pricingType === "paid" || s.pricingType === "deposit")
      .map((session) => {
        const confirmedRegs = registrations.filter(
          (r) =>
            r.sessionId === session.id &&
            (r.status === "confirmed" || r.status === "attended")
        );
        const attendedRegs = confirmedRegs.filter((r) => r.status === "attended");
        const hostLinkRegs = confirmedRegs.filter((r) => r.refType === "host_link");
        const payoutKrw =
          session.pricingType === "paid"
            ? confirmedRegs.reduce(
                (sum, r) => sum + getRegistrationTicketPrice(session, r),
                0
              )
            : 0;
        const depositHeldKrw =
          session.pricingType === "deposit"
            ? confirmedRegs.length * session.priceKrw
            : 0;
        const depositRefundedCount =
          session.pricingType === "deposit" ? attendedRegs.length : 0;

        const statusLabel = !pgActive
          ? "PG 심사 대기"
          : session.pricingType === "deposit"
            ? "출석 환급형"
            : payoutKrw > 0
              ? "정산 예정"
              : "모집 중";

        return {
          session,
          confirmedCount: confirmedRegs.length,
          hostLinkCount: hostLinkRegs.length,
          payoutKrw,
          depositHeldKrw,
          depositRefundedCount,
          statusLabel,
        };
      });
  }, [mySessions, registrations, pgActive]);

  const kpi = useMemo(() => {
    let totalPayoutKrw = 0;
    let totalPaidTickets = 0;
    let totalDepositKrw = 0;
    let totalDepositRefunded = 0;
    let totalHostLinkCount = 0;

    for (const row of settlementRows) {
      if (row.session.pricingType === "paid") {
        totalPayoutKrw += row.payoutKrw;
        totalPaidTickets += row.confirmedCount;
      } else if (row.session.pricingType === "deposit") {
        totalDepositKrw += row.depositHeldKrw;
        totalDepositRefunded += row.depositRefundedCount;
      }
      totalHostLinkCount += row.hostLinkCount;
    }

    // Also include host_link referrals across free sessions if settlementRows has none
    if (totalHostLinkCount === 0 && mySessions.length > 0) {
      const mySessionIds = new Set(mySessions.map((s) => s.id));
      totalHostLinkCount = registrations.filter(
        (r) =>
          mySessionIds.has(r.sessionId) &&
          r.status !== "cancelled" &&
          r.refType === "host_link"
      ).length;
    }

    return {
      totalPayoutKrw,
      totalPaidTickets,
      totalDepositKrw,
      totalDepositRefunded,
      totalHostLinkCount,
    };
  }, [settlementRows, mySessions, registrations]);

  const handleExportCsv = () => {
    const header = [
      "세션명",
      "유형",
      "일시",
      "가격방식",
      "확정인원",
      "공유링크유입",
      "호스트100%정산액(원)",
      "보증금예치(원)",
      "상태",
    ];
    const csvRows = settlementRows.map((row) => [
      row.session.title,
      PILLAR_CONFIG[row.session.pillar].label,
      formatSessionDate(getEffectiveSessionStart(row.session)),
      row.session.pricingType === "paid" ? "유료" : "보증금(0%)",
      String(row.confirmedCount),
      String(row.hostLinkCount),
      String(row.payoutKrw),
      String(row.depositHeldKrw),
      row.statusLabel,
    ]);
    const csvContent =
      "\uFEFF" +
      [header, ...csvRows]
        .map((cols) =>
          cols.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")
        )
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backtoraw-payout-report-${myHostProfile?.handle || "host"}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("세션별 정산 명세 CSV가 다운로드되었습니다.", "volt");
  };

  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 pb-24 sm:px-6 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 sm:p-10">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
            HOST PAYOUTS · 호스트 100% 정산
          </p>
          <h1 className="mt-3 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep">
            로그인 후 정산 계좌와 리포트를 관리하세요
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#5A5D62] break-keep">
            호스트 본인의 정산 계좌와 세션별 정산 명세는 안전한 본인 전용 보안 테이블로 관리됩니다.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal("정산 계좌와 리포트를 확인하려면 로그인해 주세요.")}
            className="mt-6 inline-flex items-center justify-center rounded-[6px] bg-[#0E0F10] px-6 py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E]"
          >
            5초 로그인하기
          </button>
        </div>
      </div>
    );
  }

  if (!myHostProfile) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 pb-24 sm:px-6 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 sm:p-10">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10]">
            <Wallet className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10]">
            먼저 호스트 프로필을 등록해 주세요
          </h1>
          <p className="mt-2 text-[14px] text-[#5A5D62]">
            30초 호스트 등록을 완료하면 정산 계좌 등록과 정산 리포트 기능을 바로 이용할 수 있습니다.
          </p>
          <Link
            href="/studio"
            className="mt-6 inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-6 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
          >
            호스트 등록하러 가기 <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 pb-24 sm:px-6 md:pb-12 space-y-7">
      <StudioSubNav active="payouts" />

      {/* Header */}
      <header className="flex flex-col gap-3 border-b border-[#0E0F10] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
            HOST PAYOUTS · 티켓가 100% 정산
          </p>
          <h1 className="mt-1.5 font-display text-[26px] sm:text-[32px] font-extrabold tracking-[-0.035em] text-[#0E0F10]">
            정산 계좌 & 월간 리포트
          </h1>
          <p className="mt-1 text-[13.5px] text-[#5A5D62]">
            유료 티켓 가격의 100%가 호스트에게 정산됩니다. (플랫폼 수수료 게스트 부담 · 공유 7% / 탐색 10% · 보증금 0%)
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={settlementRows.length === 0}
          className="inline-flex items-center gap-1.5 self-start rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-2 text-[12.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] disabled:opacity-45 sm:self-auto"
        >
          <Download className="h-3.5 w-3.5" /> 정산 명세 CSV
        </button>
      </header>

      {/* PG Pending Notice Strip */}
      {!pgActive && (
        <div
          data-testid="payouts-pg-pending-strip"
          className="flex items-start gap-3 rounded-[8px] border border-[#E6E5E0] border-l-2 border-l-[#E8451E] bg-[#F5F4F0] px-4 py-3.5"
        >
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#E8451E]" />
          <p className="text-[13px] leading-relaxed text-[#0E0F10] break-keep">
            <strong className="font-bold">PG 심사 대기 안내 · </strong>
            정산 계좌를 미리 등록해 두시면 토스페이먼츠 PG 심사 완료 즉시 유료 티켓 100% 정산이 시작됩니다.
          </p>
        </div>
      )}

      {/* 4 Core KPI Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
          <p className="text-[11.5px] font-medium text-[#5A5D62]">
            호스트 예상 정산 합계
          </p>
          <p className="mt-1 font-display text-[22px] sm:text-[24px] font-extrabold tabular-nums text-[#0E0F10]">
            {kpi.totalPayoutKrw.toLocaleString("ko-KR")}원
          </p>
          <p className="mt-0.5 text-[11px] text-[#8E9298]">
            유료 확정·출석 기준 100% 정산
          </p>
        </div>

        <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
          <p className="text-[11.5px] font-medium text-[#5A5D62]">
            결제 완료 유료 티켓
          </p>
          <p className="mt-1 font-display text-[22px] sm:text-[24px] font-extrabold tabular-nums text-[#0E0F10]">
            {kpi.totalPaidTickets}건
          </p>
          <p className="mt-0.5 text-[11px] text-[#8E9298]">
            다중 티켓 티어가 자동 반영
          </p>
        </div>

        <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
          <p className="text-[11.5px] font-medium text-[#5A5D62]">
            보증금 예치 / 출석 환급
          </p>
          <p className="mt-1 font-display text-[20px] sm:text-[22px] font-extrabold tabular-nums text-[#0E0F10]">
            {kpi.totalDepositKrw.toLocaleString("ko-KR")}원
          </p>
          <p className="mt-0.5 text-[11px] tabular-nums text-[#8E9298]">
            수수료 0% · 출석 환급 {kpi.totalDepositRefunded}건
          </p>
        </div>

        <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
          <p className="text-[11.5px] font-medium text-[#5A5D62]">
            공유 링크(?ref=host) 유입
          </p>
          <p className="mt-1 font-display text-[22px] sm:text-[24px] font-extrabold tabular-nums text-[#0E0F10]">
            {kpi.totalHostLinkCount}건
          </p>
          <p className="mt-0.5 text-[11px] text-[#8E9298]">
            게스트 우대 수수료 7% 적용
          </p>
        </div>
      </section>

      {/* Payout Account Registration Form (Owner-Only RLS) */}
      <PayoutAccountForm
        key={hostPayoutAccount?.updatedAt ?? "empty"}
        initial={hostPayoutAccount}
        onSave={saveHostPayoutAccount}
      />

      {/* Per-Session Settlement Statement Table */}
      <section className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E5E0] bg-[#F5F4F0] px-5 py-3.5">
          <div>
            <h2 className="font-display text-[16px] font-extrabold text-[#0E0F10]">
              세션별 정산 명세 ({settlementRows.length})
            </h2>
            <p className="text-[11.5px] text-[#5A5D62]">
              유료 티켓 및 노쇼 방지 보증금 세션의 확정·출석 인원 기준 예상 정산 내역입니다.
            </p>
          </div>
          <Link
            href="/studio/new"
            className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
          >
            새 세션 만들기 <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {settlementRows.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-[14px] font-bold text-[#0E0F10]">
              아직 유료 또는 보증금 세션이 없습니다.
            </p>
            <p className="text-[12.5px] text-[#5A5D62]">
              유료 클래스·이벤트나 노쇼 방지 보증금 크루를 개설하면 이곳에 정산 명세가 자동 집계됩니다.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#E6E5E0] bg-[#F5F4F0]/50 text-[11.5px] font-semibold text-[#5A5D62]">
                  <th className="px-5 py-3">세션명</th>
                  <th className="px-4 py-3">유형</th>
                  <th className="px-4 py-3">일시</th>
                  <th className="px-4 py-3 text-right">결제/확정 인원</th>
                  <th className="px-4 py-3 text-right">호스트 100% 정산액</th>
                  <th className="px-5 py-3 text-right">상태</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E5E0]">
                {settlementRows.map((row) => (
                  <tr
                    key={row.session.id}
                    className="transition-colors hover:bg-[#F5F4F0]/55"
                  >
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/studio/sessions/${row.session.id}`}
                        className="font-bold text-[#0E0F10] hover:underline"
                      >
                        {row.session.title}
                      </Link>
                      <p className="mt-0.5 text-[11.5px] text-[#8E9298]">
                        {row.session.pricingType === "deposit"
                          ? `보증금 ${row.session.priceKrw.toLocaleString("ko-KR")}원 (수수료 0%)`
                          : row.session.ticketTiers && row.session.ticketTiers.length > 0
                            ? `다중 티어 (${row.session.ticketTiers.length}종)`
                            : `단일 티켓 ${row.session.priceKrw.toLocaleString("ko-KR")}원`}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2 py-0.5 text-[11px] font-semibold text-[#0E0F10]">
                        {PILLAR_CONFIG[row.session.pillar].label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-grotesk text-[12px] tabular-nums text-[#5A5D62]">
                      {formatSessionDate(getEffectiveSessionStart(row.session))}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap font-grotesk font-semibold tabular-nums text-[#0E0F10]">
                      {row.confirmedCount}명
                      {row.hostLinkCount > 0 && (
                        <span className="ml-1 text-[11px] font-normal text-[#5A5D62]">
                          (링크 {row.hostLinkCount})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap font-display text-[14px] font-extrabold tabular-nums text-[#0E0F10]">
                      {row.session.pricingType === "deposit"
                        ? "0원 (전액 환급)"
                        : `${row.payoutKrw.toLocaleString("ko-KR")}원`}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${
                          row.statusLabel === "정산 예정"
                            ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                            : "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62]"
                        }`}
                      >
                        {row.statusLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
