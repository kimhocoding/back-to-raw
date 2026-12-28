"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";
import { useApp } from "@/lib/store";

const COLLAB_TYPE_OPTIONS = [
  "제품 체험 · 시착회",
  "브랜드 팝업 · 클래스",
  "커뮤니티 · 크루 후원",
  "행사 운영 OS 도입",
  "장기 캠페인 · 기타 협업",
] as const;

const VALUE_CARDS = [
  {
    kicker: "01 · INVITE & RSVP",
    title: "전용 초대장 & 카카오 1초 접수",
    desc: "인스타 광고·스토리에서 이탈 없이 5초 신청 완료. 확정·리마인더 알림톡 자동 발송.",
  },
  {
    kicker: "02 · ON-SITE CHECK-IN",
    title: "스태프 바코드 스캔 체크인",
    desc: "전용 스태프 링크로 현장 대기 줄 없이 1초 출석 처리. 노쇼·출석 실시간 집계.",
  },
  {
    kicker: "03 · CREW MATCHING",
    title: "전국 웰니스 · 러닝 크루 연결",
    desc: "서울·부산·제주 등 타깃 지역 활성 크루 호스트와 체험 세션·팝업을 바로 매칭합니다.",
  },
  {
    kicker: "04 · REPORT & UGC",
    title: "출석·성별·연령 리포트 & 포토 앨범",
    desc: "종료 즉시 출석률·성별·연령 분포·참가자 후기와 고화질 현장 사진 리포트 제공.",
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
      <div className="mx-auto max-w-[1140px] px-4 pb-24 pt-10 sm:px-7 sm:pt-14">
        <div className="mb-6">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#53635A] transition-colors hover:text-[#121F18]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            요금제로 돌아가기
          </Link>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* LEFT: VALUE PROPOSITION (7 cols) */}
          <div className="space-y-7 lg:col-span-7">
            <div>
              <span className="inline-flex items-center rounded-full bg-[#EEF4F0] px-3.5 py-1.5 font-jakarta text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#1B4332]">
                FOR WELLNESS &amp; ACTIVE BRANDS
              </span>

              <h1 className="mt-4 font-display text-[30px] font-extrabold leading-[1.2] tracking-[-0.04em] text-[#121F18] break-keep sm:text-[40px]">
                대행사 없이 가장 빠르고 감도 높은
                <br />
                브랜드 팝업 · 체험 세션을 여세요
              </h1>

              <p className="mt-4 text-[14.5px] leading-[1.7] text-[#53635A] break-keep sm:text-[15.5px]">
                러닝화·애슬레저·웰니스 음료·공간 브랜드의 오프라인 행사를 초대장, 카카오 1초 접수, 바코드 체크인, 결과 리포트, 전국 크루 매칭까지 백투로우 OS 하나로 완결합니다.
              </p>
            </div>

            {/* 4 Value Cards */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {VALUE_CARDS.map((card) => (
                <div
                  key={card.kicker}
                  className="rounded-[20px] border border-[#121F18]/[0.08] bg-white p-5 shadow-[0_12px_28px_-22px_rgba(18,31,24,0.16)]"
                >
                  <p className="font-jakarta text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#1B4332]">
                    {card.kicker}
                  </p>
                  <h2 className="mt-2 font-display text-[16px] font-extrabold text-[#121F18] break-keep">
                    {card.title}
                  </h2>
                  <p className="mt-1.5 text-[12.5px] leading-[1.6] text-[#53635A] break-keep">
                    {card.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* Dark Deep Pine Trust Strip */}
            <div className="grid grid-cols-1 gap-4 rounded-[22px] bg-[#122D21] px-6 py-5 text-[#FAFBF9] shadow-[0_18px_42px_-24px_rgba(18,31,24,0.45)] sm:grid-cols-3">
              <div>
                <p className="font-display text-[22px] font-extrabold tracking-[-0.03em]">
                  1회 ~ 정기
                </p>
                <p className="mt-0.5 text-[11.5px] text-[#B5CFC0]">
                  팝업·체험·캠페인 맞춤 패키지
                </p>
              </div>
              <div>
                <p className="font-display text-[22px] font-extrabold tracking-[-0.03em] tabular-nums">
                  90%+ 현장 출석률
                </p>
                <p className="mt-0.5 text-[11.5px] text-[#B5CFC0]">
                  알림톡 리마인더 기반 현장 출석
                </p>
              </div>
              <div>
                <p className="font-display text-[22px] font-extrabold tracking-[-0.03em]">
                  24시간 이내 회신
                </p>
                <p className="mt-0.5 text-[11.5px] text-[#B5CFC0]">
                  전담 담당자 제안서 및 견적 회신
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT: 30-SEC PARTNER INQUIRY FORM (5 cols) */}
          <div className="lg:col-span-5">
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
                  <h2 className="font-display text-[20px] font-extrabold tracking-[-0.03em] text-[#121F18]">
                    브랜드 협업 · 팝업 문의
                  </h2>
                  <p className="mt-1 text-[12.5px] text-[#53635A]">
                    간단한 내용만 남겨주시면 24시간 안에 맞춤 제안을 드립니다.
                  </p>

                  <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="partner-brand"
                        className="block text-[12.5px] font-bold text-[#121F18]"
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
                        placeholder="예: 러닝·애슬레저·웰니스 음료·공간 브랜드"
                        className="h-11 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="partner-contact"
                        className="block text-[12.5px] font-bold text-[#121F18]"
                      >
                        담당자 성함 및 연락처 <span className="text-[#B84A32]">*</span>
                      </label>
                      <input
                        id="partner-contact"
                        data-testid="partner-contact-input"
                        type="text"
                        required
                        value={contactInfo}
                        onChange={(e) => setContactInfo(e.target.value)}
                        placeholder="성함 / 010-0000-0000 또는 이메일"
                        className="h-11 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3.5 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
                      />
                    </div>

                    <div className="space-y-2">
                      <span className="block text-[12.5px] font-bold text-[#121F18]">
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

                    <div className="space-y-1.5">
                      <label
                        htmlFor="partner-details"
                        className="block text-[12.5px] font-bold text-[#121F18]"
                      >
                        예상 일정 · 규모 · 요청 사항
                      </label>
                      <textarea
                        id="partner-details"
                        data-testid="partner-details-input"
                        rows={4}
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        placeholder="예: 1월 중 성수동 50명 규모 브랜드 체험 세션, 크루 매칭 및 결과 리포트 희망"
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
