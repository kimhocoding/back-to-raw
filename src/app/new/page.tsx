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
  getPillarConfig,
  getPillarForCategory,
  PricingType,
  SessionItem,
  SPORT_META_CONFIG,
  SportCategory,
  WELLNESS_PILLARS,
  WellnessPillarId,
} from "@/lib/types";
import { isValidHttpsUrl } from "@/lib/format";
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
  "w-full rounded-[10px] border border-[#141618]/[0.1] bg-[#F4F5F4] px-3.5 py-2.5 text-[13.5px] text-[#141618] placeholder:text-[#8E949B] transition-colors focus:border-[#141618] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]";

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

  const [title, setTitle] = useState(src?.title ?? "");
  const [pillarId, setPillarId] = useState<WellnessPillarId>(
    src ? getPillarForCategory(src.sportCategory) : "move"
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

  // Optional Details — STRICTLY EMPTY DEFAULTS
  const [subtitle, setSubtitle] = useState(src?.subtitle ?? "");
  const [description, setDescription] = useState(src?.description ?? "");
  const [customQuestionLabel, setCustomQuestionLabel] = useState(
    src?.customQuestionLabel ?? ""
  );
  const [exactMeetingNote, setExactMeetingNote] = useState(src?.exactMeetingNote ?? "");
  const [openchatUrl, setOpenchatUrl] = useState(src?.openchatUrl ?? "");
  const [refundPolicy, setRefundPolicy] = useState(src?.refundPolicy ?? "");

  const [submitting, setSubmitting] = useState(false);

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

  const activePillar = getPillarConfig(pillarId);

  const handleSelectCategory = (cat: SportCategory) => {
    setSportCategory(cat);
    const meta = SPORT_META_CONFIG[cat];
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
        "카카오 1초 로그인 후 바로 발행할 수 있습니다.",
        window.location.pathname + window.location.search
      );
      return;
    }

    if (title.trim().length < 2) {
      showToast("제목을 2자 이상 입력해 주세요.", "error");
      return;
    }
    if (!locationName.trim()) {
      showToast("장소를 입력해 주세요.", "error");
      return;
    }

    const isPaid = pricingType === "paid" || pricingType === "deposit";
    if (isPaid && priceKrw < 1000) {
      showToast("금액은 1,000원 이상 입력해 주세요.", "error");
      return;
    }
    if (isPaid && !bankAccountNotice.trim() && !paymentLink.trim()) {
      showToast("계좌번호 또는 송금 링크를 입력해 주세요.", "error");
      return;
    }
    if (paymentLink.trim() && !isValidHttpsUrl(paymentLink.trim())) {
      showToast("송금 링크는 https:// URL이어야 합니다.", "error");
      return;
    }
    if (openchatUrl.trim() && !isValidHttpsUrl(openchatUrl.trim())) {
      showToast("오픈채팅 링크는 https:// URL이어야 합니다.", "error");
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
          showToast("수정 권한이 없습니다.", "error");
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
    <div className="dawn-mist-bg min-h-screen bg-[#FCFCFB]">
      <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-6 sm:py-12">
        {/* Slim Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href={isEditMode && editTarget ? `/manage/${editTarget.id}` : "/"}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#5E646B] transition-colors hover:text-[#141618]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isEditMode ? "운영 룸" : duplicateId ? "복제" : "홈"}
          </Link>
          {(isEditMode || duplicateId) && (
            <span className="rounded-full border border-[#141618]/[0.08] bg-white/80 px-3 py-1 text-[11.5px] font-semibold text-[#141618]">
              {isEditMode ? "세션 수정" : "세션 복제"}
            </span>
          )}
        </div>

        {/* UNIFIED 1-CANVAS MOOD 2-A BUILDER */}
        <form
          onSubmit={handleSubmit}
          data-testid="new-session-form"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10"
        >
          {/* LEFT: STICKY COVER CANVAS */}
          <div className="space-y-3 lg:col-span-5 lg:sticky lg:top-22 lg:self-start">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] border border-[#141618]/[0.08] bg-[#F4F5F4] shadow-[0_16px_40px_-16px_rgba(20,22,24,0.12)] sm:aspect-[4/3]">
              <img
                src={posterUrl}
                alt="세션 커버"
                onClick={() => setCoverPickerOpen((v) => !v)}
                className="h-full w-full cursor-pointer object-cover"
              />
              <button
                type="button"
                data-testid="builder-cover-toggle"
                onClick={() => setCoverPickerOpen((v) => !v)}
                className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-[#141618]/[0.1] bg-white/88 px-3.5 text-[12px] font-semibold text-[#141618] shadow-sm backdrop-blur-md transition-colors hover:bg-white"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[#3B7A5E]" />
                커버 변경
              </button>
            </div>

            {/* Live Status Line Below Cover */}
            <div className="flex items-center justify-between px-1 text-[12px]">
              <span className="truncate font-jakarta font-bold text-[#3B7A5E]">
                {activePillar.number} {activePillar.en}
                <span className="font-sans font-medium text-[#5E646B]">
                  {" "}
                  · {SPORT_META_CONFIG[sportCategory]?.shortLabel || "웰니스"} ·{" "}
                  {region.trim() || "전국"}
                </span>
              </span>
              <span className="shrink-0 text-[#8E949B]">
                {membersOnly
                  ? "정회원 전용"
                  : isPublicExplore
                    ? "공개 캘린더"
                    : "링크 전용"}
              </span>
            </div>

            {/* Inline Cover Picker Drawer */}
            {coverPickerOpen && (
              <div className="soft-card space-y-3 rounded-[16px] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-[#141618]">커버 선택</span>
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
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#141618] px-3.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#3B7A5E] disabled:opacity-50"
                    >
                      {uploadingCover ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      사진 업로드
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
                      className={`overflow-hidden rounded-[10px] border text-left transition-colors ${
                        posterUrl === preset.url
                          ? "border-[#141618] ring-2 ring-[#141618]"
                          : "border-[#141618]/[0.08]"
                      }`}
                    >
                      <div className="aspect-[4/3] w-full bg-[#F4F5F4]">
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: DIRECT EDITORIAL CANVAS */}
          <div className="space-y-5 lg:col-span-7">
            {/* Editorial Inline Title Input */}
            <div>
              <input
                id="session-title"
                aria-label="세션 제목"
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="세션 제목"
                className="w-full border-b border-[#141618]/[0.14] bg-transparent pb-3 font-display text-[28px] font-bold leading-tight tracking-[-0.035em] text-[#141618] placeholder:text-[#8E949B]/70 transition-colors focus:border-[#141618] focus:outline-none sm:text-[34px]"
              />
            </div>

            {/* 5 WELLNESS PILLARS + SUB-CATEGORY CHIPS */}
            <div className="space-y-3">
              <div
                data-testid="builder-five-pillars"
                className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-5 sm:overflow-visible"
              >
                {WELLNESS_PILLARS.map((pillar) => {
                  const active = pillarId === pillar.id;
                  return (
                    <button
                      key={pillar.id}
                      type="button"
                      data-testid={`builder-pillar-${pillar.id}`}
                      onClick={() => {
                        setPillarId(pillar.id);
                        if (!pillar.categories.includes(sportCategory)) {
                          handleSelectCategory(pillar.categories[0]);
                        }
                      }}
                      className={`shrink-0 rounded-[12px] border px-3 py-2 text-left transition-colors ${
                        active
                          ? "border-[#141618] bg-white shadow-xs"
                          : "border-[#141618]/[0.08] bg-white/70 hover:border-[#141618]/25 hover:bg-white"
                      }`}
                    >
                      <p
                        className={`font-grotesk text-[10px] font-semibold ${
                          active ? "text-[#3B7A5E]" : "text-[#8E949B]"
                        }`}
                      >
                        {pillar.number}
                      </p>
                      <p className="font-jakarta text-[12.5px] font-extrabold text-[#141618]">
                        {pillar.en}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activePillar.categories.map((cat) => {
                  const meta = SPORT_META_CONFIG[cat];
                  const active = sportCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      data-testid={`builder-cat-${cat}`}
                      onClick={() => handleSelectCategory(cat)}
                      className={`min-h-[36px] rounded-full border px-3.5 text-[12px] font-semibold transition-colors ${
                        active
                          ? "border-[#141618] bg-[#141618] text-white"
                          : "border-[#141618]/[0.1] bg-white text-[#5E646B] hover:border-[#141618]/35 hover:text-[#141618]"
                      }`}
                    >
                      {meta.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SOFT FLOATING CARD 1: 일시 */}
            <section className="soft-card space-y-3 rounded-[16px] p-4 sm:p-5">
              <div className="flex items-center gap-2 text-[13px] font-bold text-[#141618]">
                <Calendar className="h-4 w-4 text-[#3B7A5E]" />
                <span>일시</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <input
                  id="session-date"
                  aria-label="날짜"
                  type="date"
                  required
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
                <input
                  id="session-time"
                  aria-label="시작 시간"
                  type="time"
                  required
                  value={timeStr}
                  onChange={(e) => setTimeStr(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
                <DurationSplitInput
                  value={durationMin}
                  onChange={setDurationMin}
                  idPrefix="builder-duration"
                />
              </div>
            </section>

            {/* SOFT FLOATING CARD 2: 장소 */}
            <section className="soft-card space-y-3 rounded-[16px] p-4 sm:p-5">
              <div className="flex items-center gap-2 text-[13px] font-bold text-[#141618]">
                <MapPin className="h-4 w-4 text-[#3B7A5E]" />
                <span>장소</span>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E949B]" />
                <input
                  type="text"
                  data-testid="place-search-input"
                  value={placeQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPlaceQuery(val);
                    if (val.trim().length < 2) setPlaceResults([]);
                  }}
                  placeholder="장소 검색 (광안리, 애월, 서울숲 등)"
                  className={`${inputCls} pl-10`}
                />
                {searchingPlaces && (
                  <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#8E949B]" />
                )}

                {placeResults.length > 0 && (
                  <div
                    data-testid="place-search-results"
                    className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-[12px] border border-[#141618]/[0.14] bg-white shadow-lg divide-y divide-[#141618]/[0.06]"
                  >
                    {placeResults.map((item, idx) => (
                      <button
                        key={`${item.name}-${idx}`}
                        type="button"
                        onClick={() => handleSelectPlace(item)}
                        className="flex w-full items-start justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-[#FCFCFB]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-bold text-[#141618]">
                            {item.name}
                          </p>
                          <p className="truncate text-[11.5px] text-[#5E646B]">
                            {item.address}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-[6px] bg-[#F4F5F4] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#141618]">
                          {item.region}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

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
                    className="rounded-full border border-[#141618]/[0.08] bg-[#FCFCFB] px-3 py-1 text-[11px] font-medium text-[#5E646B] transition-colors hover:border-[#141618]/30 hover:text-[#141618]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <input
                  id="session-location"
                  aria-label="집결지"
                  type="text"
                  required
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="집결지 · 스튜디오명"
                  className={`${inputCls} sm:col-span-2`}
                />
                <input
                  id="session-region"
                  aria-label="지역"
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="지역 (예: 부산·수영)"
                  className={inputCls}
                />
              </div>

              {lat !== null && lng !== null && (
                <MiniPinMap lat={lat} lng={lng} label={locationName || "장소"} />
              )}
            </section>

            {/* SOFT FLOATING CARD 3: 정원 · 참가비 */}
            <section className="soft-card space-y-4 rounded-[16px] p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[13px] font-bold text-[#141618]">
                  <Users className="h-4 w-4 text-[#3B7A5E]" />
                  <span>정원 · 참가비</span>
                </div>
                <span className="rounded-full bg-[#3B7A5E]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#3B7A5E]">
                  수수료 0%
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="w-28">
                  <input
                    id="session-capacity"
                    aria-label="정원"
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#141618]">
                  <input
                    type="checkbox"
                    checked={allowWaitlist}
                    onChange={(e) => setAllowWaitlist(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#141618]"
                  />
                  대기열 사용
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "free", label: "무료" },
                    { id: "paid", label: "유료" },
                    { id: "deposit", label: "보증금" },
                  ] as Array<{ id: PricingType; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`builder-pricing-${opt.id}`}
                    onClick={() => setPricingType(opt.id)}
                    className={`min-h-[40px] rounded-[10px] border px-3 text-[12.5px] font-semibold transition-colors ${
                      pricingType === opt.id
                        ? "border-[#141618] bg-[#141618] text-white"
                        : "border-[#141618]/[0.1] bg-[#FCFCFB] text-[#5E646B] hover:border-[#141618]/35 hover:text-[#141618]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {(pricingType === "paid" || pricingType === "deposit") && (
                <div className="space-y-2.5 border-t border-[#141618]/[0.06] pt-3.5">
                  <input
                    id="session-price"
                    aria-label="금액"
                    type="number"
                    min={1000}
                    step={1000}
                    required
                    value={priceKrw}
                    onChange={(e) => setPriceKrw(Number(e.target.value))}
                    placeholder="금액 (원)"
                    className={`${inputCls} tabular-nums`}
                  />
                  <input
                    id="session-bank"
                    aria-label="입금 계좌번호"
                    type="text"
                    value={bankAccountNotice}
                    onChange={(e) => setBankAccountNotice(e.target.value)}
                    placeholder="계좌번호 (예: 토스뱅크 1000-1234-5678 홍길동)"
                    className={inputCls}
                  />
                  <input
                    id="session-payment-link"
                    aria-label="송금 링크"
                    type="url"
                    value={paymentLink}
                    onChange={(e) => setPaymentLink(e.target.value)}
                    placeholder="토스 · 카카오페이 송금 링크 (https://...)"
                    className={inputCls}
                  />
                </div>
              )}
            </section>

            {/* COLLAPSIBLE OPTIONAL SETTINGS */}
            <section>
              <button
                type="button"
                data-testid="builder-advanced-toggle"
                onClick={() => setAdvancedOpen((v) => !v)}
                className="soft-card flex w-full items-center justify-between rounded-[16px] px-4 py-3.5 text-left transition-colors hover:border-[#141618]/25"
              >
                <span className="text-[13px] font-bold text-[#141618]">
                  상세 옵션 (선택)
                </span>
                {advancedOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#141618]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#5E646B]" />
                )}
              </button>

              {advancedOpen && (
                <div className="soft-card mt-2.5 space-y-4 rounded-[16px] p-4 sm:p-5">
                  <div className="grid grid-cols-2 gap-2 text-[12.5px]">
                    <label className="flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#141618]/[0.08] bg-[#FCFCFB] p-2.5 font-semibold text-[#141618]">
                      <input
                        type="checkbox"
                        checked={approvalRequired}
                        onChange={(e) => setApprovalRequired(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#141618]"
                      />
                      승인제
                    </label>

                    <label className="flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#141618]/[0.08] bg-[#FCFCFB] p-2.5 font-semibold text-[#141618]">
                      <input
                        type="checkbox"
                        checked={membersOnly}
                        onChange={(e) => setMembersOnly(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#141618]"
                      />
                      정회원 전용
                    </label>

                    <label className="flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#141618]/[0.08] bg-[#FCFCFB] p-2.5 font-semibold text-[#141618]">
                      <input
                        type="checkbox"
                        data-testid="toggle-require-waiver"
                        checked={requireWaiver}
                        onChange={(e) => setRequireWaiver(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#141618]"
                      />
                      안전 면책
                    </label>

                    <label className="flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#141618]/[0.08] bg-[#FCFCFB] p-2.5 font-semibold text-[#141618]">
                      <input
                        type="checkbox"
                        data-testid="toggle-public-explore"
                        checked={isPublicExplore && !membersOnly}
                        disabled={membersOnly}
                        onChange={(e) => setIsPublicExplore(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#141618]"
                      />
                      공개 캘린더 노출
                    </label>
                  </div>

                  <div className="space-y-2.5 border-t border-[#141618]/[0.06] pt-4">
                    <input
                      id="opt-subtitle"
                      aria-label="한 줄 소개"
                      type="text"
                      maxLength={120}
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="한 줄 소개"
                      className={inputCls}
                    />
                    <textarea
                      id="opt-description"
                      aria-label="상세 안내"
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="진행 순서 · 준비물"
                      className={inputCls}
                    />
                    <input
                      id="opt-question"
                      aria-label="사전 질문"
                      type="text"
                      maxLength={120}
                      value={customQuestionLabel}
                      onChange={(e) => setCustomQuestionLabel(e.target.value)}
                      placeholder="사전 질문 (예: 평소 페이스)"
                      className={inputCls}
                    />
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        id="opt-meeting-note"
                        aria-label="확정자 상세 집결지"
                        type="text"
                        value={exactMeetingNote}
                        onChange={(e) => setExactMeetingNote(e.target.value)}
                        placeholder="확정자 전용 집결지 메모"
                        className={inputCls}
                      />
                      <input
                        id="opt-openchat"
                        aria-label="오픈채팅 링크"
                        type="url"
                        value={openchatUrl}
                        onChange={(e) => setOpenchatUrl(e.target.value)}
                        placeholder="확정자 오픈채팅 (https://...)"
                        className={inputCls}
                      />
                    </div>
                    <input
                      id="opt-refund"
                      aria-label="환불 안내"
                      type="text"
                      value={refundPolicy}
                      onChange={(e) => setRefundPolicy(e.target.value)}
                      placeholder="취소 · 환불 안내"
                      className={inputCls}
                    />
                  </div>
                </div>
              )}
            </section>

            {/* FULL-WIDTH PILL PUBLISH CTA */}
            <div className="pt-1">
              <button
                type="submit"
                data-testid="publish-session-btn"
                disabled={submitting}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#141618] text-[15px] font-semibold text-white shadow-[0_10px_28px_-10px_rgba(20,22,24,0.38)] transition-colors hover:bg-[#3B7A5E] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEditMode ? "저장" : "세션 발행"}
              </button>
            </div>
          </div>
        </form>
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
        <div className="mx-auto max-w-[960px] px-4 py-16 text-center text-sm text-[#8E949B]">
          불러오는 중...
        </div>
      }
    >
      <NewSessionBuilderContent />
    </Suspense>
  );
}
