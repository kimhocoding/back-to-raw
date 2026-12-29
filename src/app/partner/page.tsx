"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";
import { useApp } from "@/lib/store";

const COLLAB_TYPE_OPTIONS = [
  "제품 체험 · 시착회",
  "브랜드 팝업 · 클래스",
  "커뮤니티 · 크루 후원",
  "행사 운영 OS 도입",
  "장기 캠페인 · 기타 협업",
] as const;

const TURNKEY_STEPS = [
  {
    num: "01",
    title: "전용 초대장 · 카카오 1초 접수",
    desc: "인스타 광고 유입 이탈 없는 접수 & 확정·리마인더 알림톡 자동 발송",
  },
  {
    num: "02",
    title: "전국 웰니스·러닝 크루 매칭 & 현장 스캔",
    desc: "타깃 지역 활성 크루 연결 및 바코드 스캔 1초 체크인",
  },
  {
    num: "03",
    title: "출석·성별·연령 리포트 & 포토 아카이브",
    desc: "행사 종료 즉시 정량 지표(CSV/PDF)와 현장 고화질 사진 제공",
  },
] as const;

export default function PartnerPage() {
  const { showToast } = useApp();

  const [brandName, setBrandName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [collabTypes, setCollabTypes] = useState<string[]>([
    COLLAB_TYPE_OPTIONS[0],
  ]);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleType = (label: string) => {
    setCollabTypes((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!brandName.trim() || !contactInfo.trim()) {
      setErrorMsg("브랜드/회사명과 담당자 연락처를 모두 입력해 주세요.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/partner-inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: brandName.trim(),
          contactInfo: contactInfo.trim(),
          collabTypes,
          details: details.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.message || "문의 접수에 실패했습니다.");
        return;
      }
      const okMsg =
        json.message ||
        "협업 문의가 접수되었습니다. 24시간 안에 담당자가 회신드리겠습니다.";
      setSubmittedMsg(okMsg);
      showToast("브랜드 협업 문의가 접수되었습니다.", "volt");
    } catch {
      setErrorMsg("네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pine-mist-backdrop min-h-screen bg-[#FAFBF9]">
      <div className="mx-auto max-w-[1060px] px-4 pb-24 pt-10 sm:px-7 sm:pt-14">
        {/* Top Unified Segment Switcher */}
        <div className="mb-8 flex justify-center lg:justify-start">
          <nav
            aria-label="요금제 및 브랜드 협업 전환"
            data-testid="pricing-partner-switcher"
            className="inline-grid grid-cols-2 gap-1 rounded-full bg-[#EAEFEA] p-1"
          >
            <Link
              href="/pricing"
              data-testid="switcher-to-pricing"
              className="rounded-full px-5 py-2 text-center text-[13px] font-bold text-[#53635A] transition-colors hover:text-[#121F18]"
            >
              호스트 요금제
            </Link>
            <Link
              href="/partner"
              aria-current="page"
              className="rounded-full bg-[#1B4332] px-5 py-2 text-center text-[13px] font-bold text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.5)] transition-colors"
            >
              브랜드 협업 문의
            </Link>
          </nav>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* LEFT: EDITORIAL HERO + 3-STEP TURNKEY FLOW (6 cols) */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              <h1 className="font-display text-[28px] font-extrabold leading-[1.22] tracking-[-0.04em] text-[#121F18] break-keep sm:text-[36px]">
                대행사 없이 가장 감도 높은
                <br />
                브랜드 팝업 · 체험 세션을 여세요
              </h1>

              <p className="mt-3.5 text-[14px] leading-[1.65] text-[#53635A] break-keep sm:text-[15px]">
                러닝화·애슬레저·웰니스 브랜드의 오프라인 세션을 초대장 제작부터 전국 크루 매칭, 현장 체크인, 결과 리포트까지 하나로 완결합니다.
              </p>
            </div>

            {/* 3-Step Turnkey Cards */}
            <div className="space-y-3">
              {TURNKEY_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="flex items-start gap-3.5 rounded-[20px] border border-[#121F18]/[0.08] bg-white px-5 py-4 shadow-[0_10px_26px_-22px_rgba(18,31,24,0.16)]"
                >
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF4F0] font-grotesk text-[11.5px] font-bold tabular-nums text-[#1B4332]">
                    {step.num}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-[15px] font-extrabold tracking-[-0.02em] text-[#121F18] break-keep">
                      {step.title}
                    </h2>
                    <p className="mt-1 text-[12.5px] leading-[1.55] text-[#53635A] break-keep">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: 30-SEC BRAND COLLAB INQUIRY CARD (6 cols) */}
          <div className="lg:col-span-6">
            <section
              data-testid="partner-inquiry-card"
              className="rounded-[26px] border border-[#121F18]/[0.08] bg-white p-6 shadow-[0_24px_58px_-28px_rgba(18,31,24,0.18)] sm:p-7"
            >
              {submittedMsg ? (
                <div
                  data-testid="partner-inquiry-success"
                  className="py-8 text-center"
                >
                  <div className="flex justify-center">
                    <RawPebbleCharacter variant="default" size={64} interactive />
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#EEF4F0] px-3.5 py-1 text-[11.5px] font-bold text-[#1B4332]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    문의 접수 완료
                  </span>
                  <h2 className="mt-3 font-display text-[20px] font-extrabold text-[#121F18]">
                    협업 문의가 잘 전달되었어요
                  </h2>
                  <p className="mt-2 text-[13.5px] leading-[1.65] text-[#53635A] break-keep">
                    {submittedMsg}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedMsg(null);
                      setBrandName("");
                      setContactInfo("");
                      setDetails("");
                      setCollabTypes([COLLAB_TYPE_OPTIONS[0]]);
                    }}
                    className="mt-6 inline-flex h-10 items-center justify-center rounded-full border border-[#121F18]/[0.12] px-5 text-[13px] font-semibold text-[#53635A] transition-colors hover:border-[#1B4332] hover:text-[#1B4332]"
                  >
                    추가 문의 남기기
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-[19px] font-extrabold tracking-[-0.03em] text-[#121F18]">
                        30초 브랜드 협업 문의
                      </h2>
                      <p className="mt-1 text-[12.5px] text-[#53635A]">
                        간단히 남겨주시면 24시간 안에 맞춤 제안서를 보내드려요
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#EEF4F0] px-2.5 py-1 font-grotesk text-[11px] font-bold text-[#1B4332]">
                      24h 회신
                    </span>
                  </div>

                  <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label
                          htmlFor="partner-brand"
                          className="block text-[12px] font-bold text-[#121F18]"
                        >
                          브랜드 / 회사명 <span className="text-[#B84A32]">*</span>
                        </label>
                        <input
                          id="partner-brand"
                          data-testid="partner-brand-input"
                          type="text"
                          required
                          value={brandName}
                          onChange={(e) => setBrandName(e.target.value)}
                          placeholder="브랜드 / 회사명"
                          className="h-11 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="partner-contact"
                          className="block text-[12px] font-bold text-[#121F18]"
                        >
                          담당자 성함 · 연락처 <span className="text-[#B84A32]">*</span>
                        </label>
                        <input
                          id="partner-contact"
                          data-testid="partner-contact-input"
                          type="text"
                          required
                          value={contactInfo}
                          onChange={(e) => setContactInfo(e.target.value)}
                          placeholder="성함 / 연락처 또는 이메일"
                          className="h-11 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-[12px] font-bold text-[#121F18]">
                        희망 협업 유형
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {COLLAB_TYPE_OPTIONS.map((label) => {
                          const active = collabTypes.includes(label);
                          return (
                            <button
                              key={label}
                              type="button"
                              data-testid={`partner-type-${label}`}
                              aria-pressed={active}
                              onClick={() => toggleType(label)}
                              className={`rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                                active
                                  ? "border-[#1B4332] bg-[#1B4332] text-[#FAFBF9]"
                                  : "border-[#121F18]/[0.10] bg-[#FAFBF9] text-[#53635A] hover:border-[#1B4332]/40 hover:text-[#121F18]"
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="partner-details"
                        className="block text-[12px] font-bold text-[#121F18]"
                      >
                        예상 일정 · 규모 · 요청 사항
                      </label>
                      <textarea
                        id="partner-details"
                        data-testid="partner-details-input"
                        rows={4}
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        placeholder="예상 일정 · 규모 · 원하시는 협업 방향을 자유롭게 적어 주세요"
                        className="w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 py-3 text-[13px] leading-relaxed text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                      />
                    </div>

                    {errorMsg && (
                      <p className="rounded-[12px] border border-[#B84A32]/20 bg-[#FDF2EF] px-3.5 py-2.5 text-[12px] font-medium text-[#B84A32]">
                        {errorMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      data-testid="partner-submit-btn"
                      disabled={submitting}
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] text-[14.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] active:scale-[0.99] disabled:opacity-60"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>{submitting ? "전송 중..." : "협업 제안서 요청하기"}</span>
                    </button>

                    <p className="text-center text-[11.5px] text-[#7C8C83]">
                      제출 내용은 백투로우 협업 검토 외 다른 용도로 사용되지 않습니다.
                    </p>
                  </form>
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
