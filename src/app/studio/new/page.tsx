"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck, Lock, Image as ImageIcon, Upload, Loader2 } from "lucide-react";
import { useApp } from "@/lib/store";
import {
  DEFAULT_WAIVER_TEXT,
  PricingType,
  SPORT_META_CONFIG,
  SessionType,
  SportCategory,
} from "@/lib/types";
import { formatPriceLabel } from "@/lib/format";

const POSTER_PRESETS: Array<{ label: string; url: string; sport: SportCategory }> = [
  { label: "한강 러닝", url: "/posters/run-club.jpg", sport: "running" },
  { label: "카본 시착", url: "/posters/shoe-trial.jpg", sport: "running" },
  { label: "트레일 능선", url: "/posters/trail-run.jpg", sport: "trail" },
  { label: "하이킹 숲길", url: "/posters/hiking.jpg", sport: "hiking" },
  { label: "HYROX", url: "/posters/hyrox.jpg", sport: "hyrox" },
  { label: "리커버리", url: "/posters/wellness.jpg", sport: "wellness" },
];

export default function NewSessionPage() {
  const router = useRouter();
  const {
    isLiveMode,
    isAuthenticated,
    openAuthModal,
    myHostProfile,
    createSession,
    uploadPoster,
  } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);

  const defaultStart = () => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    d.setHours(19, 30, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}`;
  };

  const [sportCategory, setSportCategory] = useState<SportCategory>("running");
  const [sessionType, setSessionType] = useState<SessionType>("influencer");
  const [pricingType, setPricingType] = useState<PricingType>("deposit");
  const [priceKrw, setPriceKrw] = useState(10000);
  const [posterUrl, setPosterUrl] = useState("/posters/run-club.jpg");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [region, setRegion] = useState("서울·한강");
  const [locationName, setLocationName] = useState("");
  const [startsAtLocal, setStartsAtLocal] = useState(defaultStart);
  const [durationMin, setDurationMin] = useState(90);
  const [capacity, setCapacity] = useState(16);
  const [paceGroupsText, setPaceGroupsText] = useState("4:30/km, 5:00/km, 5:30/km");
  const [distanceKm, setDistanceKm] = useState("8");
  const [elevationGainM, setElevationGainM] = useState("500");
  const [difficulty, setDifficulty] = useState<"입문" | "초중급" | "중급" | "상급">("초중급");
  const [intensity, setIntensity] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [brandName, setBrandName] = useState("");
  const [featuredProduct, setFeaturedProduct] = useState("");
  const [customQuestionLabel, setCustomQuestionLabel] = useState(
    "목표 페이스 또는 운동 경험을 간단히 적어주세요"
  );
  const [bankAccountNotice, setBankAccountNotice] = useState(
    myHostProfile?.bankInfo || "토스뱅크 1000-0000-0000 (예금주: 호스트명)"
  );
  const [openchatUrl, setOpenchatUrl] = useState("https://open.kakao.com/o/gBackToRaw");
  const [exactMeetingNote, setExactMeetingNote] = useState("");

  const handleSportChange = (next: SportCategory) => {
    setSportCategory(next);
    const match = POSTER_PRESETS.find((p) => p.sport === next);
    if (match) setPosterUrl(match.url);
    if (next === "hiking") {
      setPaceGroupsText("입문 산행 그룹, 중급 템포 그룹");
    } else if (next === "hyrox") {
      setPaceGroupsText("솔로 오픈, 더블스 2인 로테이션, 입문 스케일링");
    } else if (next === "wellness") {
      setPaceGroupsText("러너 리커버리, 전신 모빌리티");
    } else {
      setPaceGroupsText("4:30/km, 5:00/km, 5:30/km, 6:00/km");
    }
  };

  const handleSessionTypeChange = (next: SessionType) => {
    setSessionType(next);
    if (next === "brand_trial") {
      setPricingType("sponsor");
      setPosterUrl("/posters/shoe-trial.jpg");
      setCustomQuestionLabel("발 사이즈(mm) & 평소 주력 러닝화를 적어주세요");
    } else if (next === "paid_class") {
      setPricingType("paid");
      setPriceKrw(35000);
    } else if (next === "crew_regular") {
      setPricingType("deposit");
      setPriceKrw(5000);
    }
  };

  const handlePosterFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPoster(true);
    try {
      const uploadedUrl = await uploadPoster(file);
      if (uploadedUrl) {
        setPosterUrl(uploadedUrl);
      }
    } finally {
      setUploadingPoster(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLiveMode && !isAuthenticated) {
      openAuthModal("세션을 개설하려면 먼저 로그인해 주세요.");
      return;
    }
    if (!title.trim() || !locationName.trim()) return;

    const paceGroups = paceGroupsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const created = await createSession({
        title: title.trim(),
        subtitle:
          subtitle.trim() ||
          `${SPORT_META_CONFIG[sportCategory].label} · ${region} 액티브 세션`,
        description:
          description.trim() ||
          "Back to Raw와 함께 원초적 에너지를 되찾는 실전 세션입니다.",
        posterUrl,
        sportCategory,
        sessionType,
        pricingType,
        priceKrw: pricingType === "free" || pricingType === "sponsor" ? 0 : priceKrw,
        bankAccountNotice,
        refundPolicy:
          pricingType === "deposit"
            ? "현장 체크인 시 보증금 100% 환급 · 노쇼 환급 불가"
            : "세션 시작 24시간 전까지 100% 환불 / 이후 환불 불가",
        region: region.trim() || "서울",
        locationName: locationName.trim(),
        startsAt: new Date(startsAtLocal).toISOString(),
        durationMin,
        capacity,
        allowWaitlist: true,
        waiverText: DEFAULT_WAIVER_TEXT,
        sportMeta: {
          paceGroups,
          distanceKm:
            sportCategory === "running" || sportCategory === "trail"
              ? Number(distanceKm) || undefined
              : undefined,
          elevationGainM:
            sportCategory === "trail" || sportCategory === "hiking"
              ? Number(elevationGainM) || undefined
              : undefined,
          difficulty:
            sportCategory === "trail" || sportCategory === "hiking"
              ? difficulty
              : undefined,
          environment:
            sportCategory === "hyrox" || sportCategory === "wellness" ? "실내" : "실외",
          intensity:
            sportCategory === "hyrox" || sportCategory === "wellness"
              ? intensity
              : undefined,
          brandName: sessionType === "brand_trial" ? brandName || "BRAND PARTNER" : undefined,
          featuredProduct:
            sessionType === "brand_trial" ? featuredProduct || "신상 기어 시착" : undefined,
          collectShoeSize: sessionType === "brand_trial",
        },
        customQuestionLabel: customQuestionLabel.trim() || undefined,
        openchatUrl: openchatUrl.trim(),
        exactMeetingNote:
          exactMeetingNote.trim() || `${locationName.trim()} 정문 앞 15분 전 집결`,
      });

      if (created) {
        router.push(`/studio/sessions/${created.id}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-black/[0.08] bg-[#FAFAFA] px-3.5 py-2.5 text-[13px] text-[#131517] placeholder:text-[#959AA1] outline-none transition focus:border-black/25 focus:bg-white";

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
      <div className="mb-5 flex items-center gap-3">
        <Link
          href="/studio"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#131517] hover:bg-black/[0.1]"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-[12px] text-[#696D73]">
            {myHostProfile?.name ?? "신규 호스트"} 캘린더 · 월 0원
          </p>
          <h1 className="text-[20px] font-semibold tracking-tight text-[#131517]">
            새 세션 만들기
          </h1>
        </div>
      </div>

      {/* EXACT LUMA CREATE EVENT 2-COL (Left 5: 1:1 Poster Picker | Right 7: Borderless Title + Soft Option Cards) */}
      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
        {/* Left Sticky 1:1 Cover Picker */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-20 space-y-4">
            <div className="overflow-hidden rounded-[22px] border border-black/[0.07] bg-white shadow-[0_12px_32px_-16px_rgba(0,0,0,0.16)]">
              <div className="relative aspect-square w-full bg-[#F3F4F6]">
                <img src={posterUrl} alt="세션 커버" className="h-full w-full object-cover" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                  <span className="rounded-full bg-white/92 px-3 py-1 text-[11px] font-medium text-[#131517] backdrop-blur">
                    {SPORT_META_CONFIG[sportCategory].label} ·{" "}
                    {formatPriceLabel(pricingType, priceKrw)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-black/[0.06] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#696D73]">
                  <ImageIcon className="h-3.5 w-3.5" /> 커버 이미지 선택
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-black/[0.05] px-2.5 py-1 text-[11px] font-medium text-[#131517] transition hover:bg-black/[0.1]">
                  {uploadingPoster ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Upload className="h-3 w-3" />
                  )}
                  {uploadingPoster ? "업로드 중..." : "내 사진 업로드"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handlePosterFileChange}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {POSTER_PRESETS.map((p) => (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => setPosterUrl(p.url)}
                    className={`relative aspect-square overflow-hidden rounded-xl border-2 transition ${
                      posterUrl === p.url
                        ? "border-[#131517]"
                        : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img src={p.url} alt={p.label} className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-[10px] font-medium text-white">
                      {p.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Luma Clean Event Builder */}
        <div className="lg:col-span-7 space-y-5">
          {/* Sport & Session Type Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(SPORT_META_CONFIG) as SportCategory[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSportChange(key)}
                className={`rounded-full px-3 py-1 text-[12px] font-medium transition ${
                  sportCategory === key
                    ? "bg-[#131517] text-white"
                    : "border border-black/[0.07] bg-white text-[#696D73] hover:text-[#131517]"
                }`}
              >
                {SPORT_META_CONFIG[key].label}
              </button>
            ))}
          </div>

          {/* Big Borderless Luma Title Input */}
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 space-y-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="세션 이름 (예: 성수 서울숲 새벽 6K 템포런)"
              className="w-full bg-transparent text-[24px] font-semibold tracking-[-0.025em] text-[#131517] placeholder:text-[#C0C4CA] outline-none"
            />
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="한 줄 요약 (예: 페이스별 3그룹 · 출석 시 보증금 전액 환급)"
              className="w-full bg-transparent text-[14px] text-[#696D73] placeholder:text-[#B0B4BA] outline-none"
            />
          </div>

          {/* Date, Time & Location Card */}
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                  시작 일시 *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={startsAtLocal}
                  onChange={(e) => setStartsAtLocal(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                    소요(분)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={480}
                    value={durationMin}
                    onChange={(e) => setDurationMin(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                    정원(명)
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={200}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                  지역
                </label>
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                  집결지명 *
                </label>
                <input
                  type="text"
                  required
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="예: 서울숲역 3번 출구 광장"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                세션 소개
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="진행 순서, 분위기, 준비물 등을 적어주세요."
                className={inputCls}
              />
            </div>
          </div>

          {/* Event Options (Luma Style) */}
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 space-y-4">
            <p className="text-[13px] font-semibold text-[#131517]">세션 옵션</p>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(
                [
                  { id: "influencer", label: "인플루언서" },
                  { id: "crew_regular", label: "크루 정기" },
                  { id: "paid_class", label: "유료 클래스" },
                  { id: "brand_trial", label: "브랜드 시착" },
                ] as Array<{ id: SessionType; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSessionTypeChange(t.id)}
                  className={`rounded-xl py-2 text-[12px] font-medium transition ${
                    sessionType === t.id
                      ? "bg-[#131517] text-white"
                      : "bg-black/[0.04] text-[#474B52] hover:bg-black/[0.08]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(
                [
                  { id: "free", label: "무료" },
                  { id: "deposit", label: "보증금" },
                  { id: "paid", label: "유료" },
                  { id: "sponsor", label: "브랜드 무료" },
                ] as Array<{ id: PricingType; label: string }>
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPricingType(p.id)}
                  className={`rounded-xl py-2 text-[12px] font-medium transition ${
                    pricingType === p.id
                      ? "bg-[#131517] text-white"
                      : "bg-black/[0.04] text-[#474B52]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {(pricingType === "deposit" || pricingType === "paid") && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                    금액 (원)
                  </label>
                  <input
                    type="number"
                    step={1000}
                    value={priceKrw}
                    onChange={(e) => setPriceKrw(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                    직결 송금 계좌 (수수료 0%)
                  </label>
                  <input
                    type="text"
                    value={bankAccountNotice}
                    onChange={(e) => setBankAccountNotice(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                선택 옵션 (쉼표로 구분 · 페이스 그룹/레벨 등)
              </label>
              <input
                type="text"
                value={paceGroupsText}
                onChange={(e) => setPaceGroupsText(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {(sportCategory === "running" || sportCategory === "trail") && (
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                    목표 거리 (km)
                  </label>
                  <input
                    type="number"
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(e.target.value)}
                    className={inputCls}
                  />
                </div>
              )}
              {(sportCategory === "trail" || sportCategory === "hiking") && (
                <>
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                      획득 고도 (m)
                    </label>
                    <input
                      type="number"
                      value={elevationGainM}
                      onChange={(e) => setElevationGainM(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                      산행 난이도
                    </label>
                    <select
                      value={difficulty}
                      onChange={(e) =>
                        setDifficulty(e.target.value as "입문" | "초중급" | "중급" | "상급")
                      }
                      className={inputCls}
                    >
                      <option value="입문">입문</option>
                      <option value="초중급">초중급</option>
                      <option value="중급">중급</option>
                      <option value="상급">상급</option>
                    </select>
                  </div>
                </>
              )}
              {(sportCategory === "hyrox" || sportCategory === "wellness") && (
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                    운동 강도 ({intensity}/5)
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={intensity}
                    onChange={(e) => setIntensity(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                    className="w-full accent-[#131517]"
                  />
                </div>
              )}
              {sessionType === "brand_trial" && (
                <>
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                      스폰서 브랜드명
                    </label>
                    <input
                      type="text"
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      placeholder="예: ASICS / ON"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                      시착 제품명
                    </label>
                    <input
                      type="text"
                      value={featuredProduct}
                      onChange={(e) => setFeaturedProduct(e.target.value)}
                      placeholder="예: Superblast 3"
                      className={inputCls}
                    />
                  </div>
                </>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                신청 시 추가 질문
              </label>
              <input
                type="text"
                value={customQuestionLabel}
                onChange={(e) => setCustomQuestionLabel(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="rounded-xl bg-[#F7F8F9] p-4 space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#131517]">
                <Lock className="h-3.5 w-3.5 text-[#696D73]" /> 확정자에게만 자동 공개
              </p>
              <input
                type="url"
                value={openchatUrl}
                onChange={(e) => setOpenchatUrl(e.target.value)}
                placeholder="카카오 오픈채팅 링크"
                className="w-full rounded-xl border border-black/[0.08] bg-white px-3.5 py-2 text-[13px] outline-none"
              />
              <input
                type="text"
                value={exactMeetingNote}
                onChange={(e) => setExactMeetingNote(e.target.value)}
                placeholder="상세 집결 안내"
                className="w-full rounded-xl border border-black/[0.08] bg-white px-3.5 py-2 text-[13px] outline-none"
              />
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 px-3.5 py-2.5 text-[12px] font-medium text-emerald-800">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              표준 안전 면책 동의서(Waiver)와 대기자 자동 승격이 기본 적용됩니다.
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || uploadingPoster}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#131517] py-3.5 text-[15px] font-medium text-white shadow-sm transition hover:bg-[#2C2F33] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? "세션 오픈 중..." : "세션 만들기"}
          </button>
        </div>
      </form>
    </div>
  );
}
