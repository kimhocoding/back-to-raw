"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ShieldCheck,
  Lock,
  Image as ImageIcon,
  Upload,
  Loader2,
  Repeat,
  Plus,
  Sparkles,
  Trash2,
  MapPin,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  CORE_SPORT_CATEGORIES,
  DEFAULT_WAIVER_TEXT,
  FeePayer,
  PILLAR_CONFIG,
  PricingType,
  SPORT_META_CONFIG,
  ScheduleType,
  SessionPillar,
  SessionType,
  SportCategory,
} from "@/lib/types";
import { PinPickerMap } from "@/components/PinPickerMap";
import { ImageFramingModal } from "@/components/ImageFramingModal";
import { calculateGuestFee, formatPriceLabel } from "@/lib/format";

const POSTER_PRESETS: Array<{ label: string; url: string; sport: SportCategory }> = [
  { label: "한강 러닝", url: "/posters/run-club.jpg", sport: "running" },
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
    sessions,
    createSession,
    uploadPoster,
    showToast,
  } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [pendingPosterFile, setPendingPosterFile] = useState<File | null>(null);
  const [uploadingPoster, setUploadingPoster] = useState(false);

  const myPastSessions = myHostProfile
    ? sessions.filter((s) => s.hostId === myHostProfile.id)
    : [];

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
  const [pillar, setPillar] = useState<SessionPillar>("event");
  const [scheduleType, setScheduleType] = useState<ScheduleType>("short");
  const [recurrenceLabel, setRecurrenceLabel] = useState("총 4주 · 매주 목 19:30");
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [cancelDeadlineHours, setCancelDeadlineHours] = useState(24);
  const [pricingType, setPricingType] = useState<PricingType>("free");
  const [feePayer, setFeePayer] = useState<FeePayer>("guest");
  const [priceKrw, setPriceKrw] = useState(0);
  const [posterUrl, setPosterUrl] = useState("/posters/run-club.jpg");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [region, setRegion] = useState("서울·한강");
  const [locationName, setLocationName] = useState("");
  const [lat, setLat] = useState<number>(37.5444);
  const [lng, setLng] = useState<number>(127.0374);
  const [showPinPicker, setShowPinPicker] = useState(false);
  const [startsAtLocal, setStartsAtLocal] = useState(defaultStart);
  const [durationMin, setDurationMin] = useState(90);
  const [capacity, setCapacity] = useState(16);
  const [curriculum, setCurriculum] = useState<Array<{ title: string; offsetDays: number }>>([
    { title: "1주차 · 오리엔테이션 & 기본 폼 체크", offsetDays: 0 },
    { title: "2주차 · 페이스 감각 & 템포 훈련", offsetDays: 7 },
    { title: "3주차 · 인터벌 · 강도 업그레이드", offsetDays: 14 },
    { title: "4주차 · 실전 테스트 & 리커버리 피드백", offsetDays: 21 },
  ]);
  const [paceGroupsText, setPaceGroupsText] = useState("4:30/km, 5:00/km, 5:30/km");
  const [distanceKm, setDistanceKm] = useState("8");
  const [elevationGainM, setElevationGainM] = useState("500");
  const [difficulty, setDifficulty] = useState<"입문" | "초중급" | "중급" | "상급">("초중급");
  const [intensity, setIntensity] = useState<1 | 2 | 3 | 4 | 5>(4);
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

  const handleLoadFromPastSession = (pastId: string) => {
    const past = myPastSessions.find((s) => s.id === pastId);
    if (!past) return;
    setTitle(past.title);
    setSubtitle(past.subtitle);
    setDescription(past.description);
    setPosterUrl(past.posterUrl);
    setSportCategory(past.sportCategory);
    setPillar(past.pillar);
    setScheduleType(past.scheduleType);
    setRecurrenceLabel(past.recurrenceLabel || "총 4주 · 매주 목 19:30");
    setApprovalRequired(past.approvalRequired);
    setPricingType(past.pricingType === "sponsor" ? "free" : past.pricingType);
    setFeePayer(past.feePayer ?? "guest");
    setPriceKrw(past.pricingType === "sponsor" ? 0 : past.priceKrw);
    setRegion(past.region);
    setLocationName(past.locationName);
    if (typeof past.lat === "number" && typeof past.lng === "number") {
      setLat(past.lat);
      setLng(past.lng);
    }
    setDurationMin(past.durationMin);
    setCapacity(past.capacity);
    if (past.sportMeta.paceGroups?.length) {
      setPaceGroupsText(past.sportMeta.paceGroups.join(", "));
    }
    if (past.sportMeta.distanceKm) setDistanceKm(String(past.sportMeta.distanceKm));
    if (past.sportMeta.elevationGainM)
      setElevationGainM(String(past.sportMeta.elevationGainM));
    if (past.customQuestionLabel) setCustomQuestionLabel(past.customQuestionLabel);
    if (past.bankAccountNotice) setBankAccountNotice(past.bankAccountNotice);
    if (past.openchatUrl) setOpenchatUrl(past.openchatUrl);
    if (past.exactMeetingNote) setExactMeetingNote(past.exactMeetingNote);
    if (past.cancelDeadlineHours !== undefined)
      setCancelDeadlineHours(past.cancelDeadlineHours);
    showToast(`"${past.title}" 설정을 1클릭 불러왔습니다! 날짜만 확인해 주세요.`, "volt");
  };

  const handlePillarChange = (next: SessionPillar) => {
    setPillar(next);
    if (next === "event") {
      setScheduleType("short");
      setPricingType("free");
      setPriceKrw(0);
    } else if (next === "class") {
      setPricingType("paid");
      setPriceKrw(35000);
    } else {
      setScheduleType("regular");
      setPricingType("deposit");
      setPriceKrw(5000);
      setRecurrenceLabel("매주 목 20:00");
    }
  };

  const handlePosterFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingPosterFile(file);
    e.target.value = "";
  };

  const handleConfirmFramedPoster = async (framedFile: File) => {
    setUploadingPoster(true);
    try {
      const uploadedUrl = await uploadPoster(framedFile);
      if (uploadedUrl) {
        setPosterUrl(uploadedUrl);
      }
    } finally {
      setUploadingPoster(false);
      setPendingPosterFile(null);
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
      const baseStart = new Date(startsAtLocal);
      const builtOccurrences =
        scheduleType === "regular"
          ? curriculum.map((item) => {
              const d = new Date(baseStart);
              d.setDate(d.getDate() + item.offsetDays);
              return {
                title: item.title,
                startsAt: d.toISOString(),
                locationNote: locationName.trim(),
              };
            })
          : [];

      const mappedSessionType: SessionType =
        pillar === "class"
          ? "paid_class"
          : pillar === "crew"
            ? "crew_regular"
            : "influencer";

      const created = await createSession({
        title: title.trim(),
        subtitle:
          subtitle.trim() ||
          `${PILLAR_CONFIG[pillar].label} · ${SPORT_META_CONFIG[sportCategory].label} · ${region}`,
        description:
          description.trim() ||
          "Back to Raw와 함께 원초적 에너지를 되찾는 실전 세션입니다.",
        posterUrl,
        sportCategory,
        sessionType: mappedSessionType,
        pillar,
        scheduleType,
        visibility: "public",
        approvalRequired,
        isSponsored: false,
        inviteCode: inviteCode.trim(),
        cancelDeadlineHours,
        recurrenceLabel: scheduleType === "regular" ? recurrenceLabel.trim() : "",
        occurrences: builtOccurrences,
        pricingType,
        feePayer: pricingType === "paid" ? feePayer : "guest",
        priceKrw: pricingType === "free" ? 0 : priceKrw,
        bankAccountNotice,
        refundPolicy:
          pricingType === "deposit"
            ? "현장 체크인 시 보증금 100% 자동 환급 · 당일 취소/노쇼 환급 불가"
            : cancelDeadlineHours > 0
              ? `세션 시작 ${cancelDeadlineHours}시간 전까지 100% 환불 / 이후 환불 불가`
              : "언제든 취소 가능",
        region: region.trim() || "서울",
        locationName: locationName.trim(),
        lat,
        lng,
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

  // Prevent input loss by gating logged-out visitors before they fill out the form
  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-16 sm:px-6 text-center">
        <div
          data-testid="studio-new-login-gate"
          className="rounded-[26px] border border-black/[0.07] bg-white p-8 shadow-[0_14px_38px_-16px_rgba(17,19,21,0.14)]"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-3 py-1 text-[11px] font-bold text-[#C8FF00]">
            <Sparkles className="h-3 w-3" /> 호스트 OS · 평생 월 0원
          </span>
          <h1 className="mt-4 font-display text-[23px] font-extrabold tracking-[-0.03em] text-[#111315]">
            세션을 열기 전에 5초 로그인해 주세요
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#5C6066]">
            작성 중인 세션 내용이 사라지지 않도록 먼저 로그인한 뒤, 나만의{" "}
            <code className="rounded bg-black/[0.05] px-1.5 py-0.5 font-mono text-[12px] text-[#111315]">
              /@handle
            </code>{" "}
            캘린더로 세션을 안전하게 개설해 드립니다.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() =>
                openAuthModal("세션을 개설하려면 먼저 5초 로그인해 주세요.")
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#111315] px-6 py-3 text-[14px] font-extrabold text-[#C8FF00] transition hover:brightness-110"
            >
              5초 로그인하고 시작하기
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              href="/studio"
              className="inline-flex items-center justify-center rounded-full border border-black/[0.1] bg-white px-5 py-3 text-[13px] font-semibold text-[#111315] hover:border-[#111315]"
            >
              호스트 혜택 먼저 보기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
      {isAuthenticated && !myHostProfile && (
        <div
          data-testid="studio-new-host-banner"
          className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#111315]/15 bg-[#111315] px-4 py-3.5 text-white sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-[13px] leading-snug">
            <strong className="text-[#C8FF00]">추천 · 30초 설정:</strong> 먼저 나만의 호스트명과{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11.5px] text-[#C8FF00]">
              /@handle
            </code>
            을 등록하면 더 멋진 캘린더로 오픈됩니다.
          </p>
          <Link
            href="/studio"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#C8FF00] px-3.5 py-1.5 text-[12px] font-extrabold text-[#111315] transition hover:brightness-95"
          >
            호스트 등록 먼저 하기 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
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

        {myPastSessions.length > 0 && (
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) handleLoadFromPastSession(e.target.value);
            }}
            className="rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-[12px] font-medium text-[#131517] outline-none"
            aria-label="지난 내 세션 1클릭 불러오기"
          >
            <option value="">지난 내 세션 1클릭 불러오기...</option>
            {myPastSessions.map((ps) => (
              <option key={ps.id} value={ps.id}>
                {ps.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* 2-COL EVENT BUILDER (Left 5: 4:3 Poster Picker | Right 7: Borderless Title + Soft Option Cards) */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Sticky 4:3 Cover Picker */}
        <div className="min-w-0 lg:col-span-5">
          <div className="lg:sticky lg:top-20 space-y-4">
            <div className="overflow-hidden rounded-[22px] border border-black/[0.07] bg-white shadow-[0_12px_32px_-16px_rgba(0,0,0,0.16)]">
              <div className="relative aspect-[4/3] w-full bg-[#F3F4F6]">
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
                  <ImageIcon className="h-3.5 w-3.5" /> 커버 이미지 선택 (4:3)
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#111315] px-3 py-1 text-[11px] font-bold text-[#C8FF00] transition hover:brightness-110">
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
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {POSTER_PRESETS.map((p) => (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => setPosterUrl(p.url)}
                    className={`relative aspect-[4/3] overflow-hidden rounded-xl border-2 transition ${
                      posterUrl === p.url
                        ? "border-[#111315] ring-2 ring-[#C8FF00]"
                        : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img src={p.url} alt={p.label} className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent py-0.5 text-[9.5px] font-semibold text-white">
                      {p.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Luma Clean Event Builder */}
        <div className="min-w-0 lg:col-span-7 space-y-5">
          {/* 3-Pillar + Short/Regular Primary Selector */}
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 space-y-4">
            <div>
              <p className="text-[12px] font-semibold text-[#696D73]">1. 어떤 모임을 여시나요?</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {(["event", "class", "crew"] as SessionPillar[]).map((pid) => {
                  const cfg = PILLAR_CONFIG[pid];
                  const active = pillar === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => handlePillarChange(pid)}
                      className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                        active
                          ? "border-[#131517] bg-[#FAFAFA] shadow-sm"
                          : "border-black/[0.07] bg-white hover:border-black/20"
                      }`}
                    >
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${cfg.pillClass}`}>
                        {cfg.fullLabel}
                      </span>
                      <span className="mt-1.5 text-[11px] leading-snug text-[#696D73]">
                        {cfg.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-black/[0.05] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[12px] font-semibold text-[#131517]">2. 단기 / 정기 코스 구분</p>
                <p className="text-[11px] text-[#696D73]">
                  정기 선택 시 주차별 커리큘럼 · 회차별 출석부 · 번개 모임 개설이 활성화됩니다.
                </p>
              </div>
              <div className="inline-flex rounded-xl bg-black/[0.05] p-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setScheduleType("short")}
                  className={`rounded-lg px-3.5 py-1.5 text-[12px] font-semibold transition ${
                    scheduleType === "short"
                      ? "bg-white text-[#131517] shadow-sm"
                      : "text-[#696D73]"
                  }`}
                >
                  단기 (1회)
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleType("regular")}
                  className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 text-[12px] font-semibold transition ${
                    scheduleType === "regular"
                      ? "bg-[#131517] text-white shadow-sm"
                      : "text-[#696D73]"
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" /> 정기 코스
                </button>
              </div>
            </div>
          </div>

          {/* Core 4-Area Sport Pills (v1.0 Focus: Running / Trail·Hiking / HYROX / Yoga·Recovery) */}
          <div className="flex flex-wrap gap-1.5">
            {CORE_SPORT_CATEGORIES.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSportChange(key)}
                className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                  sportCategory === key
                    ? "bg-[#111315] text-[#C8FF00]"
                    : "border border-black/[0.08] bg-white text-[#5C6066] hover:text-[#111315]"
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

            {/* 5-Second Map Pin Picker */}
            <div className="border-t border-black/[0.06] pt-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowPinPicker((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3 py-1.5 text-[12px] font-semibold text-[#111315] transition hover:bg-[#111315] hover:text-[#C8FF00]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {showPinPicker ? "지도 핀 접기" : "지도에서 집결지 핀 찍기"}
                </button>
                <span className="font-mono text-[11px] text-[#8B9098]">
                  좌표 {lat.toFixed(4)}, {lng.toFixed(4)}
                </span>
              </div>

              {showPinPicker && (
                <div className="mt-3">
                  <PinPickerMap
                    lat={lat}
                    lng={lng}
                    onChange={(nextLat, nextLng, presetRegion) => {
                      setLat(nextLat);
                      setLng(nextLng);
                      if (presetRegion) setRegion(presetRegion);
                    }}
                  />
                </div>
              )}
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

          {/* Regular Course Weekly Curriculum Builder */}
          {scheduleType === "regular" && (
            <div className="rounded-2xl border border-black/[0.08] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#131517]">
                    <Repeat className="h-4 w-4" /> 정기 코스 주차별 커리큘럼 & 일정
                  </p>
                  <p className="text-[11px] text-[#696D73]">
                    개설 후 관리 콘솔에서 회차별 출석 체크와 번개 모임 추가가 가능합니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCurriculum((prev) => [
                      ...prev,
                      {
                        title: `${prev.length + 1}주차 · 정기 세션`,
                        offsetDays: prev.length * 7,
                      },
                    ])
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/[0.06] px-3 py-1 text-[11px] font-semibold text-[#131517] hover:bg-black/[0.11]"
                >
                  <Plus className="h-3 w-3" /> 회차 추가
                </button>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#696D73]">
                  정기 일정 요약 라벨
                </label>
                <input
                  type="text"
                  value={recurrenceLabel}
                  onChange={(e) => setRecurrenceLabel(e.target.value)}
                  placeholder="예: 총 4주 · 매주 토 10:00 / 매주 목 20:00 상시 운영"
                  className={inputCls}
                />
              </div>

              <div className="space-y-2">
                {curriculum.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#131517] text-[11px] font-semibold text-white">
                      W{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={row.title}
                      onChange={(e) =>
                        setCurriculum((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item
                          )
                        )
                      }
                      className="flex-1 rounded-xl border border-black/[0.08] bg-[#FAFAFA] px-3 py-2 text-[12px] outline-none focus:border-black/25 focus:bg-white"
                    />
                    {curriculum.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCurriculum((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="rounded-lg p-1.5 text-[#959AA1] hover:bg-rose-50 hover:text-rose-600"
                        aria-label="회차 삭제"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Event Options (2-Choice Approval + 3-Choice Pricing) */}
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 space-y-4">
            <p className="text-[13px] font-bold text-[#111315]">모집 방식 · 참가비 설정</p>

            {/* Clear 2-Choice Approval Mode Cards */}
            <div className="space-y-2">
              <p className="text-[12px] font-medium text-[#5C6066]">신청 확정 방식</p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  data-testid="approval-mode-fcfs"
                  onClick={() => setApprovalRequired(false)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    !approvalRequired
                      ? "border-[#111315] bg-[#F8F8F5] ring-1 ring-[#111315]/10"
                      : "border-black/[0.08] bg-white hover:border-black/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-extrabold text-[#111315]">
                      선착순 즉시 확정
                    </span>
                    {!approvalRequired && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#C8FF00] px-2 py-0.5 text-[10px] font-extrabold text-[#111315]">
                        <Check className="h-3 w-3" /> 선택됨
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#5C6066]">
                    신청(유료·보증금은 결제) 즉시 자리가 확정되며, 정원 마감 시 자동으로 대기 접수됩니다.
                  </p>
                </button>

                <button
                  type="button"
                  data-testid="approval-mode-host"
                  onClick={() => setApprovalRequired(true)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    approvalRequired
                      ? "border-[#111315] bg-[#F8F8F5] ring-1 ring-[#111315]/10"
                      : "border-black/[0.08] bg-white hover:border-black/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-extrabold text-[#111315]">
                      호스트 승인 후 확정
                    </span>
                    {approvalRequired && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#111315] px-2 py-0.5 text-[10px] font-bold text-[#C8FF00]">
                        <Check className="h-3 w-3" /> 선택됨
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#5C6066]">
                    신청자의 프로필·출석률·답변을 확인한 뒤 호스트가 직접 승인하여 참여를 확정합니다.
                  </p>
                </button>
              </div>
            </div>

            {/* Simplified 3-Choice Pricing (Free / Deposit / Paid) */}
            <div className="space-y-1.5">
              <p className="text-[12px] font-medium text-[#5C6066]">참가비 유형</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "free", label: "무료" },
                    { id: "deposit", label: "보증금" },
                    { id: "paid", label: "유료" },
                  ] as Array<{ id: PricingType; label: string }>
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`pricing-btn-${p.id}`}
                    onClick={() => {
                      setPricingType(p.id);
                      if (p.id === "free") setPriceKrw(0);
                      else if (p.id === "deposit" && priceKrw === 0) setPriceKrw(5000);
                      else if (p.id === "paid" && priceKrw === 0) setPriceKrw(30000);
                    }}
                    className={`rounded-xl py-2.5 text-[12.5px] font-bold transition ${
                      pricingType === p.id
                        ? "bg-[#111315] text-[#C8FF00]"
                        : "bg-black/[0.04] text-[#474B52] hover:bg-black/[0.08]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {(pricingType === "deposit" || pricingType === "paid") && (
              <div className="space-y-3">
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
                      정산·계좌이체 안내
                    </label>
                    <input
                      type="text"
                      value={bankAccountNotice}
                      onChange={(e) => setBankAccountNotice(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>

                {/* SweatPals-Style Fee Payer Toggle (Paid Sessions Only) */}
                {pricingType === "paid" && (
                  <div className="space-y-2.5 border-t border-black/[0.06] pt-3">
                    <p className="text-[12px] font-semibold text-[#111315]">
                      플랫폼 수수료 부담 주체 선택
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setFeePayer("guest")}
                        className={`rounded-xl border p-3 text-left transition ${
                          feePayer === "guest"
                            ? "border-[#111315] bg-[#F8F8F5]"
                            : "border-black/[0.08] bg-white hover:border-black/20"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-bold text-[#111315]">
                            게스트 부담 (기본 · 추천)
                          </span>
                          {feePayer === "guest" && (
                            <span className="rounded-full bg-[#C8FF00] px-2 py-0.5 text-[10px] font-extrabold text-[#111315]">
                              100% 정산
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-[#5C6066]">
                          호스트 티켓가 100% 정산 · 게스트 결제 시 5%(공유 링크) / 9%(플랫폼 탐색) 추가
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFeePayer("host")}
                        className={`rounded-xl border p-3 text-left transition ${
                          feePayer === "host"
                            ? "border-[#111315] bg-[#F8F8F5]"
                            : "border-black/[0.08] bg-white hover:border-black/20"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-bold text-[#111315]">
                            호스트 부담 (표시가 포함)
                          </span>
                          {feePayer === "host" && (
                            <span className="rounded-full bg-[#111315] px-2 py-0.5 text-[10px] font-bold text-[#C8FF00]">
                              게스트 0원
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-[#5C6066]">
                          게스트는 표시 금액 그대로 결제(추가 수수료 0원) · 정산 시 5% / 9% 차감
                        </p>
                      </button>
                    </div>

                    {/* Real-time Transparent Preview */}
                    {priceKrw > 0 && (() => {
                      const hostRefFee = calculateGuestFee("paid", priceKrw, "host_link", feePayer);
                      const discoverFee = calculateGuestFee("paid", priceKrw, "discover", feePayer);
                      return (
                        <div className="rounded-xl bg-[#F8F8F5] px-3.5 py-2.5 text-[11px] space-y-1 text-[#474B52]">
                          <div className="flex items-center justify-between gap-2">
                            <span>게스트 예상 결제액 (공유 링크 5% / 탐색 9%)</span>
                            <span className="font-grotesk font-bold text-[#111315]">
                              {feePayer === "host"
                                ? `${priceKrw.toLocaleString("ko-KR")}원 동일`
                                : `${hostRefFee.totalKrw.toLocaleString("ko-KR")}원 / ${discoverFee.totalKrw.toLocaleString("ko-KR")}원`}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span>호스트 1인당 예상 정산액</span>
                            <span className="font-grotesk font-bold text-emerald-800">
                              {feePayer === "guest"
                                ? `${priceKrw.toLocaleString("ko-KR")}원 (100% 정산)`
                                : `${hostRefFee.hostPayoutKrw.toLocaleString("ko-KR")}원 / ${discoverFee.hostPayoutKrw.toLocaleString("ko-KR")}원`}
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
                  취소 마감 기한
                </label>
                <select
                  value={cancelDeadlineHours}
                  onChange={(e) => setCancelDeadlineHours(Number(e.target.value))}
                  className={inputCls}
                >
                  <option value={48}>세션 시작 48시간 전까지</option>
                  <option value={24}>세션 시작 24시간 전까지 (권장)</option>
                  <option value={12}>세션 시작 12시간 전까지</option>
                  <option value={0}>마감 제한 없음</option>
                </select>
              </div>

              <div className="rounded-xl border border-black/[0.07] bg-[#F8F8F5] p-3.5 space-y-2">
                <label className="block text-[12.5px] font-bold text-[#111315]">
                  프라이빗 초대 코드 (지인 · 기존 멤버 전용 모집 시 선택)
                </label>
                <p className="text-[11.5px] leading-relaxed text-[#5C6066]">
                  설정한 코드(예: RAW2026)를 아는 사람만 신청할 수 있는 비공개 입장 잠금 기능입니다.
                  <br />
                  누구나 자유롭게 신청받는 공개 세션이라면 비워 두세요.
                </p>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="비워두면 누구나 신청 가능 (예: RAW2026)"
                  className="w-full rounded-xl border border-black/[0.1] bg-white px-3.5 py-2 text-[13px] font-mono text-[#111315] placeholder:font-sans placeholder:text-[#8B9098] outline-none transition focus:border-[#111315]"
                />
                {inviteCode.trim().length > 0 && (
                  <span
                    data-testid="invite-code-active-badge"
                    className="inline-flex items-center gap-1 rounded-full bg-[#111315] px-2.5 py-1 text-[11px] font-bold text-[#C8FF00]"
                  >
                    🔒 비공개 초대 코드 활성화 · 코드 입력자만 신청 가능
                  </span>
                )}
              </div>
            </div>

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
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111315] py-3.5 text-[15px] font-extrabold text-[#C8FF00] shadow-sm transition hover:brightness-110 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? "세션 오픈 중..." : "세션 만들기"}
          </button>
        </div>
      </form>

      <ImageFramingModal
        file={pendingPosterFile}
        aspectRatio={4 / 3}
        outputWidth={1200}
        outputHeight={900}
        title="세션 커버 사진 비율 맞추기 (4:3)"
        onCancel={() => setPendingPosterFile(null)}
        onConfirm={handleConfirmFramedPoster}
      />
    </div>
  );
}
