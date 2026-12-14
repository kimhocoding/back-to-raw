"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Sparkles, Zap, ShieldCheck, Lock } from "lucide-react";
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
  { label: "HYROX 스튜디오", url: "/posters/hyrox.jpg", sport: "hyrox" },
  { label: "리커버리 로프트", url: "/posters/wellness.jpg", sport: "wellness" },
];

export default function NewSessionPage() {
  const router = useRouter();
  const { myHostProfile, createSession } = useApp();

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !locationName.trim()) return;

    const paceGroups = paceGroupsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const created = createSession({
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
  };

  const inputCls =
    "w-full border border-[#0A0A0A] bg-[#F6F6F2] px-3.5 py-2.5 text-sm text-[#0A0A0A] placeholder:text-[#7C7F78] outline-none focus:bg-white";

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <div className="mb-5 flex items-center gap-3 border-b border-[#0A0A0A] pb-4">
        <Link
          href="/studio"
          className="inline-flex h-9 w-9 items-center justify-center border border-[#0A0A0A] bg-white hover:bg-[#ECECE6]"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF4500]">
            30-SECOND SESSION STUDIO · ₩0
          </p>
          <h1 className="text-xl font-black tracking-tight text-[#0A0A0A]">
            새 액티브 세션 개설
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
        {/* Left Form Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* 1. Sport & Type */}
          <div className="border border-[#0A0A0A] bg-white p-5 space-y-4">
            <div>
              <label className="mb-2 block font-mono text-[10px] font-bold uppercase text-[#52544F]">
                1. 종목 선택 (종목별 맞춤 필드 자동 생성)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(SPORT_META_CONFIG) as SportCategory[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSportChange(key)}
                    className={`border border-[#0A0A0A] px-3.5 py-2 font-mono text-[11px] font-bold transition ${
                      sportCategory === key
                        ? "bg-[#0A0A0A] text-white"
                        : "bg-[#F6F6F2] text-[#0A0A0A] hover:bg-[#ECECE6]"
                    }`}
                  >
                    {SPORT_META_CONFIG[key].tag} · {SPORT_META_CONFIG[key].label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block font-mono text-[10px] font-bold uppercase text-[#52544F]">
                세션 유형
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                    className={`border border-[#0A0A0A] py-2.5 text-[12px] font-bold transition ${
                      sessionType === t.id
                        ? "bg-[#FF4500] text-white"
                        : "bg-white text-[#0A0A0A]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block font-mono text-[10px] font-bold uppercase text-[#52544F]">
                에디토리얼 포스터 선택
              </label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {POSTER_PRESETS.map((p) => (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => setPosterUrl(p.url)}
                    className={`relative aspect-[4/3] overflow-hidden border-2 transition ${
                      posterUrl === p.url
                        ? "border-[#FF4500]"
                        : "border-[#0A0A0A]/30 opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img src={p.url} alt={p.label} className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-[10px] font-bold text-white">
                      {p.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Basic Info */}
          <div className="border border-[#0A0A0A] bg-white p-5 space-y-4">
            <p className="font-mono text-[10px] font-bold uppercase text-[#52544F]">
              2. 기본 정보 & 일시·장소
            </p>
            <div>
              <label className="mb-1 block text-[12px] font-black">세션 제목 *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 성수 서울숲 새벽 6K 템포런 & 모빌리티"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-black">한 줄 요약</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="예: 5:00~6:00 페이스별 그룹 운영 · 출석 시 보증금 전액 환급"
                className={inputCls}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12px] font-black">지역 태그</label>
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-black">집결지명 *</label>
                <input
                  type="text"
                  required
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="예: 서울숲역 3번 출구 광장"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-black">시작 일시 *</label>
                <input
                  type="datetime-local"
                  required
                  value={startsAtLocal}
                  onChange={(e) => setStartsAtLocal(e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[12px] font-black">소요(분)</label>
                  <input
                    type="number"
                    min={30}
                    max={480}
                    value={durationMin}
                    onChange={(e) => setDurationMin(Number(e.target.value))}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-black">정원(명)</label>
                  <input
                    type="number"
                    min={2}
                    max={200}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-black">세션 상세 안내</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="진행 순서, 분위기, 준비물 등을 간결하게 적어주세요."
                className={inputCls}
              />
            </div>
          </div>

          {/* 3. Dynamic Sport Specs */}
          <div className="border border-[#0A0A0A] bg-white p-5 space-y-4">
            <p className="font-mono text-[10px] font-bold uppercase text-[#52544F]">
              3. 종목 특화 옵션 ({SPORT_META_CONFIG[sportCategory].tag})
            </p>
            <div>
              <label className="mb-1 block text-[12px] font-black">
                참가자 선택 옵션 (쉼표로 구분 · 페이스 그룹/레벨 등)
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
                  <label className="mb-1 block text-[12px] font-black">목표 거리 (km)</label>
                  <input
                    type="number"
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              )}
              {(sportCategory === "trail" || sportCategory === "hiking") && (
                <>
                  <div>
                    <label className="mb-1 block text-[12px] font-black">획득 고도 (m)</label>
                    <input
                      type="number"
                      value={elevationGainM}
                      onChange={(e) => setElevationGainM(e.target.value)}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-black">산행 난이도</label>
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
                  <label className="mb-1 block text-[12px] font-black">운동 강도 (1~5)</label>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={intensity}
                    onChange={(e) => setIntensity(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                    className="w-full accent-[#0A0A0A]"
                  />
                  <span className="font-mono text-xs font-black text-[#FF4500]">
                    강도 {intensity}/5
                  </span>
                </div>
              )}
              {sessionType === "brand_trial" && (
                <>
                  <div>
                    <label className="mb-1 block text-[12px] font-black">스폰서 브랜드명</label>
                    <input
                      type="text"
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      placeholder="예: ASICS / ON / 2XU"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-black">시착/체험 제품명</label>
                    <input
                      type="text"
                      value={featuredProduct}
                      onChange={(e) => setFeaturedProduct(e.target.value)}
                      placeholder="예: Superblast 3 시착화"
                      className={inputCls}
                    />
                  </div>
                </>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-black">
                신청 시 추가 질문 (발 사이즈, 목표 기록 등)
              </label>
              <input
                type="text"
                value={customQuestionLabel}
                onChange={(e) => setCustomQuestionLabel(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {/* 4. Pricing & Private Info */}
          <div className="border border-[#0A0A0A] bg-white p-5 space-y-4">
            <p className="font-mono text-[10px] font-bold uppercase text-[#52544F]">
              4. 참가비 · 확정자 전용 안내 · 자동 면책
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  { id: "free", label: "무료" },
                  { id: "deposit", label: "노쇼방지 보증금" },
                  { id: "paid", label: "유료 클래스" },
                  { id: "sponsor", label: "브랜드 스폰서(무료)" },
                ] as Array<{ id: PricingType; label: string }>
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPricingType(p.id)}
                  className={`border border-[#0A0A0A] py-2.5 text-[12px] font-bold ${
                    pricingType === p.id
                      ? "bg-[#0A0A0A] text-white"
                      : "bg-[#F6F6F2] text-[#0A0A0A]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {(pricingType === "deposit" || pricingType === "paid") && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-black">금액 (원)</label>
                  <input
                    type="number"
                    step={1000}
                    value={priceKrw}
                    onChange={(e) => setPriceKrw(Number(e.target.value))}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-black">
                    직결 송금 계좌 안내 (1단계 수수료 0%)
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

            <div className="border border-[#0A0A0A] bg-[#F6F6F2] p-4 space-y-3">
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#0A0A0A]">
                <Lock className="h-3.5 w-3.5 text-[#FF4500]" /> 확정자에게만 자동 공개되는 비밀 영역
              </p>
              <input
                type="url"
                value={openchatUrl}
                onChange={(e) => setOpenchatUrl(e.target.value)}
                placeholder="카카오 오픈채팅 링크 (https://open.kakao.com/...)"
                className="w-full border border-[#0A0A0A] bg-white px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={exactMeetingNote}
                onChange={(e) => setExactMeetingNote(e.target.value)}
                placeholder="상세 집결 안내 (예: 서울숲역 3번 출구 CU 앞 19:15까지)"
                className="w-full border border-[#0A0A0A] bg-white px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex items-center gap-2 border border-emerald-700/30 bg-emerald-50 px-3.5 py-2.5 text-[12px] font-bold text-emerald-900">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Back to Raw 표준 스포츠 안전 면책 동의서(Waiver)와 대기자 자동 승격이 기본 적용됩니다.
            </div>
          </div>
        </div>

        {/* Right Sticky Live Preview */}
        <div className="lg:col-span-4">
          <div className="sticky top-20 space-y-4">
            <div className="overflow-hidden border border-[#0A0A0A] bg-white shadow-[5px_5px_0px_#0A0A0A]">
              <div className="border-b border-[#0A0A0A] bg-[#F6F6F2] px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#52544F]">
                LIVE PREVIEW // HYBRID 1
              </div>
              <div className="relative aspect-[4/3] w-full border-b border-[#0A0A0A] bg-[#0A0A0A]">
                <img src={posterUrl} alt="미리보기" className="h-full w-full object-cover" />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <span className="bg-[#0A0A0A] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    {SPORT_META_CONFIG[sportCategory].tag}
                  </span>
                  <span className="bg-[#FF4500] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    {formatPriceLabel(pricingType, priceKrw)}
                  </span>
                </div>
              </div>
              <div className="p-4">
                <p className="font-mono text-[10px] font-bold text-[#52544F]">
                  {myHostProfile?.name ?? "신규 호스트"} · {region || "서울"}
                </p>
                <h3 className="mt-1 text-[16px] font-black leading-snug text-[#0A0A0A]">
                  {title || "여기에 세션 제목이 표시됩니다"}
                </h3>
                <p className="mt-1 text-[12px] text-[#52544F]">
                  {subtitle || "한 줄 요약이 여기에 표시됩니다"}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-[#0A0A0A]/15 pt-3 font-mono text-[11px] font-bold text-[#52544F]">
                  <span>정원 {capacity}명</span>
                  <span>{durationMin}분</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 bg-[#FF4500] py-4 font-mono text-[14px] font-bold text-white shadow-[4px_4px_0px_#0A0A0A] transition hover:bg-[#E03D00]"
            >
              <Zap className="h-4 w-4" />
              지금 바로 세션 오픈하기 →
            </button>
            <p className="flex items-center justify-center gap-1 font-mono text-[11px] text-[#52544F]">
              <Sparkles className="h-3.5 w-3.5 text-[#FF4500]" />
              오픈 즉시 타임라인 + /@{myHostProfile?.handle ?? "내핸들"} 동시 게시
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
