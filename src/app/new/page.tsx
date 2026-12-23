"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Search,
  Upload,
  Users,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  COVER_GALLERY_PRESETS,
  DEFAULT_WAIVER_TEXT,
  getSpectrumForCategory,
  PricingType,
  SessionItem,
  SPORT_META_CONFIG,
  SportCategory,
  WELLNESS_SPECTRUMS,
  WellnessSpectrum,
} from "@/lib/types";
import {
  detectTransferLinkLabel,
  formatDurationKo,
  formatPriceLabel,
  formatSessionDate,
  isValidHttpsUrl,
} from "@/lib/format";
import { HOST_PIN_PRESETS } from "@/lib/geo";
import { DurationSplitInput } from "@/components/DurationSplitInput";
import { MiniPinMap } from "@/components/MiniPinMap";

interface PlaceItem {
  name: string;
  address: string;
  region: string;
  lat: number;
  lng: number;
  category?: string;
}

function getDefaultDateTimeLocal(): { date: string; time: string } {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return { date: `${yyyy}-${mm}-${dd}`, time: "08:00" };
}

function splitIsoToLocal(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return getDefaultDateTimeLocal();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${mi}` };
}

function getNextWeekDateTime(iso: string): { date: string; time: string } {
  const next = new Date(iso);
  next.setDate(next.getDate() + 7);
  while (next.getTime() <= Date.now()) {
    next.setDate(next.getDate() + 7);
  }
  return splitIsoToLocal(next.toISOString());
}

const inputCls =
  "w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13.5px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]";

function NewSessionBuilderInner({
  editTarget,
  dupTarget,
  isEditMode,
  duplicateId,
  defaultBankInfo,
  defaultPaymentLink,
}: {
  editTarget?: SessionItem;
  dupTarget?: SessionItem;
  isEditMode: boolean;
  duplicateId: string | null;
  defaultBankInfo: string;
  defaultPaymentLink: string;
}) {
  const router = useRouter();
  const {
    isAuthenticated,
    canManageSession,
    createSession,
    updateSession,
    uploadPoster,
    openAuthModal,
    showToast,
  } = useApp();

  const src = editTarget || dupTarget;
  const initialDt = useMemo(() => {
    if (editTarget) return splitIsoToLocal(editTarget.startsAt);
    if (dupTarget) return getNextWeekDateTime(dupTarget.startsAt);
    return getDefaultDateTimeLocal();
  }, [editTarget, dupTarget]);

  const coverInputRef = useRef<HTMLInputElement>(null);

  // Required 5 items
  const [title, setTitle] = useState(src?.title ?? "");
  const [spectrum, setSpectrum] = useState<WellnessSpectrum>(
    src ? getSpectrumForCategory(src.sportCategory) : "move"
  );
  const [sportCategory, setSportCategory] = useState<SportCategory>(
    src?.sportCategory ?? "running"
  );
  const [posterUrl, setPosterUrl] = useState(src?.posterUrl || "/posters/run-club.jpg");
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [dateStr, setDateStr] = useState(initialDt.date);
  const [timeStr, setTimeStr] = useState(initialDt.time);
  const [durationMin, setDurationMin] = useState(src?.durationMin || 90);

  const [placeQuery, setPlaceQuery] = useState("");
  const [placeResults, setPlaceResults] = useState<PlaceItem[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [locationName, setLocationName] = useState(src?.locationName ?? "");
  const [region, setRegion] = useState(src?.region ?? "");
  const [lat, setLat] = useState<number | null>(src?.lat ?? null);
  const [lng, setLng] = useState<number | null>(src?.lng ?? null);

  const [capacity, setCapacity] = useState(src?.capacity || 16);
  const [allowWaitlist, setAllowWaitlist] = useState(src ? src.allowWaitlist : true);

  const [pricingType, setPricingType] = useState<PricingType>(
    src ? (src.pricingType === "sponsor" ? "free" : src.pricingType) : "free"
  );
  const [priceKrw, setPriceKrw] = useState(src?.priceKrw || 15000);
  const [bankAccountNotice, setBankAccountNotice] = useState(
    src?.bankAccountNotice || defaultBankInfo
  );
  const [paymentLink, setPaymentLink] = useState(
    src?.paymentLink || defaultPaymentLink
  );

  // Modular Toggles
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [approvalRequired, setApprovalRequired] = useState(Boolean(src?.approvalRequired));
  const [membersOnly, setMembersOnly] = useState(src?.visibility === "members_only");
  const [requireWaiver, setRequireWaiver] = useState(src?.requireWaiver ?? true);
  const [isPublicExplore, setIsPublicExplore] = useState(src?.isPublicExplore ?? true);

  // Optional Details — STRICTLY EMPTY DEFAULTS (Zero fake boilerplate!)
  const [subtitle, setSubtitle] = useState(src?.subtitle ?? "");
  const [description, setDescription] = useState(src?.description ?? "");
  const [customQuestionLabel, setCustomQuestionLabel] = useState(
    src?.customQuestionLabel ?? ""
  );
  const [exactMeetingNote, setExactMeetingNote] = useState(src?.exactMeetingNote ?? "");
  const [openchatUrl, setOpenchatUrl] = useState(src?.openchatUrl ?? "");
  const [refundPolicy, setRefundPolicy] = useState(src?.refundPolicy ?? "");

  const [submitting, setSubmitting] = useState(false);

  // Debounced nationwide place search (/api/places/search)
  useEffect(() => {
    const q = placeQuery.trim();
    if (q.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearchingPlaces(true);
      try {
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}`);
        if (!cancelled && res.ok) {
          const json = (await res.json()) as { items?: PlaceItem[] };
          setPlaceResults(json.items ?? []);
        }
      } catch {
        // ignore transient search error
      } finally {
        if (!cancelled) setSearchingPlaces(false);
      }
    }, 260);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placeQuery]);

  const startsAtIso = useMemo(() => {
    const dt = new Date(`${dateStr}T${timeStr || "08:00"}:00`);
    return Number.isNaN(dt.getTime()) ? new Date().toISOString() : dt.toISOString();
  }, [dateStr, timeStr]);

  const activeSpectrumObj =
    WELLNESS_SPECTRUMS.find((s) => s.id === spectrum) ?? WELLNESS_SPECTRUMS[0];

  const handleSelectCategory = (cat: SportCategory) => {
    setSportCategory(cat);
    const meta = SPORT_META_CONFIG[cat];
    // Update default cover only if user is still using a preset cover
    if (COVER_GALLERY_PRESETS.some((p) => p.url === posterUrl)) {
      setPosterUrl(meta.defaultPoster);
    }
  };

  const handleSelectPlace = (item: PlaceItem) => {
    setLocationName(item.name);
    setRegion(item.region);
    setLat(item.lat);
    setLng(item.lng);
    setPlaceQuery("");
    setPlaceResults([]);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingCover(true);
    try {
      const uploaded = await uploadPoster(file);
      if (uploaded) {
        setPosterUrl(uploaded);
        setCoverPickerOpen(false);
      }
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      openAuthModal(
        "세션을 발행하려면 카카오 1초 로그인을 먼저 진행해 주세요.",
        window.location.pathname + window.location.search
      );
      return;
    }

    if (title.trim().length < 2) {
      showToast("세션 제목을 2자 이상 입력해 주세요.", "error");
      return;
    }
    if (!locationName.trim()) {
      showToast("장소를 검색하거나 직접 입력해 주세요.", "error");
      return;
    }

    const isPaid = pricingType === "paid" || pricingType === "deposit";
    if (isPaid && priceKrw < 1000) {
      showToast("유료·보증금 금액은 1,000원 이상으로 입력해 주세요.", "error");
      return;
    }
    if (isPaid && !bankAccountNotice.trim() && !paymentLink.trim()) {
      showToast("계좌번호 또는 토스·카카오페이 송금 링크 중 1개 이상 입력해 주세요.", "error");
      return;
    }
    if (paymentLink.trim() && !isValidHttpsUrl(paymentLink.trim())) {
      showToast("송금 링크는 https:// 로 시작하는 정확한 URL을 입력해 주세요.", "error");
      return;
    }
    if (openchatUrl.trim() && !isValidHttpsUrl(openchatUrl.trim())) {
      showToast("오픈채팅 링크는 https:// 로 시작하는 URL을 입력해 주세요.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        description: description.trim(),
        posterUrl,
        sportCategory,
        sessionType: "influencer" as const,
        pillar: "event" as const,
        scheduleType: "short" as const,
        visibility: membersOnly ? ("members_only" as const) : ("public" as const),
        approvalRequired,
        requireWaiver,
        isPublicExplore: membersOnly ? false : isPublicExplore,
        paymentLink: isPaid ? paymentLink.trim() : "",
        isSponsored: false,
        recurrenceLabel: "",
        cancelDeadlineHours: 24,
        pricingType,
        feePayer: "guest" as const,
        priceKrw: isPaid ? Math.round(priceKrw) : 0,
        bankAccountNotice: isPaid ? bankAccountNotice.trim() : "",
        refundPolicy: refundPolicy.trim(),
        region: region.trim() || "전국",
        locationName: locationName.trim(),
        lat,
        lng,
        startsAt: startsAtIso,
        durationMin,
        capacity: Math.max(1, Math.min(500, Math.round(capacity || 16))),
        allowWaitlist,
        waiverText: requireWaiver ? DEFAULT_WAIVER_TEXT : "",
        sportMeta: {},
        ticketTiers: [],
        classDetails: {},
        customQuestionLabel: customQuestionLabel.trim(),
        openchatUrl: openchatUrl.trim(),
        exactMeetingNote: exactMeetingNote.trim(),
      };

      if (isEditMode && editTarget) {
        if (!canManageSession(editTarget.id)) {
          showToast("이 세션을 수정할 권한이 없습니다.", "error");
          return;
        }
        const res = await updateSession(editTarget.id, payload);
        if (res.ok) {
          router.push(`/manage/${editTarget.id}`);
        }
      } else {
        const created = await createSession(payload);
        if (created) {
          router.push(`/manage/${created.id}?created=1`);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-7 sm:px-6 sm:py-11">
      {/* Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#0E0F10] pb-4">
        <div>
          <Link
            href={isEditMode && editTarget ? `/manage/${editTarget.id}` : "/"}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5A5D62] hover:text-[#0E0F10]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isEditMode ? "운영 룸으로" : "홈으로"}
          </Link>
          <h1 className="mt-1.5 font-display text-[24px] font-extrabold tracking-[-0.035em] text-[#0E0F10] sm:text-[30px]">
            {isEditMode
              ? "세션 정보 수정"
              : duplicateId
                ? "지난 세션 복제하여 새 세션 열기"
                : "30초 만에 새 세션 열기"}
          </h1>
          <p className="mt-1 text-[13px] text-[#5A5D62]">
            필수 5항목만 입력하면 초대장과 공유 키트가 즉시 완성됩니다. 미입력 선택 항목은 노출되지 않습니다.
          </p>
        </div>

        {/* Mobile Compact Progress Hint */}
        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#5A5D62]">
          <span className="rounded-[4px] bg-[#0E0F10] px-2 py-0.5 text-white">
            단일 세션
          </span>
          <span className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2 py-0.5 text-[#0E0F10]">
            수수료 0%
          </span>
        </div>
      </div>

      {/* Main Grid: Left Form (7) + Right Live Editorial Preview (5) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          data-testid="new-session-form"
          className="space-y-8 lg:col-span-7"
        >
          {/* STEP 1: TITLE, CATEGORY & COVER */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#E8451E]">
                01 · 제목 · 카테고리 · 커버
              </p>
              <button
                type="button"
                onClick={() => setCoverPickerOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5A5D62] hover:text-[#0E0F10]"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                커버 변경
              </button>
            </div>

            {/* Mobile Compact Cover Strip */}
            <div className="flex items-center gap-3 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-2.5 lg:hidden">
              <img
                src={posterUrl}
                alt="선택된 커버"
                className="h-14 w-[74px] shrink-0 rounded-[4px] object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold text-[#0E0F10]">4:3 세션 커버</p>
                <p className="text-[11px] text-[#5A5D62]">
                  사진을 올리거나 기본 갤러리에서 선택
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCoverPickerOpen((v) => !v)}
                className="shrink-0 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-[#0E0F10]"
              >
                변경
              </button>
            </div>

            {coverPickerOpen && (
              <div className="space-y-3 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-[#0E0F10]">
                    커버 이미지 선택 (4:3)
                  </span>
                  <div>
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleCoverUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-[6px] bg-[#0E0F10] px-3 py-1.5 text-[11.5px] font-bold text-white hover:bg-[#E8451E] disabled:opacity-50"
                    >
                      {uploadingCover ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      내 사진 올리기
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {COVER_GALLERY_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setPosterUrl(preset.url);
                        setCoverPickerOpen(false);
                      }}
                      className={`overflow-hidden rounded-[6px] border text-left transition-colors ${
                        posterUrl === preset.url
                          ? "border-[#0E0F10] ring-2 ring-[#0E0F10]"
                          : "border-[#DCDAD3]"
                      }`}
                    >
                      <div className="aspect-[4/3] w-full bg-white">
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="truncate bg-white px-2 py-1 text-[10.5px] font-semibold text-[#0E0F10]">
                        {preset.label}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="session-title"
                className="mb-1.5 block text-[12.5px] font-bold text-[#0E0F10]"
              >
                세션 제목 *
              </label>
              <input
                id="session-title"
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 광안리 선라이즈 7K 템포런 / 애월 선셋 사운드배스"
                className={inputCls}
              />
            </div>

            {/* Holistic Wellness 3-Spectrum + Category Picker */}
            <div className="space-y-2.5">
              <span className="block text-[12.5px] font-bold text-[#0E0F10]">
                웰니스 카테고리 *
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-1">
                {WELLNESS_SPECTRUMS.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => {
                      setSpectrum(sp.id);
                      if (!sp.categories.includes(sportCategory)) {
                        handleSelectCategory(sp.categories[0]);
                      }
                    }}
                    className={`rounded-[4px] py-2 text-[12px] font-bold transition-colors ${
                      spectrum === sp.id
                        ? "bg-white text-[#0E0F10] border border-[#DCDAD3]"
                        : "text-[#5A5D62] hover:text-[#0E0F10]"
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeSpectrumObj.categories.map((cat) => {
                  const meta = SPORT_META_CONFIG[cat];
                  const active = sportCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      data-testid={`builder-cat-${cat}`}
                      onClick={() => handleSelectCategory(cat)}
                      className={`min-h-[36px] rounded-[6px] border px-3 text-[12px] font-semibold transition-colors ${
                        active
                          ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                          : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                      }`}
                    >
                      {meta.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* STEP 2: DATE, TIME & DURATION */}
          <section className="space-y-4 border-t border-[#E6E5E0] pt-7">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#E8451E]">
              02 · 일시 및 소요시간
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="session-date"
                  className="mb-1.5 block text-[12.5px] font-bold text-[#0E0F10]"
                >
                  날짜 *
                </label>
                <input
                  id="session-date"
                  type="date"
                  required
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="session-time"
                  className="mb-1.5 block text-[12.5px] font-bold text-[#0E0F10]"
                >
                  시작 시간 *
                </label>
                <input
                  id="session-time"
                  type="time"
                  required
                  value={timeStr}
                  onChange={(e) => setTimeStr(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <span className="mb-1.5 block text-[12.5px] font-bold text-[#0E0F10]">
                  소요시간 *
                </span>
                <DurationSplitInput
                  value={durationMin}
                  onChange={setDurationMin}
                  idPrefix="builder-duration"
                />
              </div>
            </div>
          </section>

          {/* STEP 3: NATIONWIDE KAKAO PLACE SEARCH */}
          <section className="space-y-4 border-t border-[#E6E5E0] pt-7">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#E8451E]">
              03 · 전국 장소 검색 &amp; 지도 핀
            </p>

            {/* Search Box */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E9298]" />
              <input
                type="text"
                data-testid="place-search-input"
                value={placeQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setPlaceQuery(val);
                  if (val.trim().length < 2) setPlaceResults([]);
                }}
                placeholder="전국 어디든 검색 (예: 광안리 해수욕장, 애월, 성수 서울숲, 수성못)"
                className={`${inputCls} pl-10`}
              />
              {searchingPlaces && (
                <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#8E9298]" />
              )}

              {placeResults.length > 0 && (
                <div
                  data-testid="place-search-results"
                  className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-[6px] border border-[#0E0F10] bg-white divide-y divide-[#E6E5E0]"
                >
                  {placeResults.map((item, idx) => (
                    <button
                      key={`${item.name}-${idx}`}
                      type="button"
                      onClick={() => handleSelectPlace(item)}
                      className="flex w-full items-start justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-[#F5F4F0]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-[#0E0F10]">
                          {item.name}
                        </p>
                        <p className="truncate text-[11.5px] text-[#5A5D62]">
                          {item.address}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-[4px] bg-[#F5F4F0] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#0E0F10]">
                        {item.region}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Nationwide Preset Chips */}
            <div className="flex flex-wrap gap-1.5">
              {HOST_PIN_PRESETS.slice(0, 6).map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    handleSelectPlace({
                      name: preset.label,
                      address: preset.region,
                      region: preset.region,
                      lat: preset.lat,
                      lng: preset.lng,
                    })
                  }
                  className="rounded-[4px] border border-[#E6E5E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Confirmed Location + Region */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="session-location"
                  className="mb-1.5 block text-[12.5px] font-bold text-[#0E0F10]"
                >
                  집결지 / 스튜디오명 *
                </label>
                <input
                  id="session-location"
                  type="text"
                  required
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="위에서 검색하거나 직접 입력"
                  className={inputCls}
                />
              </div>
              <div>
                <label
                  htmlFor="session-region"
                  className="mb-1.5 block text-[12.5px] font-bold text-[#0E0F10]"
                >
                  지역 (자동 추출)
                </label>
                <input
                  id="session-region"
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="예: 부산·수영"
                  className={inputCls}
                />
              </div>
            </div>

            {lat !== null && lng !== null && (
              <MiniPinMap
                lat={lat}
                lng={lng}
                label={locationName || "집결지"}
              />
            )}
          </section>

          {/* STEP 4: CAPACITY */}
          <section className="space-y-4 border-t border-[#E6E5E0] pt-7">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#E8451E]">
              04 · 정원 및 대기열
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-36">
                <label
                  htmlFor="session-capacity"
                  className="mb-1.5 block text-[12.5px] font-bold text-[#0E0F10]"
                >
                  모집 정원 (명) *
                </label>
                <input
                  id="session-capacity"
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <label className="mt-5 inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#0E0F10]">
                <input
                  type="checkbox"
                  checked={allowWaitlist}
                  onChange={(e) => setAllowWaitlist(e.target.checked)}
                  className="h-4 w-4 rounded-[3px] accent-[#0E0F10]"
                />
                마감 시 대기자 자동 접수 &amp; 취소 시 자동 승격
              </label>
            </div>
          </section>

          {/* STEP 5: PRICING (0% DIRECT SETTLEMENT — BANK + TOSS/KAKAOPAY LINK) */}
          <section className="space-y-4 border-t border-[#E6E5E0] pt-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#E8451E]">
                05 · 참가비 (호스트 수수료 0%)
              </p>
              <span className="text-[11.5px] font-semibold text-[#5A5D62]">
                계좌이체 · 토스 · 카카오페이 직접 정산
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "free", label: "무료" },
                  { id: "paid", label: "참가비 (유료)" },
                  { id: "deposit", label: "노쇼 방지 보증금" },
                ] as Array<{ id: PricingType; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`builder-pricing-${opt.id}`}
                  onClick={() => setPricingType(opt.id)}
                  className={`min-h-[42px] rounded-[6px] border px-3 text-[12.5px] font-bold transition-colors ${
                    pricingType === opt.id
                      ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                      : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {(pricingType === "paid" || pricingType === "deposit") && (
              <div className="space-y-3.5 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0]/60 p-4">
                <div>
                  <label
                    htmlFor="session-price"
                    className="mb-1.5 block text-[12.5px] font-bold text-[#0E0F10]"
                  >
                    {pricingType === "deposit" ? "보증금 금액 (원) *" : "참가비 (원) *"}
                  </label>
                  <input
                    id="session-price"
                    type="number"
                    min={1000}
                    step={1000}
                    required
                    value={priceKrw}
                    onChange={(e) => setPriceKrw(Number(e.target.value))}
                    className={`${inputCls} bg-white tabular-nums`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="session-bank"
                    className="mb-1.5 block text-[12.5px] font-bold text-[#0E0F10]"
                  >
                    입금 계좌번호 (1회 저장 시 다음 세션 자동 입력)
                  </label>
                  <input
                    id="session-bank"
                    type="text"
                    value={bankAccountNotice}
                    onChange={(e) => setBankAccountNotice(e.target.value)}
                    placeholder="예: 토스뱅크 1000-1234-5678 (예금주: 김호진)"
                    className={`${inputCls} bg-white`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="session-payment-link"
                    className="mb-1.5 block text-[12.5px] font-bold text-[#0E0F10]"
                  >
                    토스 / 카카오페이 송금 링크 (선택 · https://)
                  </label>
                  <input
                    id="session-payment-link"
                    type="url"
                    value={paymentLink}
                    onChange={(e) => setPaymentLink(e.target.value)}
                    placeholder="https://toss.me/yourid 또는 https://qr.kakaopay.com/..."
                    className={`${inputCls} bg-white`}
                  />
                  <p className="mt-1 text-[11px] text-[#5A5D62]">
                    입력하면 초대장에 1탭 &ldquo;{detectTransferLinkLabel(paymentLink)}&rdquo; 버튼이 자동 생성됩니다.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* COLLAPSIBLE MODULAR TOGGLES & OPTIONAL DETAILS */}
          <section className="border-t border-[#E6E5E0] pt-6">
            <button
              type="button"
              data-testid="builder-advanced-toggle"
              onClick={() => setAdvancedOpen((v) => !v)}
              className="flex w-full items-center justify-between rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-4 py-3 text-left transition-colors hover:border-[#0E0F10]"
            >
              <div>
                <p className="text-[13px] font-bold text-[#0E0F10]">
                  모듈형 운영 옵션 &amp; 상세 안내 (선택)
                </p>
                <p className="text-[11.5px] text-[#5A5D62]">
                  승인제 · 정회원 전용 · 안전 면책 ON/OFF · 공개 노출 · 사전 질문 · 확정자 전용 집결 안내
                </p>
              </div>
              {advancedOpen ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[#0E0F10]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-[#5A5D62]" />
              )}
            </button>

            {advancedOpen && (
              <div className="mt-4 space-y-5 rounded-[6px] border border-[#E6E5E0] bg-white p-4 sm:p-5">
                {/* 4 Modular Toggles */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-[6px] border border-[#E6E5E0] p-3">
                    <input
                      type="checkbox"
                      checked={approvalRequired}
                      onChange={(e) => setApprovalRequired(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded-[3px] accent-[#0E0F10]"
                    />
                    <div>
                      <p className="text-[12.5px] font-bold text-[#0E0F10]">호스트 승인제</p>
                      <p className="text-[11px] text-[#5A5D62]">
                        호스트가 명단에서 승인해야 참여 확정
                      </p>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-[6px] border border-[#E6E5E0] p-3">
                    <input
                      type="checkbox"
                      checked={membersOnly}
                      onChange={(e) => setMembersOnly(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded-[3px] accent-[#0E0F10]"
                    />
                    <div>
                      <p className="text-[12.5px] font-bold text-[#0E0F10]">정회원 전용</p>
                      <p className="text-[11px] text-[#5A5D62]">
                        내 커뮤니티 정회원만 신청 가능
                      </p>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-[6px] border border-[#E6E5E0] p-3">
                    <input
                      type="checkbox"
                      data-testid="toggle-require-waiver"
                      checked={requireWaiver}
                      onChange={(e) => setRequireWaiver(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded-[3px] accent-[#0E0F10]"
                    />
                    <div>
                      <p className="text-[12.5px] font-bold text-[#0E0F10]">
                        안전 면책 동의서 사용
                      </p>
                      <p className="text-[11px] text-[#5A5D62]">
                        명상·티 세레모니 등은 OFF 가능
                      </p>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-[6px] border border-[#E6E5E0] p-3">
                    <input
                      type="checkbox"
                      data-testid="toggle-public-explore"
                      checked={isPublicExplore && !membersOnly}
                      disabled={membersOnly}
                      onChange={(e) => setIsPublicExplore(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded-[3px] accent-[#0E0F10]"
                    />
                    <div>
                      <p className="text-[12.5px] font-bold text-[#0E0F10]">
                        공개 피드 · /explore 노출
                      </p>
                      <p className="text-[11px] text-[#5A5D62]">
                        OFF 시 링크를 아는 사람만 접속
                      </p>
                    </div>
                  </label>
                </div>

                {/* Optional Text Fields — ZERO fake defaults */}
                <div className="space-y-3.5 border-t border-[#E6E5E0] pt-4">
                  <div>
                    <label
                      htmlFor="opt-subtitle"
                      className="mb-1 block text-[12px] font-bold text-[#0E0F10]"
                    >
                      한 줄 소개 (선택)
                    </label>
                    <input
                      id="opt-subtitle"
                      type="text"
                      maxLength={120}
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="예: 초보자도 편하게 함께하는 6:00/km 리커버리 조깅"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="opt-description"
                      className="mb-1 block text-[12px] font-bold text-[#0E0F10]"
                    >
                      상세 안내 · 준비물 (선택)
                    </label>
                    <textarea
                      id="opt-description"
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="진행 순서, 준비물, 난이도 등 게스트에게 미리 안내할 내용을 자유롭게 적어주세요."
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="opt-question"
                      className="mb-1 block text-[12px] font-bold text-[#0E0F10]"
                    >
                      참가 신청 시 사전 질문 (선택)
                    </label>
                    <input
                      id="opt-question"
                      type="text"
                      maxLength={120}
                      value={customQuestionLabel}
                      onChange={(e) => setCustomQuestionLabel(e.target.value)}
                      placeholder="예: 평소 페이스나 요가 경력을 간단히 알려주세요"
                      className={inputCls}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="opt-meeting-note"
                        className="mb-1 block text-[12px] font-bold text-[#0E0F10]"
                      >
                        확정자 전용 상세 집결지 (선택)
                      </label>
                      <input
                        id="opt-meeting-note"
                        type="text"
                        value={exactMeetingNote}
                        onChange={(e) => setExactMeetingNote(e.target.value)}
                        placeholder="예: 3층 루프탑 출입 비밀번호 1234*"
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="opt-openchat"
                        className="mb-1 block text-[12px] font-bold text-[#0E0F10]"
                      >
                        확정자 전용 오픈채팅 링크 (선택)
                      </label>
                      <input
                        id="opt-openchat"
                        type="url"
                        value={openchatUrl}
                        onChange={(e) => setOpenchatUrl(e.target.value)}
                        placeholder="https://open.kakao.com/o/..."
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="opt-refund"
                      className="mb-1 block text-[12px] font-bold text-[#0E0F10]"
                    >
                      취소 · 환불 안내 (선택)
                    </label>
                    <input
                      id="opt-refund"
                      type="text"
                      value={refundPolicy}
                      onChange={(e) => setRefundPolicy(e.target.value)}
                      placeholder="예: 시작 24시간 전까지 100% 환불, 이후 환불 불가"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* SUBMIT BUTTON */}
          <div className="border-t border-[#E6E5E0] pt-6">
            <button
              type="submit"
              data-testid="publish-session-btn"
              disabled={submitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] text-[15px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditMode
                ? "수정 사항 저장하기"
                : "세션 발행하고 공유 키트 열기"}
            </button>
            <p className="mt-2 text-center text-[12px] text-[#8E9298]">
              발행 직후 초대 링크 · 9:16 인스타 포스터 · 단톡방 요약 텍스트가 바로 준비됩니다.
            </p>
          </div>
        </form>

        {/* RIGHT: STICKY LIVE EDITORIAL INVITE PREVIEW (DESKTOP) */}
        <aside className="hidden lg:block lg:col-span-5">
          <div className="sticky top-20 space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#5A5D62]">
                LIVE INVITE PREVIEW
              </p>
              <span className="text-[11px] text-[#8E9298]">실시간 반영</span>
            </div>

            <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F4F0]">
                <img
                  src={posterUrl}
                  alt="세션 커버 미리보기"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="space-y-3.5 p-5">
                <div className="flex items-center justify-between font-mono text-[11px] text-[#5A5D62]">
                  <span>
                    {SPORT_META_CONFIG[sportCategory]?.tag || "WELLNESS"}
                    {region ? ` · ${region}` : ""}
                  </span>
                  <span>
                    {isPublicExplore && !membersOnly ? "공개 캘린더 노출" : "링크 전용"}
                  </span>
                </div>

                <h2 className="font-display text-[20px] font-extrabold leading-snug tracking-[-0.03em] text-[#0E0F10] break-keep">
                  {title.trim() || "세션 제목을 입력해 주세요"}
                </h2>

                {subtitle.trim() && (
                  <p className="text-[13px] leading-relaxed text-[#5A5D62] break-keep">
                    {subtitle.trim()}
                  </p>
                )}

                <div className="space-y-1.5 border-t border-[#E6E5E0] pt-3 text-[12.5px] text-[#5A5D62] tabular-nums">
                  <p className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-[#8E9298]" />
                    <span>
                      {formatSessionDate(startsAtIso)} · {formatDurationKo(durationMin)}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-[#8E9298]" />
                    <span className="truncate">
                      {locationName.trim() || "집결 장소를 검색해 주세요"}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-[#8E9298]" />
                    <span>
                      정원 {capacity || 16}명
                      {approvalRequired ? " · 호스트 승인제" : ""}
                      {!requireWaiver ? " · 면책 생략" : ""}
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[#E6E5E0] pt-3">
                  <div>
                    <p className="font-grotesk text-[16px] font-bold tabular-nums text-[#0E0F10]">
                      {formatPriceLabel(
                        pricingType,
                        pricingType === "free" ? 0 : priceKrw
                      )}
                    </p>
                    <p className="text-[11px] text-[#8E9298]">
                      {pricingType === "free"
                        ? "카카오 1초 참여"
                        : "추가 수수료 0원 · 호스트 직접 정산"}
                    </p>
                  </div>
                  <span className="rounded-[6px] bg-[#FEE500] px-3.5 py-2 text-[12px] font-bold text-[#191919]">
                    카카오 1초 참여
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function NewSessionBuilderContent() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const duplicateId = searchParams.get("duplicate");
  const { hydrated, myHostProfile, getSessionById } = useApp();

  const editTarget = editId ? getSessionById(editId) : undefined;
  const dupTarget = duplicateId ? getSessionById(duplicateId) : undefined;
  const isEditMode = Boolean(editId && editTarget);

  const formKey = !hydrated
    ? "loading"
    : editId
      ? `edit:${editId}:${editTarget ? "ready" : "wait"}`
      : duplicateId
        ? `dup:${duplicateId}:${dupTarget ? "ready" : "wait"}`
        : `new:${myHostProfile?.id ?? "guest"}`;

  return (
    <NewSessionBuilderInner
      key={formKey}
      editTarget={editTarget}
      dupTarget={dupTarget}
      isEditMode={isEditMode}
      duplicateId={duplicateId}
      defaultBankInfo={myHostProfile?.bankInfo || ""}
      defaultPaymentLink={myHostProfile?.defaultPaymentLink || ""}
    />
  );
}

export default function NewSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1160px] px-4 py-16 text-center text-sm text-[#8E9298]">
          세션 빌더를 불러오는 중...
        </div>
      }
    >
      <NewSessionBuilderContent />
    </Suspense>
  );
}
