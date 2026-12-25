"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ChevronDown, Loader2 } from "lucide-react";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";
import { useApp } from "@/lib/store";
import { normalizeKrPhone } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

type GenderValue = "" | "male" | "female";

const AGE_RANGE_OPTIONS = [
  "10대",
  "20대",
  "30대",
  "40대",
  "50대",
  "60대 이상",
] as const;

const DRAFT_STORAGE_KEY = "btr_onboarding_draft";

interface OnboardingDraft {
  name?: string;
  phone1?: string;
  phone2?: string;
  phone3?: string;
  gender?: GenderValue;
  birthYear?: string;
  ageRange?: string;
  email?: string;
}

function readOnboardingDraft(): OnboardingDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OnboardingDraft) : null;
  } catch {
    return null;
  }
}

function deriveAgeRangeFromBirthYear(yearStr: string): string {
  const year = Number(yearStr);
  if (!Number.isFinite(year) || year < 1900) return "";
  const age = new Date().getFullYear() - year;
  if (age < 20) return "10대";
  if (age < 30) return "20대";
  if (age < 40) return "30대";
  if (age < 50) return "40대";
  if (age < 60) return "50대";
  return "60대 이상";
}

function splitPhoneParts(raw: string): [string, string, string] | null {
  let digits = raw.replace(/[^\d]/g, "");
  if (!digits) return null;
  if (digits.startsWith("8210")) digits = `0${digits.slice(2)}`;
  else if (digits.startsWith("8201")) digits = digits.slice(2);
  else if (digits.startsWith("821") && (digits.length === 11 || digits.length === 12)) {
    digits = `0${digits.slice(2)}`;
  }
  if (digits.length >= 11) {
    return [digits.slice(0, 3), digits.slice(3, 7), digits.slice(7, 11)];
  }
  if (digits.length === 10) {
    return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 10)];
  }
  return null;
}

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const hasNextParam = Boolean(rawNext);
  const nextPath =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/";
  const isPreview = searchParams.get("preview") === "1";

  const {
    isLiveMode,
    isAuthenticated,
    hydrated,
    currentUser,
    updateMyProfile,
    signInWithOAuth,
    quickSignIn,
  } = useApp();

  const [savedDraft] = useState<OnboardingDraft | null>(() => readOnboardingDraft());
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [phone1Draft, setPhone1Draft] = useState<string | null>(null);
  const [phone2Draft, setPhone2Draft] = useState<string | null>(null);
  const [phone3Draft, setPhone3Draft] = useState<string | null>(null);
  const [genderDraft, setGenderDraft] = useState<GenderValue | null>(null);
  const [birthYearDraft, setBirthYearDraft] = useState<string | null>(null);
  const [ageRangeDraft, setAgeRangeDraft] = useState<string | null>(null);
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const phone2Ref = useRef<HTMLInputElement>(null);
  const phone3Ref = useRef<HTMLInputElement>(null);

  const canPrefill = hydrated && isAuthenticated;
  const authDisplayName = (() => {
    const d = (currentUser.displayName || "").trim();
    return d && d !== "게스트" && d !== "러너" ? d : "";
  })();
  const authPhoneParts = useMemo(
    () =>
      currentUser.emergencyContact?.trim()
        ? splitPhoneParts(currentUser.emergencyContact)
        : null,
    [currentUser.emergencyContact]
  );

  const name =
    nameDraft ?? (canPrefill ? savedDraft?.name || authDisplayName : "");
  const phone1 =
    phone1Draft ?? (canPrefill ? savedDraft?.phone1 || authPhoneParts?.[0] || "" : "");
  const phone2 =
    phone2Draft ?? (canPrefill ? savedDraft?.phone2 || authPhoneParts?.[1] || "" : "");
  const phone3 =
    phone3Draft ?? (canPrefill ? savedDraft?.phone3 || authPhoneParts?.[2] || "" : "");
  const gender: GenderValue =
    genderDraft ?? (canPrefill ? savedDraft?.gender || "" : "");
  const birthYear =
    birthYearDraft ?? (canPrefill ? savedDraft?.birthYear || "" : "");
  const ageRange =
    ageRangeDraft ?? (canPrefill ? savedDraft?.ageRange || "" : "");
  const email =
    emailDraft ?? (canPrefill ? savedDraft?.email || currentUser.email?.trim() || "" : "");

  const setName = (v: string) => setNameDraft(v);
  const setPhone1 = (v: string) => setPhone1Draft(v);
  const setPhone2 = (v: string) => setPhone2Draft(v);
  const setPhone3 = (v: string) => setPhone3Draft(v);
  const setGender = (v: GenderValue) => setGenderDraft(v);
  const setBirthYear = (v: string) => setBirthYearDraft(v);
  const setAgeRange = (v: string) => setAgeRangeDraft(v);
  const setEmail = (v: string) => setEmailDraft(v);

  const birthYearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = 2012; y >= 1940; y -= 1) {
      years.push(y);
    }
    return years;
  }, []);

  // Redirect already-onboarded authenticated users when next param is provided (unless preview=1)
  useEffect(() => {
    if (
      hydrated &&
      isAuthenticated &&
      currentUser.emergencyContact?.trim() &&
      hasNextParam &&
      !isPreview
    ) {
      router.replace(nextPath);
    }
  }, [
    hydrated,
    isAuthenticated,
    currentUser.emergencyContact,
    hasNextParam,
    isPreview,
    nextPath,
    router,
  ]);

  const handlePhonePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    const parts = splitPhoneParts(pasted);
    if (!parts) return;
    e.preventDefault();
    setPhone1(parts[0]);
    setPhone2(parts[1]);
    setPhone3(parts[2]);
    phone3Ref.current?.focus();
  };

  const handlePhone1Change = (val: string) => {
    const digits = val.replace(/[^\d]/g, "");
    if (digits.length >= 10) {
      const parts = splitPhoneParts(digits);
      if (parts) {
        setPhone1(parts[0]);
        setPhone2(parts[1]);
        setPhone3(parts[2]);
        phone3Ref.current?.focus();
        return;
      }
    }
    const next = digits.slice(0, 3);
    setPhone1(next);
    if (next.length === 3) {
      phone2Ref.current?.focus();
    }
  };

  const handlePhone2Change = (val: string) => {
    const digits = val.replace(/[^\d]/g, "").slice(0, 4);
    setPhone2(digits);
    if (digits.length === 4) {
      phone3Ref.current?.focus();
    }
  };

  const handlePhone3Change = (val: string) => {
    const digits = val.replace(/[^\d]/g, "").slice(0, 4);
    setPhone3(digits);
  };

  const handleBirthYearChange = (val: string) => {
    setBirthYear(val);
    const derived = deriveAgeRangeFromBirthYear(val);
    if (derived) {
      setAgeRange(derived);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg("이름을 입력해 주세요.");
      return;
    }

    const rawPhone = `${phone1}${phone2}${phone3}`;
    const normalizedPhone = normalizeKrPhone(rawPhone);
    if (!/^01[016789]-\d{3,4}-\d{4}$/.test(normalizedPhone)) {
      setErrorMsg("올바른 휴대전화번호(예: 010-1234-5678)를 입력해 주세요.");
      return;
    }

    if (!gender) {
      setErrorMsg("성별을 선택해 주세요.");
      return;
    }

    if (!birthYear) {
      setErrorMsg("출생 연도를 선택해 주세요.");
      return;
    }

    if (!ageRange) {
      setErrorMsg("연령대를 선택해 주세요.");
      return;
    }

    if (!agreeTerms || !agreePrivacy) {
      setErrorMsg("필수 약관 2건에 모두 동의해 주세요.");
      return;
    }

    setSubmitting(true);
    try {
      // Unauthenticated user on /onboarding
      if (!isAuthenticated) {
        if (!isLiveMode) {
          quickSignIn(
            trimmedName,
            email.trim() || "demo@backtoraw.kr",
            normalizedPhone
          );
          router.replace(nextPath);
          return;
        }

        try {
          sessionStorage.setItem(
            DRAFT_STORAGE_KEY,
            JSON.stringify({
              name: trimmedName,
              phone1,
              phone2,
              phone3,
              gender,
              birthYear,
              ageRange,
              email: email.trim(),
            })
          );
        } catch {
          // ignore storage errors
        }

        const oauthNext = `/onboarding?next=${encodeURIComponent(nextPath)}`;
        const res = await signInWithOAuth("kakao", oauthNext);
        if (!res.ok) {
          setErrorMsg(res.message || "카카오 로그인 연결에 실패했습니다.");
        }
        return;
      }

      // Authenticated user: persist to profiles + auth user_metadata (no DB migration required)
      await updateMyProfile({
        displayName: trimmedName,
        emergencyContact: normalizedPhone,
      });

      if (isLiveMode) {
        const supabase = createClient();
        if (supabase) {
          await supabase.auth
            .updateUser({
              data: {
                display_name: trimmedName,
                gender,
                birth_year: birthYear,
                age_range: ageRange,
                onboarding_completed: true,
              },
            })
            .catch(() => {
              // metadata sync is best-effort and must not block navigation
            });
        }
      }

      try {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }

      router.replace(nextPath);
    } finally {
      setSubmitting(false);
    }
  };

  const inputBaseCls =
    "h-11 w-full rounded-[12px] border border-[#121F18]/[0.10] bg-white px-3.5 text-[14px] text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20";

  return (
    <div className="relative overflow-hidden bg-[#FAFBF9]">
      {/* Subtle Deep Pine Ambient Glow Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute -right-24 -top-24 h-[460px] w-[460px] rounded-full opacity-55 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(27,67,50,0.08) 0%, rgba(250,251,249,0) 70%)",
          }}
        />
        <div
          className="absolute -bottom-28 -left-24 h-[420px] w-[420px] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(27,67,50,0.07) 0%, rgba(250,251,249,0) 70%)",
          }}
        />
      </div>

      <div className="relative mx-auto flex min-h-[calc(100dvh-64px)] max-w-[500px] flex-col justify-center px-4 py-8 sm:py-12">
        <section
          data-testid="onboarding-card"
          className="rounded-[26px] border border-[#121F18]/[0.08] bg-white px-5 py-7 shadow-[0_24px_60px_-28px_rgba(18,31,24,0.14)] sm:px-8 sm:py-9"
        >
          {/* Card Header */}
          <div className="text-center">
            <div className="flex justify-center">
              <RawPebbleCharacter variant="default" size={50} interactive />
            </div>

            <span className="mt-2 inline-flex items-center rounded-full bg-[#EEF4F0] px-3 py-1 text-[11px] font-extrabold text-[#1B4332]">
              회원가입
            </span>

            <h1 className="mt-3 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#121F18] break-keep sm:text-[24px]">
              회원가입 · 필수 회원정보 입력
            </h1>

            <p className="mt-2 text-[12.5px] leading-[1.6] text-[#53635A] break-keep">
              오프라인 웰니스 세션 참여 신청, 알림톡 안내 및 안전한 현장 운영을 위해
              <br className="hidden sm:inline" /> 아래 필수 회원정보를 입력해 주세요.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {/* Section 1: Required Member Info */}
            <div className="space-y-4 rounded-[18px] border border-[#121F18]/[0.09] bg-[#FAFBF9] p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-extrabold text-[#121F18]">
                  필수 회원정보
                </h2>
                <span className="rounded-full bg-[#1B4332] px-2.5 py-0.5 text-[10.5px] font-bold text-[#FAFBF9]">
                  필수
                </span>
              </div>

              {/* Name */}
              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-name"
                  className="block text-[12.5px] font-bold text-[#121F18]"
                >
                  이름 <span className="text-[#B84A32]">*</span>
                </label>
                <input
                  id="onboarding-name"
                  data-testid="onboarding-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputBaseCls}
                />
              </div>

              {/* Split 3-Part Phone Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-phone-1"
                  className="block text-[12.5px] font-bold text-[#121F18]"
                >
                  연락처 (휴대전화번호) <span className="text-[#B84A32]">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="onboarding-phone-1"
                    data-testid="onboarding-phone-1"
                    type="tel"
                    inputMode="numeric"
                    maxLength={3}
                    aria-label="휴대전화번호 앞자리"
                    value={phone1}
                    onChange={(e) => handlePhone1Change(e.target.value)}
                    onPaste={handlePhonePaste}
                    className={`${inputBaseCls} text-center font-grotesk tabular-nums`}
                  />
                  <span className="text-[13px] font-medium text-[#7C8C83]">-</span>
                  <input
                    ref={phone2Ref}
                    data-testid="onboarding-phone-2"
                    type="tel"
                    inputMode="numeric"
                    maxLength={4}
                    aria-label="휴대전화번호 중간자리"
                    value={phone2}
                    onChange={(e) => handlePhone2Change(e.target.value)}
                    onPaste={handlePhonePaste}
                    className={`${inputBaseCls} text-center font-grotesk tabular-nums`}
                  />
                  <span className="text-[13px] font-medium text-[#7C8C83]">-</span>
                  <input
                    ref={phone3Ref}
                    data-testid="onboarding-phone-3"
                    type="tel"
                    inputMode="numeric"
                    maxLength={4}
                    aria-label="휴대전화번호 끝자리"
                    value={phone3}
                    onChange={(e) => handlePhone3Change(e.target.value)}
                    onPaste={handlePhonePaste}
                    className={`${inputBaseCls} text-center font-grotesk tabular-nums`}
                  />
                </div>
                <p className="text-[11.5px] leading-[1.5] text-[#7C8C83] break-keep">
                  예약 확정·시작 전 리마인더·현장 긴급 공지 알림톡 발송 및 현장 출석 확인에 필수 사용됩니다.
                </p>
              </div>

              {/* Gender */}
              <div className="space-y-1.5">
                <span className="block text-[12.5px] font-bold text-[#121F18]">
                  성별 <span className="text-[#B84A32]">*</span>
                </span>
                <div
                  role="radiogroup"
                  aria-label="성별 선택"
                  className="grid grid-cols-2 gap-2.5"
                >
                  {(
                    [
                      { id: "male", label: "남성" },
                      { id: "female", label: "여성" },
                    ] as const
                  ).map((opt) => {
                    const selected = gender === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-testid={`onboarding-gender-${opt.id}`}
                        onClick={() => setGender(opt.id)}
                        className={`flex h-11 items-center justify-center gap-2 rounded-[12px] border text-[13.5px] font-semibold transition-colors ${
                          selected
                            ? "border-[#1B4332] bg-[#EEF4F0] text-[#1B4332]"
                            : "border-[#121F18]/[0.10] bg-white text-[#121F18] hover:border-[#1B4332]/35"
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                            selected
                              ? "border-[#1B4332] bg-white"
                              : "border-[#121F18]/25 bg-white"
                          }`}
                          aria-hidden="true"
                        >
                          {selected && (
                            <span className="h-2 w-2 rounded-full bg-[#1B4332]" />
                          )}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Birth Year & Age Range */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="onboarding-birth-year"
                      className="block text-[12.5px] font-bold text-[#121F18]"
                    >
                      출생 연도 <span className="text-[#B84A32]">*</span>
                    </label>
                    <div className="relative">
                      <select
                        id="onboarding-birth-year"
                        data-testid="onboarding-birth-year"
                        value={birthYear}
                        onChange={(e) => handleBirthYearChange(e.target.value)}
                        className={`${inputBaseCls} appearance-none pr-9 ${
                          birthYear ? "text-[#121F18]" : "text-[#7C8C83]"
                        }`}
                      >
                        <option value="">선택</option>
                        {birthYearOptions.map((y) => (
                          <option key={y} value={String(y)}>
                            {y}년
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8C83]" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="onboarding-age-range"
                      className="block text-[12.5px] font-bold text-[#121F18]"
                    >
                      연령대 <span className="text-[#B84A32]">*</span>
                    </label>
                    <div className="relative">
                      <select
                        id="onboarding-age-range"
                        data-testid="onboarding-age-range"
                        value={ageRange}
                        onChange={(e) => setAgeRange(e.target.value)}
                        className={`${inputBaseCls} appearance-none pr-9 ${
                          ageRange ? "text-[#121F18]" : "text-[#7C8C83]"
                        }`}
                      >
                        <option value="">선택</option>
                        {AGE_RANGE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8C83]" />
                    </div>
                  </div>
                </div>

                <p className="text-[11.5px] leading-[1.5] text-[#7C8C83] break-keep">
                  오프라인 웰니스 세션 참여 자격 확인(성인·연령·성별 맞춤 세션) 및 안전한 조 편성에 사용됩니다.
                </p>
              </div>
            </div>

            {/* Section 2: Optional Member Info */}
            <div className="space-y-3 rounded-[18px] border border-[#121F18]/[0.09] bg-[#FAFBF9] p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-extrabold text-[#121F18]">
                  선택 회원정보
                </h2>
                <span className="rounded-full bg-[#EEF2EF] px-2.5 py-0.5 text-[10.5px] font-bold text-[#53635A]">
                  선택
                </span>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-email"
                  className="block text-[12.5px] font-bold text-[#121F18]"
                >
                  이메일
                </label>
                <input
                  id="onboarding-email"
                  data-testid="onboarding-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputBaseCls}
                />
              </div>
            </div>

            {/* Terms Consent Box (Unchecked by Default) */}
            <div className="space-y-2.5 rounded-[16px] border border-[#121F18]/[0.08] bg-white px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <label className="flex min-w-0 cursor-pointer items-center gap-2.5 text-[12.5px] text-[#121F18]">
                  <input
                    type="checkbox"
                    data-testid="onboarding-agree-terms"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="h-4 w-4 shrink-0 rounded accent-[#1B4332]"
                  />
                  <span className="break-keep">
                    <strong className="font-bold">[필수]</strong> 서비스 이용약관 동의
                  </span>
                </label>
                <Link
                  href="/terms"
                  target="_blank"
                  className="shrink-0 text-[12px] font-medium text-[#7C8C83] underline underline-offset-2 hover:text-[#121F18]"
                >
                  보기
                </Link>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label className="flex min-w-0 cursor-pointer items-center gap-2.5 text-[12.5px] text-[#121F18]">
                  <input
                    type="checkbox"
                    data-testid="onboarding-agree-privacy"
                    checked={agreePrivacy}
                    onChange={(e) => setAgreePrivacy(e.target.checked)}
                    className="h-4 w-4 shrink-0 rounded accent-[#1B4332]"
                  />
                  <span className="break-keep">
                    <strong className="font-bold">[필수]</strong> 개인정보 수집·이용 동의
                    (이름·연락처·성별·출생연도·연령대)
                  </span>
                </label>
                <Link
                  href="/privacy"
                  target="_blank"
                  className="shrink-0 text-[12px] font-medium text-[#7C8C83] underline underline-offset-2 hover:text-[#121F18]"
                >
                  보기
                </Link>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                data-testid="onboarding-error"
                className="flex items-start gap-2 rounded-[14px] border border-[#B84A32]/20 bg-[#FDF2EF] px-3.5 py-2.5 text-[12.5px] font-medium text-[#B84A32] break-keep"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              data-testid="onboarding-submit-btn"
              disabled={submitting}
              className="flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] text-[14.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? "저장 중..." : "회원가입 완료"}</span>
            </button>

            <p className="text-center text-[11.5px] text-[#7C8C83] break-keep">
              카카오 간편로그인 시 필수 동의 항목은 자동으로 입력됩니다.
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[500px] px-4 py-16 text-center text-sm text-[#53635A]">
          회원가입 화면을 불러오는 중...
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
