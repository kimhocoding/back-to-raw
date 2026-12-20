"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ShieldCheck,
  Lock,
  Image as ImageIcon,
  Upload,
  Loader2,
  Repeat,
  Plus,
  Trash2,
  MapPin,
  Search,
} from "lucide-react";
import { CreateSessionInput, useApp } from "@/lib/store";
import {
  CORE_SPORT_CATEGORIES,
  ClassTimelineStep,
  DEFAULT_WAIVER_TEXT,
  PILLAR_CONFIG,
  PricingType,
  SPORT_META_CONFIG,
  ScheduleType,
  SessionItem,
  SessionPillar,
  SessionType,
  SessionVisibility,
  SportCategory,
  TicketTier,
} from "@/lib/types";
import { PinPickerMap } from "@/components/PinPickerMap";
import { ImageFramingModal } from "@/components/ImageFramingModal";
import { DurationSplitInput } from "@/components/DurationSplitInput";
import { calculateGuestFee, formatPriceLabel } from "@/lib/format";
import { usePgStatus } from "@/lib/usePgStatus";

interface PlaceSearchItem {
  name: string;
  address: string;
  region: string;
  lat: number;
  lng: number;
  category?: string;
}

const POSTER_PRESETS: Array<{ label: string; url: string; sport: SportCategory }> = [
  { label: "한강 러닝", url: "/posters/run-club.jpg", sport: "running" },
  { label: "트레일 능선", url: "/posters/trail-run.jpg", sport: "trail" },
  { label: "하이킹 숲길", url: "/posters/hiking.jpg", sport: "hiking" },
  { label: "HYROX", url: "/posters/hyrox.jpg", sport: "hyrox" },
  { label: "리커버리", url: "/posters/wellness.jpg", sport: "wellness" },
];

function buildDefaultStartLocal(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  d.setHours(19, 30, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function toLocalDateTimeInputValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return buildDefaultStartLocal();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function SessionEditorForm({ editSession }: { editSession?: SessionItem }) {
  const isEditMode = Boolean(editSession);
  const router = useRouter();
  const {
    isLiveMode,
    isAuthenticated,
    openAuthModal,
    myHostProfile,
    sessions,
    getOccurrencesBySessionId,
    isSessionOwner,
    createSession,
    updateSession,
    uploadPoster,
    showToast,
  } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [pendingPosterFile, setPendingPosterFile] = useState<File | null>(null);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const { pgActive } = usePgStatus();

  const isOwnerOfEdited = editSession ? isSessionOwner(editSession.id) : true;

  const myPastSessions = myHostProfile
    ? sessions.filter((s) => s.hostId === myHostProfile.id)
    : [];

  const initPricingType: PricingType = editSession
    ? editSession.pricingType === "sponsor"
      ? "free"
      : editSession.pricingType
    : "free";

  const [sportCategory, setSportCategory] = useState<SportCategory>(
    editSession?.sportCategory ?? "running"
  );
  const [pillar, setPillar] = useState<SessionPillar>(editSession?.pillar ?? "event");
  const [scheduleType, setScheduleType] = useState<ScheduleType>(
    editSession?.scheduleType ?? "short"
  );
  const [visibility, setVisibility] = useState<SessionVisibility>(
    editSession?.visibility ?? "public"
  );
  const [recurrenceLabel, setRecurrenceLabel] = useState(
    editSession?.recurrenceLabel ?? ""
  );
  const [approvalRequired, setApprovalRequired] = useState(
    editSession?.approvalRequired ?? false
  );
  const [cancelDeadlineHours, setCancelDeadlineHours] = useState(
    editSession?.cancelDeadlineHours ?? 24
  );
  const [pricingType, setPricingType] = useState<PricingType>(initPricingType);
  const [priceKrw, setPriceKrw] = useState(
    initPricingType === "free" ? 0 : editSession?.priceKrw ?? 0
  );
  const [posterUrl, setPosterUrl] = useState(
    editSession?.posterUrl ?? "/posters/run-club.jpg"
  );
  const [title, setTitle] = useState(editSession?.title ?? "");
  const [subtitle, setSubtitle] = useState(editSession?.subtitle ?? "");
  const [description, setDescription] = useState(editSession?.description ?? "");
  const [region, setRegion] = useState(editSession?.region ?? "서울·한강");
  const [locationName, setLocationName] = useState(editSession?.locationName ?? "");
  const [lat, setLat] = useState<number>(
    typeof editSession?.lat === "number" ? editSession.lat : 37.5444
  );
  const [lng, setLng] = useState<number>(
    typeof editSession?.lng === "number" ? editSession.lng : 127.0374
  );
  const [showPinPicker, setShowPinPicker] = useState(false);

  // Place search state (Kakao Local -> OSM Nominatim fallback)
  const [placeQuery, setPlaceQuery] = useState("");
  const [placeResults, setPlaceResults] = useState<PlaceSearchItem[]>([]);
  const [placeSearching, setPlaceSearching] = useState(false);
  const [placeSearched, setPlaceSearched] = useState(false);

  const [startsAtLocal, setStartsAtLocal] = useState(() =>
    editSession ? toLocalDateTimeInputValue(editSession.startsAt) : buildDefaultStartLocal()
  );
  const [durationMin, setDurationMin] = useState(editSession?.durationMin ?? 90);
  const [capacity, setCapacity] = useState(editSession?.capacity ?? 16);
  const [curriculum, setCurriculum] = useState<Array<{ title: string; offsetDays: number }>>([]);
  const [paceGroupsText, setPaceGroupsText] = useState(
    editSession?.sportMeta.paceGroups?.length
      ? editSession.sportMeta.paceGroups.join(", ")
      : ""
  );
  const [distanceKm, setDistanceKm] = useState(
    editSession?.sportMeta.distanceKm ? String(editSession.sportMeta.distanceKm) : ""
  );
  const [elevationGainM, setElevationGainM] = useState(
    editSession?.sportMeta.elevationGainM
      ? String(editSession.sportMeta.elevationGainM)
      : ""
  );
  const [difficulty, setDifficulty] = useState<"" | "입문" | "초중급" | "중급" | "상급">(
    editSession?.sportMeta.difficulty ?? ""
  );
  const [intensity, setIntensity] = useState<"" | "1" | "2" | "3" | "4" | "5">(
    editSession?.sportMeta.intensity
      ? (String(editSession.sportMeta.intensity) as "1" | "2" | "3" | "4" | "5")
      : ""
  );
  const [customQuestionLabel, setCustomQuestionLabel] = useState(
    editSession?.customQuestionLabel ?? ""
  );
  const [bankAccountNotice, setBankAccountNotice] = useState(
    editSession?.bankAccountNotice ?? myHostProfile?.bankInfo ?? ""
  );
  const [openchatUrl, setOpenchatUrl] = useState(editSession?.openchatUrl ?? "");
  const [exactMeetingNote, setExactMeetingNote] = useState(
    editSession?.exactMeetingNote ?? ""
  );
  const [waiverText, setWaiverText] = useState(
    editSession?.waiverText || DEFAULT_WAIVER_TEXT
  );
  const [targetAudience, setTargetAudience] = useState(
    editSession?.classDetails?.targetAudience ?? ""
  );
  const [timelineSteps, setTimelineSteps] = useState<ClassTimelineStep[]>(
    editSession?.classDetails?.timeline?.length ? editSession.classDetails.timeline : []
  );
  const [includedItemsText, setIncludedItemsText] = useState(
    editSession?.classDetails?.includedItems?.length
      ? editSession.classDetails.includedItems.join(", ")
      : ""
  );
  const [bringItemsText, setBringItemsText] = useState(
    editSession?.classDetails?.bringItems?.length
      ? editSession.classDetails.bringItems.join(", ")
      : ""
  );
  const [useMultiTiers, setUseMultiTiers] = useState(
    Boolean(editSession?.ticketTiers && editSession.ticketTiers.length > 0)
  );
  const [showDetailAccordion, setShowDetailAccordion] = useState(() =>
    Boolean(
      editSession &&
        (editSession.recurrenceLabel ||
          editSession.sportMeta.paceGroups?.length ||
          editSession.sportMeta.distanceKm ||
          editSession.sportMeta.elevationGainM ||
          editSession.sportMeta.difficulty ||
          editSession.sportMeta.intensity ||
          editSession.classDetails?.targetAudience ||
          editSession.classDetails?.timeline?.length ||
          editSession.classDetails?.includedItems?.length ||
          editSession.classDetails?.bringItems?.length)
    )
  );
  const [showAdvancedAccordion, setShowAdvancedAccordion] = useState(() =>
    Boolean(
      editSession &&
        (editSession.customQuestionLabel ||
          editSession.openchatUrl ||
          editSession.exactMeetingNote)
    )
  );
  const [ticketTiers, setTicketTiers] = useState<TicketTier[]>(
    editSession?.ticketTiers && editSession.ticketTiers.length > 0
      ? editSession.ticketTiers
      : [
          {
            id: "tier-single",
            name: "1회 체험 수강권",
            priceKrw: 35000,
            capacity: 10,
            description: "원데이 실전 코칭 1회 + 1:1 피드백 노트",
            sessionsCount: 1,
          },
        ]
  );

  const handlePlaceSearch = async () => {
    const q = placeQuery.trim();
    if (q.length < 2) {
      showToast("2글자 이상 장소명을 입력해 주세요.", "dark");
      return;
    }
    setPlaceSearching(true);
    try {
      const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}`);
      if (!res.ok) {
        showToast("장소 검색 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.", "error");
        return;
      }
      const data = (await res.json()) as {
        ok: boolean;
        items?: PlaceSearchItem[];
      };
      setPlaceResults(data.items ?? []);
      setPlaceSearched(true);
    } catch {
      showToast("장소 검색 중 네트워크 오류가 발생했습니다.", "error");
    } finally {
      setPlaceSearching(false);
    }
  };

  const handleSelectPlace = (item: PlaceSearchItem) => {
    setLat(item.lat);
    setLng(item.lng);
    setLocationName(item.name);
    if (item.region) setRegion(item.region);
    setShowPinPicker(true);
    setPlaceResults([]);
    setPlaceSearched(false);
    showToast(`지도 핀이 "${item.name}" 위치로 설정되었습니다.`, "volt");
  };

  const paceGroupsPlaceholder =
    sportCategory === "hiking"
      ? "예: 입문 산행 그룹, 중급 템포 그룹"
      : sportCategory === "hyrox"
        ? "예: 솔로 오픈, 더블스 2인 로테이션, 입문 스케일링"
        : sportCategory === "wellness"
          ? "예: 러너 리커버리, 전신 모빌리티"
          : "예: 5분 페이스, 5분 30초 페이스, 6분 페이스";

  const handleSportChange = (next: SportCategory) => {
    setSportCategory(next);
    const match = POSTER_PRESETS.find((p) => p.sport === next);
    if (match) setPosterUrl(match.url);
  };

  const handleLoadFromPastSession = (pastId: string) => {
    const past = myPastSessions.find((s) => s.id === pastId);
    if (!past) return;
    setTitle(past.title);
    setSubtitle(past.subtitle ?? "");
    setDescription(past.description ?? "");
    setPosterUrl(past.posterUrl);
    setSportCategory(past.sportCategory);
    setPillar(past.pillar);
    setScheduleType(past.scheduleType);
    setVisibility(past.visibility ?? "public");
    setRecurrenceLabel(past.recurrenceLabel ?? "");
    setApprovalRequired(past.approvalRequired);
    const fallbackFree =
      past.pricingType === "sponsor" ||
      (!pgActive && (past.pricingType === "paid" || past.pricingType === "deposit"));
    setPricingType(fallbackFree ? "free" : past.pricingType);
    setPriceKrw(fallbackFree ? 0 : past.priceKrw);
    setRegion(past.region);
    setLocationName(past.locationName);
    if (typeof past.lat === "number" && typeof past.lng === "number") {
      setLat(past.lat);
      setLng(past.lng);
    }
    setDurationMin(past.durationMin || 90);
    setCapacity(past.capacity);
    setPaceGroupsText(
      past.sportMeta.paceGroups?.length ? past.sportMeta.paceGroups.join(", ") : ""
    );
    setDistanceKm(
      past.sportMeta.distanceKm ? String(past.sportMeta.distanceKm) : ""
    );
    setElevationGainM(
      past.sportMeta.elevationGainM ? String(past.sportMeta.elevationGainM) : ""
    );
    setDifficulty(past.sportMeta.difficulty ?? "");
    setIntensity(
      past.sportMeta.intensity
        ? (String(past.sportMeta.intensity) as "1" | "2" | "3" | "4" | "5")
        : ""
    );
    setCustomQuestionLabel(past.customQuestionLabel ?? "");
    setBankAccountNotice(past.bankAccountNotice || myHostProfile?.bankInfo || "");
    setOpenchatUrl(past.openchatUrl ?? "");
    setExactMeetingNote(past.exactMeetingNote ?? "");
    setWaiverText(past.waiverText || DEFAULT_WAIVER_TEXT);
    setCancelDeadlineHours(past.cancelDeadlineHours ?? 24);
    setTargetAudience(past.classDetails?.targetAudience ?? "");
    setTimelineSteps(
      past.classDetails?.timeline?.length ? past.classDetails.timeline : []
    );
    setIncludedItemsText(
      past.classDetails?.includedItems?.length
        ? past.classDetails.includedItems.join(", ")
        : ""
    );
    setBringItemsText(
      past.classDetails?.bringItems?.length
        ? past.classDetails.bringItems.join(", ")
        : ""
    );
    const pastOccs = getOccurrencesBySessionId(past.id);
    if (past.scheduleType === "regular" && pastOccs.length > 0) {
      const baseMs = new Date(pastOccs[0].startsAt).getTime();
      setCurriculum(
        pastOccs.map((occ, idx) => {
          const diffDays = Number.isNaN(baseMs)
            ? idx * 7
            : Math.max(
                0,
                Math.round(
                  (new Date(occ.startsAt).getTime() - baseMs) / (1000 * 60 * 60 * 24)
                )
              );
          return { title: occ.title, offsetDays: diffDays };
        })
      );
    } else {
      setCurriculum([]);
    }
    if (past.ticketTiers?.length) {
      setTicketTiers(past.ticketTiers);
      setUseMultiTiers(true);
    } else {
      setUseMultiTiers(false);
    }
    const hasDetailData = Boolean(
      past.recurrenceLabel ||
        pastOccs.length > 0 ||
        past.sportMeta.paceGroups?.length ||
        past.sportMeta.distanceKm ||
        past.sportMeta.elevationGainM ||
        past.sportMeta.difficulty ||
        past.sportMeta.intensity ||
        past.classDetails?.targetAudience ||
        past.classDetails?.timeline?.length ||
        past.classDetails?.includedItems?.length ||
        past.classDetails?.bringItems?.length
    );
    setShowDetailAccordion(hasDetailData);
    setShowAdvancedAccordion(
      Boolean(past.customQuestionLabel || past.openchatUrl || past.exactMeetingNote)
    );
    showToast(`"${past.title}" 설정을 1클릭 불러왔습니다! 날짜만 확인해 주세요.`, "volt");
  };

  const handlePillarChange = (next: SessionPillar) => {
    setPillar(next);
    setUseMultiTiers(false);
    if (next === "event") {
      setScheduleType("short");
      setVisibility("public");
      setPricingType("free");
      setPriceKrw(0);
    } else if (next === "class") {
      setVisibility("public");
      if (pgActive) {
        setPricingType("paid");
        setPriceKrw(35000);
      } else {
        setPricingType("free");
        setPriceKrw(0);
      }
    } else {
      setScheduleType("regular");
      if (pgActive) {
        setPricingType("deposit");
        setPriceKrw(5000);
      } else {
        setPricingType("free");
        setPriceKrw(0);
      }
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
          ? curriculum
              .filter((item) => item.title.trim().length > 0)
              .map((item) => {
                const d = new Date(baseStart);
                d.setDate(d.getDate() + item.offsetDays);
                return {
                  title: item.title.trim(),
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

      const effectivePricingType: PricingType =
        !pgActive && (pricingType === "paid" || pricingType === "deposit")
          ? "free"
          : pricingType;
      const effectivePriceKrw = effectivePricingType === "free" ? 0 : priceKrw;
      const effectiveScheduleType: ScheduleType =
        pillar === "event" ? "short" : scheduleType;
      const effectiveVisibility: SessionVisibility =
        pillar === "crew" ? visibility : "public";
      const parsedBringItems = bringItemsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const parsedIncludedItems = includedItemsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const cleanedTimeline = timelineSteps
        .map((st) => ({
          time: st.time.trim(),
          title: st.title.trim(),
          detail: st.detail?.trim() || undefined,
        }))
        .filter((st) => st.title.length > 0);
      const cleanedTiers: TicketTier[] =
        pillar === "class" &&
        effectivePricingType === "paid" &&
        pgActive &&
        useMultiTiers
          ? ticketTiers
              .filter((t) => t.name.trim().length > 0)
              .map((t, idx) => ({
                ...t,
                id: t.id || `tier-${idx + 1}`,
                name: t.name.trim(),
                priceKrw: Math.max(0, Number(t.priceKrw) || 0),
                capacity: Math.max(1, Number(t.capacity) || capacity),
              }))
          : [];

      const payload: CreateSessionInput = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        description: description.trim(),
        posterUrl,
        sportCategory,
        sessionType: mappedSessionType,
        pillar,
        scheduleType: effectiveScheduleType,
        visibility: effectiveVisibility,
        approvalRequired,
        isSponsored: false,
        inviteCode: "",
        cancelDeadlineHours,
        recurrenceLabel: effectiveScheduleType === "regular" ? recurrenceLabel.trim() : "",
        occurrences:
          !isEditMode && effectiveScheduleType === "regular" ? builtOccurrences : [],
        pricingType: effectivePricingType,
        feePayer: "guest" as const,
        priceKrw:
          cleanedTiers.length > 0 && effectivePricingType === "paid"
            ? Math.min(...cleanedTiers.map((t) => t.priceKrw))
            : effectivePriceKrw,
        ticketTiers: cleanedTiers,
        classDetails:
          pillar === "class"
            ? {
                ...(targetAudience.trim()
                  ? { targetAudience: targetAudience.trim() }
                  : {}),
                ...(effectiveScheduleType === "short" && cleanedTimeline.length > 0
                  ? { timeline: cleanedTimeline }
                  : {}),
                ...(parsedIncludedItems.length > 0
                  ? { includedItems: parsedIncludedItems }
                  : {}),
                ...(parsedBringItems.length > 0
                  ? { bringItems: parsedBringItems }
                  : {}),
              }
            : pillar === "event" && parsedBringItems.length > 0
              ? { bringItems: parsedBringItems }
              : {},
        bankAccountNotice: bankAccountNotice.trim(),
        refundPolicy:
          effectivePricingType === "deposit"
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
        waiverText: waiverText.trim() || DEFAULT_WAIVER_TEXT,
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
            (sportCategory === "trail" || sportCategory === "hiking") && difficulty
              ? difficulty
              : undefined,
          environment:
            sportCategory === "hyrox" || sportCategory === "wellness" ? "실내" : "실외",
          intensity:
            (sportCategory === "hyrox" || sportCategory === "wellness") && intensity
              ? (Number(intensity) as 1 | 2 | 3 | 4 | 5)
              : undefined,
        },
        customQuestionLabel: customQuestionLabel.trim() || undefined,
        openchatUrl: openchatUrl.trim(),
        exactMeetingNote: exactMeetingNote.trim(),
      };

      if (isEditMode && editSession) {
        const res = await updateSession(editSession.id, payload);
        if (res.ok) {
          router.push(`/studio/sessions/${editSession.id}`);
        }
      } else {
        const created = await createSession(payload);
        if (created) {
          router.push(`/studio/sessions/${created.id}`);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    "w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]";

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 pb-24 sm:px-6 md:pb-12">
      {!isEditMode && isAuthenticated && !myHostProfile && (
        <div
          data-testid="studio-new-host-banner"
          className="mb-6 flex flex-col gap-3 rounded-[8px] border border-[#0E0F10] bg-[#0E0F10] px-4 py-3.5 text-white sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-[13px] leading-snug">
            <strong className="inline-flex items-center gap-1.5 text-white">
              <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
              추천 · 30초 설정:
            </strong>{" "}
            먼저 나만의 호스트명과{" "}
            <code className="rounded-[4px] bg-white/15 px-1.5 py-0.5 font-mono text-[11.5px] text-white">
              /@handle
            </code>
            을 등록하면 더 완성도 높은 캘린더로 오픈됩니다.
          </p>
          <Link
            href="/studio"
            className="inline-flex shrink-0 items-center gap-1 self-start rounded-[6px] bg-white px-3.5 py-1.5 text-[12px] font-bold text-[#0E0F10] transition-colors hover:bg-[#E8451E] hover:text-white sm:self-auto"
          >
            호스트 등록 먼저 하기 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#0E0F10] pb-4">
        <div className="flex items-center gap-3">
          <Link
            href={isEditMode && editSession ? `/studio/sessions/${editSession.id}` : "/studio"}
            aria-label={isEditMode ? "세션 콘솔로 돌아가기" : "호스트 스튜디오로 돌아가기"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[11.5px] font-medium text-[#5A5D62]">
              {isEditMode && editSession
                ? `기존 공유 링크(/s/${editSession.slug})는 그대로 유지됩니다`
                : `${myHostProfile?.name ?? "신규 호스트"} 캘린더 · 월 0원`}
            </p>
            <h1 className="font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10]">
              {isEditMode ? "세션 수정" : "새 세션 만들기"}
            </h1>
          </div>
        </div>

        {!isEditMode && myPastSessions.length > 0 && (
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) handleLoadFromPastSession(e.target.value);
            }}
            className="rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:outline-none"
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

      {/* 2-COL SWISS TRACK EVENT BUILDER */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Sticky 4:3 Cover Picker (Zero Stickers on Photo) */}
        <div className="min-w-0 lg:col-span-5">
          <div className="lg:sticky lg:top-20 space-y-4">
            <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white">
              <div className="aspect-[4/3] w-full bg-[#EEEDE8]">
                <img src={posterUrl} alt="세션 커버" className="h-full w-full object-cover" />
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-[#E6E5E0] bg-[#F5F4F0] px-4 py-2.5 text-[12px]">
                <span className="font-semibold text-[#5A5D62]">
                  {PILLAR_CONFIG[pillar].label} · {SPORT_META_CONFIG[sportCategory].label}
                </span>
                <span className="font-display font-extrabold tabular-nums text-[#0E0F10]">
                  {pillar === "class" &&
                  pricingType === "paid" &&
                  pgActive &&
                  useMultiTiers &&
                  ticketTiers.length > 0
                    ? `${Math.min(...ticketTiers.map((t) => Number(t.priceKrw) || 0)).toLocaleString("ko-KR")}원~`
                    : formatPriceLabel(pricingType, priceKrw)}
                </span>
              </div>
            </div>

            <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#5A5D62]">
                  <ImageIcon className="h-3.5 w-3.5" /> 커버 이미지 선택 (4:3)
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#E8451E]">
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
                {POSTER_PRESETS.map((p) => {
                  const active = posterUrl === p.url;
                  return (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => setPosterUrl(p.url)}
                      className="group space-y-1 text-left focus-visible:outline-none"
                    >
                      <div
                        className={`aspect-[4/3] overflow-hidden rounded-[6px] border-2 bg-[#EEEDE8] transition-colors ${
                          active
                            ? "border-[#0E0F10] ring-1 ring-[#0E0F10]"
                            : "border-transparent opacity-75 group-hover:border-[#DCDAD3] group-hover:opacity-100"
                        }`}
                      >
                        <img src={p.url} alt={p.label} className="h-full w-full object-cover" />
                      </div>
                      <p
                        className={`truncate text-[10.5px] ${
                          active
                            ? "font-bold text-[#0E0F10]"
                            : "font-medium text-[#5A5D62]"
                        }`}
                      >
                        {p.label}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Swiss Event Builder */}
        <div className="min-w-0 lg:col-span-7 space-y-5">
          {/* STEP 1: WHAT ARE YOU HOSTING? (3-Pillar Conditional Builder) */}
          <div className="rounded-[8px] border border-[#0E0F10] bg-white p-5 space-y-4">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#5A5D62]">
                <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                STEP 1 · 무엇을 여시나요?
              </p>
              <p className="mt-1 text-[12px] text-[#5A5D62]">
                유형을 고르면 해당 운영에 꼭 필요한 항목만 자동으로 정리됩니다.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {(["event", "crew", "class"] as SessionPillar[]).map((pid) => {
                  const cfg = PILLAR_CONFIG[pid];
                  const active = pillar === pid;
                  const stepTitle =
                    pid === "event"
                      ? "이벤트 · 원데이"
                      : pid === "crew"
                        ? "크루 · 정기 모임"
                        : "클래스 · 코칭·수업";
                  return (
                    <button
                      key={pid}
                      type="button"
                      data-testid={`builder-pillar-${pid}`}
                      onClick={() => handlePillarChange(pid)}
                      className={`flex flex-col items-start rounded-[6px] border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                        active
                          ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                          : "border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10] hover:border-[#0E0F10] hover:bg-white"
                      }`}
                    >
                      <span
                        className={`inline-flex items-center gap-1.5 text-[12.5px] font-bold ${
                          active ? "text-white" : "text-[#0E0F10]"
                        }`}
                      >
                        {active && (
                          <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                        )}
                        {stepTitle}
                      </span>
                      <span
                        className={`mt-1.5 text-[11px] leading-snug ${
                          active ? "text-white/75" : "text-[#5A5D62]"
                        }`}
                      >
                        {cfg.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {pillar !== "event" && (
              <div className="flex flex-col gap-3 border-t border-[#E6E5E0] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[12px] font-bold text-[#0E0F10]">2. 단기 / 정기 코스 구분</p>
                  <p className="text-[11.5px] text-[#5A5D62]">
                    정기 선택 시 회차별 일정 · 회차별 출석부 · 번개 모임 개설이 활성화됩니다.
                  </p>
                </div>
                <div className="inline-flex shrink-0 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-1">
                  <button
                    type="button"
                    onClick={() => setScheduleType("short")}
                    className={`rounded-[4px] px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                      scheduleType === "short"
                        ? "bg-[#0E0F10] text-white"
                        : "text-[#5A5D62] hover:text-[#0E0F10]"
                    }`}
                  >
                    단기 (1회)
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleType("regular")}
                    className={`inline-flex items-center gap-1 rounded-[4px] px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                      scheduleType === "regular"
                        ? "bg-[#0E0F10] text-white"
                        : "text-[#5A5D62] hover:text-[#0E0F10]"
                    }`}
                  >
                    <Repeat className="h-3.5 w-3.5" /> 정기 코스
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Core 4-Area Sport Selector */}
          <div className="flex flex-wrap gap-1.5">
            {CORE_SPORT_CATEGORIES.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSportChange(key)}
                className={`rounded-[6px] border px-3.5 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                  sportCategory === key
                    ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                    : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                }`}
              >
                {SPORT_META_CONFIG[key].label}
              </button>
            ))}
          </div>

          {/* Title & Subtitle Input */}
          <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-5 space-y-2.5">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="세션 이름 (예: 성수 서울숲 새벽 6K 템포런)"
              className="w-full bg-transparent font-display text-[22px] sm:text-[24px] font-extrabold tracking-[-0.03em] text-[#0E0F10] placeholder:text-[#C5C7CC] outline-none"
            />
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="한 줄 요약 (예: 페이스별 3그룹 · 출석 시 보증금 전액 환급)"
              className="w-full bg-transparent text-[14px] text-[#5A5D62] placeholder:text-[#A5A8AE] outline-none"
            />
          </div>

          {/* Date, Time & Location Card */}
          <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                  시작 일시 <span className="text-[#E8451E]">*</span>
                </label>
                <input
                  type="datetime-local"
                  required
                  value={startsAtLocal}
                  onChange={(e) => setStartsAtLocal(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="session-duration-hours"
                  className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]"
                >
                  소요시간
                </label>
                <DurationSplitInput
                  idPrefix="session-duration"
                  value={durationMin}
                  onChange={setDurationMin}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                  정원(명)
                </label>
                <input
                  type="number"
                  min={2}
                  max={200}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div className="sm:col-span-4">
                <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                  지역
                </label>
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-5">
                <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                  집결지명 <span className="text-[#E8451E]">*</span>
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

            {/* Place Search -> Auto Map Pin Drop */}
            <div className="space-y-2 border-t border-[#E6E5E0] pt-3.5">
              <label
                htmlFor="place-search-input"
                className="block text-[12px] font-semibold text-[#5A5D62]"
              >
                장소 검색으로 지도 핀 자동 찍기
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E9298]" />
                  <input
                    id="place-search-input"
                    type="text"
                    value={placeQuery}
                    onChange={(e) => setPlaceQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handlePlaceSearch();
                      }
                    }}
                    placeholder="역, 공원, 산 입구, 스튜디오명 검색 (예: 서울숲역, 반포 한강공원)"
                    className={`${inputCls} pl-8.5`}
                  />
                </div>
                <button
                  type="button"
                  data-testid="place-search-btn"
                  disabled={placeSearching}
                  onClick={() => void handlePlaceSearch()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-60"
                >
                  {placeSearching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                  검색
                </button>
              </div>

              {placeResults.length > 0 && (
                <div
                  data-testid="place-search-results"
                  className="overflow-hidden rounded-[6px] border border-[#0E0F10]/20 bg-white divide-y divide-[#E6E5E0]"
                >
                  {placeResults.map((item, idx) => (
                    <button
                      key={`${item.name}-${item.lat}-${item.lng}-${idx}`}
                      type="button"
                      onClick={() => handleSelectPlace(item)}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[#F5F4F0]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[13px] font-bold text-[#0E0F10]">
                            {item.name}
                          </span>
                          {item.category && (
                            <span className="shrink-0 rounded-[4px] border border-[#E6E5E0] bg-[#F5F4F0] px-1.5 py-0.5 text-[10px] font-medium text-[#5A5D62]">
                              {item.category}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[11.5px] text-[#5A5D62]">
                          {item.address || item.region}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-[#DCDAD3] bg-white px-2 py-1 text-[11px] font-semibold text-[#0E0F10]">
                        <MapPin className="h-3 w-3 text-[#E8451E]" /> 핀 찍기
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {placeSearched && placeResults.length === 0 && (
                <p className="rounded-[6px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/50 px-3.5 py-2.5 text-[12px] text-[#5A5D62]">
                  검색 결과가 없습니다. 다른 키워드로 검색하거나 아래 지도를 열어 직접 핀을 찍어주세요.
                </p>
              )}
            </div>

            {/* 5-Second Map Pin Picker */}
            <div className="border-t border-[#E6E5E0] pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowPinPicker((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] hover:bg-[#0E0F10] hover:text-white"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {showPinPicker ? "지도 핀 접기" : "지도에서 집결지 핀 찍기"}
                </button>
                <span className="font-mono text-[11px] tabular-nums text-[#8E9298]">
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
              <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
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

          {/* Event Options (Visibility + 2-Choice Approval + 3-Choice Pricing + Multi-Tier inside Paid Class) */}
          <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-5 space-y-5">
            <p className="text-[13.5px] font-bold text-[#0E0F10]">모집 방식 · 참가비 설정</p>

            {/* 2-Choice Visibility Cards (Crew Pillar Only) */}
            {pillar === "crew" && (
              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-[#5A5D62]">공개 범위</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    data-testid="visibility-public"
                    onClick={() => setVisibility("public")}
                    className={`rounded-[6px] border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                      visibility === "public"
                        ? "border-[#0E0F10] bg-[#F5F4F0]"
                        : "border-[#DCDAD3] bg-white hover:border-[#0E0F10]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-[#0E0F10]">
                        전체 공개 (누구나 · 게스트 환영)
                      </span>
                      {visibility === "public" && (
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#0E0F10] px-2 py-0.5 text-[10px] font-bold text-white">
                          <Check className="h-3 w-3 text-[#E8451E]" /> 선택됨
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#5A5D62]">
                      서울 메인 탐색 피드와 지도에 노출되어 누구나 자유롭게 참여할 수 있습니다.
                    </p>
                  </button>

                  <button
                    type="button"
                    data-testid="visibility-members-only"
                    onClick={() => setVisibility("members_only")}
                    className={`rounded-[6px] border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                      visibility === "members_only"
                        ? "border-[#0E0F10] bg-[#F5F4F0]"
                        : "border-[#DCDAD3] bg-white hover:border-[#0E0F10]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-[#0E0F10]">
                        크루 정회원 전용
                      </span>
                      {visibility === "members_only" && (
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#0E0F10] px-2 py-0.5 text-[10px] font-bold text-white">
                          <Check className="h-3 w-3 text-[#E8451E]" /> 선택됨
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#5A5D62]">
                      승인된 크루 정회원만 신청할 수 있으며, 크루 홈 캘린더와 전용 링크로 운영됩니다.
                    </p>
                  </button>
                </div>
              </div>
            )}

            {/* Clear 2-Choice Approval Mode Cards */}
            <div className="space-y-2">
              <p className="text-[12px] font-semibold text-[#5A5D62]">신청 확정 방식</p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  data-testid="approval-mode-fcfs"
                  onClick={() => setApprovalRequired(false)}
                  className={`rounded-[6px] border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                    !approvalRequired
                      ? "border-[#0E0F10] bg-[#F5F4F0]"
                      : "border-[#DCDAD3] bg-white hover:border-[#0E0F10]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-[#0E0F10]">
                      선착순 즉시 확정
                    </span>
                    {!approvalRequired && (
                      <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#0E0F10] px-2 py-0.5 text-[10px] font-bold text-white">
                        <Check className="h-3 w-3 text-[#E8451E]" /> 선택됨
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#5A5D62]">
                    신청(유료·보증금은 결제) 즉시 자리가 확정되며, 정원 마감 시 자동으로 대기 접수됩니다.
                  </p>
                </button>

                <button
                  type="button"
                  data-testid="approval-mode-host"
                  onClick={() => setApprovalRequired(true)}
                  className={`rounded-[6px] border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                    approvalRequired
                      ? "border-[#0E0F10] bg-[#F5F4F0]"
                      : "border-[#DCDAD3] bg-white hover:border-[#0E0F10]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-[#0E0F10]">
                      호스트 승인 후 확정
                    </span>
                    {approvalRequired && (
                      <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#0E0F10] px-2 py-0.5 text-[10px] font-bold text-white">
                        <Check className="h-3 w-3 text-[#E8451E]" /> 선택됨
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#5A5D62]">
                    신청자의 프로필·출석률·답변을 확인한 뒤 호스트가 직접 승인하여 참여를 확정합니다.
                  </p>
                </button>
              </div>
            </div>

            {/* Simplified 3-Choice Pricing (Free / Deposit / Paid) with PG Review Gate */}
            <div className="space-y-2.5">
              <p className="text-[12px] font-semibold text-[#5A5D62]">참가비 유형</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "free", label: "무료" },
                    { id: "deposit", label: "보증금" },
                    { id: "paid", label: "유료" },
                  ] as Array<{ id: PricingType; label: string }>
                ).map((p) => {
                  const lockedByPg = !pgActive && (p.id === "deposit" || p.id === "paid");
                  const isActive = !lockedByPg && pricingType === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`pricing-btn-${p.id}`}
                      aria-disabled={lockedByPg}
                      onClick={() => {
                        if (lockedByPg) {
                          showToast("PG 심사 완료 후 오픈 예정입니다.", "dark");
                          return;
                        }
                        setPricingType(p.id);
                        if (p.id === "free") {
                          setPriceKrw(0);
                          setUseMultiTiers(false);
                        } else if (p.id === "deposit") {
                          setUseMultiTiers(false);
                          if (priceKrw === 0) setPriceKrw(5000);
                        } else if (p.id === "paid" && priceKrw === 0) {
                          setPriceKrw(30000);
                        }
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-[6px] border py-2.5 text-[12.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                        lockedByPg
                          ? "cursor-not-allowed border-[#E6E5E0] bg-[#F5F4F0]/60 text-[#8E9298]"
                          : isActive
                            ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                            : "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                      }`}
                    >
                      <span>{p.label}</span>
                      {lockedByPg && (
                        <span className="rounded-[4px] border border-[#DCDAD3] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5A5D62]">
                          준비중
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {!pgActive && (
                <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-3.5 py-3 text-[11.5px] leading-relaxed text-[#5A5D62]">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-[#0E0F10]">
                    <span className="h-[5px] w-[5px] shrink-0 bg-[#E8451E]" aria-hidden="true" />
                    결제 기능 PG 심사 진행 중
                  </p>
                  <p className="mt-1">
                    유료 티켓(호스트 100% 정산 · 게스트 부담 7%/10%)과 노쇼 방지 보증금(수수료 0%)은 PG 심사 완료 즉시 오픈됩니다. 지금은 무료 세션 개설과 신청을 바로 이용할 수 있습니다.
                  </p>
                </div>
              )}
            </div>

            {pgActive && (pricingType === "deposit" || pricingType === "paid") && (
              <div className="space-y-4">
                {/* Single Price vs Multi Ticket Tiers Toggle (Paid Class + Active PG Only) */}
                {pillar === "class" && pricingType === "paid" && (
                  <div className="flex flex-col gap-2 border-t border-[#E6E5E0] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[12px] font-bold text-[#0E0F10]">수강권 가격 구성</p>
                      <p className="text-[11px] text-[#5A5D62]">
                        1회 체험권 · 4주 정규 패키지 등 여러 수강권을 제공하려면 다중 티어를 선택하세요.
                      </p>
                    </div>
                    <div className="inline-flex shrink-0 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-1">
                      <button
                        type="button"
                        data-testid="pricing-mode-single"
                        onClick={() => setUseMultiTiers(false)}
                        className={`rounded-[4px] px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
                          !useMultiTiers
                            ? "bg-[#0E0F10] text-white"
                            : "text-[#5A5D62] hover:text-[#0E0F10]"
                        }`}
                      >
                        단일 가격
                      </button>
                      <button
                        type="button"
                        data-testid="pricing-mode-tiers"
                        onClick={() => setUseMultiTiers(true)}
                        className={`rounded-[4px] px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
                          useMultiTiers
                            ? "bg-[#0E0F10] text-white"
                            : "text-[#5A5D62] hover:text-[#0E0F10]"
                        }`}
                      >
                        다중 티켓 티어
                      </button>
                    </div>
                  </div>
                )}

                {pillar === "class" && pricingType === "paid" && useMultiTiers ? (
                  <div data-testid="ticket-tiers-editor" className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12px] font-bold text-[#0E0F10]">
                        다중 티켓 티어 (1회 체험권 · 패키지 · 얼리버드 등)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setTicketTiers((prev) => [
                            ...prev,
                            {
                              id: `tier-${Date.now()}`,
                              name: `${prev.length + 1}번 수강권`,
                              priceKrw: 35000,
                              capacity: 8,
                              description: "",
                              sessionsCount: 1,
                            },
                          ])
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-2.5 py-1 text-[11.5px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                      >
                        <Plus className="h-3 w-3" /> 티어 추가
                      </button>
                    </div>

                    <div className="space-y-2">
                      {ticketTiers.map((tier, idx) => (
                        <div
                          key={tier.id}
                          className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0]/60 p-3 space-y-2"
                        >
                          <div className="grid gap-2 sm:grid-cols-12">
                            <input
                              type="text"
                              value={tier.name}
                              onChange={(e) =>
                                setTicketTiers((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, name: e.target.value } : item
                                  )
                                )
                              }
                              placeholder="티어명 (예: 4주 정규 패키지)"
                              className="sm:col-span-5 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#0E0F10]"
                            />
                            <input
                              type="number"
                              step={1000}
                              min={0}
                              value={tier.priceKrw}
                              onChange={(e) =>
                                setTicketTiers((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? { ...item, priceKrw: Number(e.target.value) }
                                      : item
                                  )
                                )
                              }
                              placeholder="가격(원)"
                              className="sm:col-span-3 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 py-1.5 text-[12px] tabular-nums text-[#0E0F10]"
                            />
                            <div className="sm:col-span-4 flex items-center gap-1.5">
                              <input
                                type="number"
                                min={1}
                                value={tier.capacity}
                                onChange={(e) =>
                                  setTicketTiers((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? { ...item, capacity: Number(e.target.value) }
                                        : item
                                    )
                                  )
                                }
                                placeholder="정원"
                                className="w-full rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 py-1.5 text-[12px] tabular-nums text-[#0E0F10]"
                              />
                              {ticketTiers.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setTicketTiers((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  aria-label="티어 삭제"
                                  className="rounded-[6px] p-1.5 text-[#8E9298] hover:text-[#E8451E]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          <input
                            type="text"
                            value={tier.description ?? ""}
                            onChange={(e) =>
                              setTicketTiers((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, description: e.target.value } : item
                                )
                              )
                            }
                            placeholder="티어 혜택 요약 (예: 4회 수강 + 1:1 영상 피드백 포함)"
                            className="w-full rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 py-1.5 text-[12px] text-[#5A5D62]"
                          />
                        </div>
                      ))}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                        정산·계좌이체 안내
                      </label>
                      <input
                        type="text"
                        value={bankAccountNotice}
                        onChange={(e) => setBankAccountNotice(e.target.value)}
                        placeholder="예: 은행명 계좌번호 (예금주명)"
                        className={inputCls}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                        금액 (원)
                      </label>
                      <input
                        type="number"
                        step={1000}
                        value={priceKrw}
                        onChange={(e) => setPriceKrw(Number(e.target.value))}
                        className={`${inputCls} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                        정산·계좌이체 안내
                      </label>
                      <input
                        type="text"
                        value={bankAccountNotice}
                        onChange={(e) => setBankAccountNotice(e.target.value)}
                        placeholder="예: 은행명 계좌번호 (예금주명)"
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}

                {/* Fixed Guest-Paid Model Summary & Real-time Preview (Paid Sessions Only) */}
                {pricingType === "paid" && (() => {
                  const previewBasePrice =
                    pillar === "class" && useMultiTiers && ticketTiers.length > 0
                      ? Math.min(...ticketTiers.map((t) => Number(t.priceKrw) || 0))
                      : priceKrw;
                  return (
                    <div className="space-y-2.5 border-t border-[#E6E5E0] pt-3.5">
                      <p className="text-[12px] font-semibold text-[#5A5D62]">
                        <strong className="font-bold text-[#0E0F10]">
                          호스트 티켓가 100% 정산
                        </strong>{" "}
                        · 플랫폼 수수료 게스트 부담 (공유 링크 7% / 플랫폼 탐색 10%)
                      </p>

                      {previewBasePrice > 0 && (() => {
                        const hostRefFee = calculateGuestFee("paid", previewBasePrice, "host_link");
                        const discoverFee = calculateGuestFee("paid", previewBasePrice, "discover");
                        return (
                          <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-3.5 py-2.5 text-[11.5px] tabular-nums space-y-1 text-[#5A5D62]">
                            <div className="flex items-center justify-between gap-2">
                              <span>
                                게스트 예상 결제액
                                {pillar === "class" && useMultiTiers ? " (최저 티어 기준)" : ""}{" "}
                                (공유 7% / 탐색 10%)
                              </span>
                              <span className="font-grotesk font-bold text-[#0E0F10]">
                                {hostRefFee.totalKrw.toLocaleString("ko-KR")}원 /{" "}
                                {discoverFee.totalKrw.toLocaleString("ko-KR")}원
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span>호스트 1인당 예상 정산액</span>
                              <span className="font-grotesk font-bold text-[#0E0F10]">
                                {previewBasePrice.toLocaleString("ko-KR")}원 (100% 정산)
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })()}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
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
          </div>

          {/* ============================================================ */}
          {/* ACCORDION 1 (OPTIONAL, COLLAPSED BY DEFAULT):                */}
          {/* 세부 구성 · 준비물 · 진행 순서 설정 (선택)                    */}
          {/* ============================================================ */}
          <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white">
            <button
              type="button"
              data-testid="accordion-detail-config"
              aria-expanded={showDetailAccordion}
              onClick={() => setShowDetailAccordion((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#F5F4F0]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0E0F10]"
            >
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-[#0E0F10]">
                  세부 구성 · 준비물 · 진행 순서 설정{" "}
                  <span className="font-normal text-[#8E9298]">(선택)</span>
                </p>
                <p className="mt-0.5 truncate text-[11.5px] text-[#5A5D62]">
                  {pillar === "event"
                    ? "준비물 · 참여 그룹(페이스/레벨) · 거리/난이도 스펙"
                    : pillar === "class" && scheduleType === "short"
                      ? "추천 대상 · 당일 진행 순서 · 포함/준비물 · 스펙"
                      : "회차별 일정(W1~W4) · 추천 대상 · 준비물 · 페이스/스펙"}
                </p>
              </div>
              {showDetailAccordion ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[#5A5D62]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-[#5A5D62]" />
              )}
            </button>

            {showDetailAccordion && (
              <div className="border-t border-[#E6E5E0] p-5 space-y-5">
                {/* Class Target Audience & Included / Bring Items */}
                {pillar === "class" && (
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                        추천 수강 대상
                      </label>
                      <input
                        type="text"
                        value={targetAudience}
                        onChange={(e) => setTargetAudience(e.target.value)}
                        placeholder="예: 10K 55분 이하로 달릴 수 있으며 다운힐·업힐 주법을 배우고 싶은 러너"
                        className={inputCls}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                          포함 사항 (쉼표 구분)
                        </label>
                        <input
                          type="text"
                          value={includedItemsText}
                          onChange={(e) => setIncludedItemsText(e.target.value)}
                          placeholder="예: 1:1 영상 피드백, 보급 스틱, 샤워실"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                          개인 준비물 (쉼표 구분)
                        </label>
                        <input
                          type="text"
                          value={bringItemsText}
                          onChange={(e) => setBringItemsText(e.target.value)}
                          placeholder="예: 러닝화, 물 500ml, 여벌 옷"
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Event-Only Quick Bring Items */}
                {pillar === "event" && (
                  <div>
                    <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                      준비물 (선택 · 쉼표 구분)
                    </label>
                    <input
                      type="text"
                      value={bringItemsText}
                      onChange={(e) => setBringItemsText(e.target.value)}
                      placeholder="예: 러닝화, 개인 물통, 편한 운동복"
                      className={inputCls}
                    />
                  </div>
                )}

                {/* MUTUALLY EXCLUSIVE SCHEDULE BLOCK 1: Short Class → 당일 진행 순서 */}
                {pillar === "class" && scheduleType === "short" && (
                  <div
                    data-testid="builder-day-timeline"
                    className="space-y-2.5 border-t border-[#E6E5E0] pt-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#0E0F10]">
                          <Clock className="h-3.5 w-3.5 text-[#5A5D62]" /> 당일 진행 순서
                        </p>
                        <p className="text-[11px] text-[#5A5D62]">
                          1회 원데이 클래스의 시간대별 진행 흐름을 입력해 주세요.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setTimelineSteps((prev) => [
                            ...prev,
                            { time: "", title: "", detail: "" },
                          ])
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-2.5 py-1 text-[11.5px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                      >
                        <Plus className="h-3 w-3" /> 단계 추가
                      </button>
                    </div>
                    {timelineSteps.length === 0 ? (
                      <p className="rounded-[6px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/50 px-3.5 py-3 text-[12px] text-[#8E9298]">
                        등록된 진행 순서가 없습니다. 필요한 경우 우측 &ldquo;+ 단계 추가&rdquo;를 눌러 입력해 주세요.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {timelineSteps.map((step, idx) => (
                          <div
                            key={idx}
                            className="grid gap-2 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0]/60 p-3 sm:grid-cols-12"
                          >
                            <input
                              type="text"
                              value={step.time}
                              onChange={(e) =>
                                setTimelineSteps((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, time: e.target.value } : item
                                  )
                                )
                              }
                              placeholder="10:00"
                              className="sm:col-span-2 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 py-1.5 font-mono text-[12px] text-[#0E0F10]"
                            />
                            <input
                              type="text"
                              value={step.title}
                              onChange={(e) =>
                                setTimelineSteps((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, title: e.target.value } : item
                                  )
                                )
                              }
                              placeholder="단계명 (예: 워밍업 & 폼 체크)"
                              className="sm:col-span-4 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#0E0F10]"
                            />
                            <div className="sm:col-span-6 flex items-center gap-1.5">
                              <input
                                type="text"
                                value={step.detail ?? ""}
                                onChange={(e) =>
                                  setTimelineSteps((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, detail: e.target.value } : item
                                    )
                                  )
                                }
                                placeholder="세부 설명"
                                className="flex-1 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 py-1.5 text-[12px] text-[#5A5D62]"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setTimelineSteps((prev) => prev.filter((_, i) => i !== idx))
                                }
                                aria-label="단계 삭제"
                                className="rounded-[6px] p-1.5 text-[#8E9298] hover:text-[#E8451E]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* MUTUALLY EXCLUSIVE SCHEDULE BLOCK 2: Regular Crew/Class → 회차별 일정 */}
                {pillar !== "event" && scheduleType === "regular" && (
                  <div
                    data-testid="builder-regular-schedule"
                    className={`space-y-3.5 ${pillar === "class" ? "border-t border-[#E6E5E0] pt-4" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#0E0F10]">
                          <Repeat className="h-3.5 w-3.5 text-[#5A5D62]" /> 회차별 일정
                        </p>
                        <p className="text-[11px] text-[#5A5D62]">
                          개설 후 관리 콘솔에서 회차별 출석 체크와 번개 모임 추가가 가능합니다.
                        </p>
                      </div>
                      {!isEditMode && (
                        <button
                          type="button"
                          onClick={() =>
                            setCurriculum((prev) => [
                              ...prev,
                              {
                                title: "",
                                offsetDays: prev.length * 7,
                              },
                            ])
                          }
                          className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-2.5 py-1 text-[11.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                        >
                          <Plus className="h-3 w-3" /> 회차 추가
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11.5px] font-semibold text-[#5A5D62]">
                        정기 일정 요약 라벨
                      </label>
                      <input
                        type="text"
                        value={recurrenceLabel}
                        onChange={(e) => setRecurrenceLabel(e.target.value)}
                        placeholder="예: 매주 목 19:30 · 총 4주"
                        className={inputCls}
                      />
                    </div>

                    {isEditMode ? (
                      <p className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-3.5 py-3 text-[12px] leading-relaxed text-[#5A5D62]">
                        이미 등록된 회차 일정과 출석 기록은 그대로 보존됩니다. 새 회차 추가·출석 체크는 세션 운영 콘솔에서 관리할 수 있습니다.
                      </p>
                    ) : curriculum.length === 0 ? (
                      <p className="rounded-[6px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/50 px-3.5 py-3 text-[12px] text-[#8E9298]">
                        등록된 회차가 없습니다. 필요한 경우 우측 &ldquo;+ 회차 추가&rdquo;를 눌러 주차별 일정을 추가해 주세요.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {curriculum.map((row, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-[#0E0F10] font-grotesk text-[11px] font-bold tabular-nums text-white">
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
                              placeholder={`예: ${idx + 1}주차 · 핵심 훈련 & 피드백`}
                              className="flex-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[12.5px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setCurriculum((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="rounded-[6px] p-1.5 text-[#8E9298] transition-colors hover:bg-[#E8451E]/[0.08] hover:text-[#E8451E]"
                              aria-label="회차 삭제"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Sport-Specific Meta & Pace/Level Options */}
                <div className="space-y-3 border-t border-[#E6E5E0] pt-4">
                  <div>
                    <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                      선택 옵션 (쉼표로 구분 · 페이스 그룹/레벨 등)
                    </label>
                    <input
                      type="text"
                      value={paceGroupsText}
                      onChange={(e) => setPaceGroupsText(e.target.value)}
                      placeholder={paceGroupsPlaceholder}
                      className={inputCls}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {(sportCategory === "running" || sportCategory === "trail") && (
                      <div>
                        <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                          목표 거리 (km)
                        </label>
                        <input
                          type="number"
                          value={distanceKm}
                          onChange={(e) => setDistanceKm(e.target.value)}
                          placeholder="예: 8"
                          className={`${inputCls} tabular-nums`}
                        />
                      </div>
                    )}
                    {(sportCategory === "trail" || sportCategory === "hiking") && (
                      <>
                        <div>
                          <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                            획득 고도 (m)
                          </label>
                          <input
                            type="number"
                            value={elevationGainM}
                            onChange={(e) => setElevationGainM(e.target.value)}
                            placeholder="예: 500"
                            className={`${inputCls} tabular-nums`}
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                            산행 난이도
                          </label>
                          <select
                            value={difficulty}
                            onChange={(e) =>
                              setDifficulty(
                                e.target.value as "" | "입문" | "초중급" | "중급" | "상급"
                              )
                            }
                            className={inputCls}
                          >
                            <option value="">선택 안 함</option>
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
                        <label className="mb-1.5 block text-[12px] font-semibold tabular-nums text-[#5A5D62]">
                          운동 강도
                        </label>
                        <select
                          value={intensity}
                          onChange={(e) =>
                            setIntensity(
                              e.target.value as "" | "1" | "2" | "3" | "4" | "5"
                            )
                          }
                          className={inputCls}
                        >
                          <option value="">선택 안 함</option>
                          <option value="1">1 / 5 (가벼운 리커버리)</option>
                          <option value="2">2 / 5 (편안한 유산소)</option>
                          <option value="3">3 / 5 (보통 강도)</option>
                          <option value="4">4 / 5 (고강도 훈련)</option>
                          <option value="5">5 / 5 (최고 강도 · 시뮬레이션)</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ============================================================ */}
          {/* ACCORDION 2 (OPTIONAL, COLLAPSED BY DEFAULT):                */}
          {/* 추가 설정 · 사전 질문 · 면책 · 오픈채팅 (선택)                */}
          {/* ============================================================ */}
          <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white">
            <button
              type="button"
              data-testid="accordion-advanced-config"
              aria-expanded={showAdvancedAccordion}
              onClick={() => setShowAdvancedAccordion((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#F5F4F0]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0E0F10]"
            >
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-[#0E0F10]">
                  추가 설정 · 사전 질문 · 면책 · 오픈채팅{" "}
                  <span className="font-normal text-[#8E9298]">(선택)</span>
                </p>
                <p className="mt-0.5 truncate text-[11.5px] text-[#5A5D62]">
                  표준 안전 면책 동의서(Waiver)와 대기자 자동 승격이 기본 적용됩니다.
                </p>
              </div>
              {showAdvancedAccordion ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[#5A5D62]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-[#5A5D62]" />
              )}
            </button>

            {showAdvancedAccordion && (
              <div className="border-t border-[#E6E5E0] p-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-[#5A5D62]">
                    신청 시 사전 질문
                  </label>
                  <input
                    type="text"
                    value={customQuestionLabel}
                    onChange={(e) => setCustomQuestionLabel(e.target.value)}
                    placeholder="예: 목표 페이스 또는 운동 경험을 간단히 적어주세요"
                    className={inputCls}
                  />
                </div>

                <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 space-y-2.5">
                  <p className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0E0F10]">
                    <Lock className="h-3.5 w-3.5 text-[#5A5D62]" /> 확정자에게만 자동 공개
                  </p>
                  {isEditMode && !isOwnerOfEdited && (
                    <p className="text-[11.5px] text-[#8E9298]">
                      오픈채팅·상세 집결 안내는 대표 호스트만 수정할 수 있습니다.
                    </p>
                  )}
                  <input
                    type="url"
                    disabled={isEditMode && !isOwnerOfEdited}
                    value={openchatUrl}
                    onChange={(e) => setOpenchatUrl(e.target.value)}
                    placeholder="https://open.kakao.com/o/..."
                    className="w-full rounded-[6px] border border-[#DCDAD3] bg-white px-3.5 py-2 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:outline-none disabled:opacity-60"
                  />
                  <input
                    type="text"
                    disabled={isEditMode && !isOwnerOfEdited}
                    value={exactMeetingNote}
                    onChange={(e) => setExactMeetingNote(e.target.value)}
                    placeholder="예: 정문 앞 15분 전 집결 · 짐 보관 가능"
                    className="w-full rounded-[6px] border border-[#DCDAD3] bg-white px-3.5 py-2 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:outline-none disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#5A5D62]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#5A5D62]" />
                    안전 면책 동의서(Waiver) 문구
                  </label>
                  <textarea
                    rows={4}
                    value={waiverText}
                    onChange={(e) => setWaiverText(e.target.value)}
                    className={`${inputCls} text-[12px] leading-relaxed`}
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || uploadingPoster}
            className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] py-3.5 text-[15px] font-bold text-white transition-colors hover:bg-[#E8451E] active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting
              ? isEditMode
                ? "변경사항 저장 중..."
                : "세션 오픈 중..."
              : isEditMode
                ? "변경사항 저장"
                : "세션 만들기"}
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

function NewOrEditSessionRouter() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const {
    hydrated,
    loadingLive,
    isLiveMode,
    isAuthenticated,
    openAuthModal,
    getSessionById,
    canManageSession,
  } = useApp();

  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-16 pb-24 sm:px-6 text-center">
        <div
          data-testid="studio-new-login-gate"
          className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 sm:p-10"
        >
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
            호스트 OS · 평생 월 0원
          </p>
          <h1 className="mt-3 font-display text-[23px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep">
            {editId
              ? "세션을 수정하려면 먼저 로그인해 주세요"
              : "세션을 열기 전에 5초 로그인해 주세요"}
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
            작성 중인 세션 내용이 사라지지 않도록 먼저 로그인한 뒤, 나만의{" "}
            <code className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-1.5 py-0.5 font-mono text-[12px] text-[#0E0F10]">
              /@handle
            </code>{" "}
            캘린더로 세션을 안전하게 관리해 드립니다.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() =>
                openAuthModal(
                  editId
                    ? "세션을 수정하려면 먼저 5초 로그인해 주세요."
                    : "세션을 개설하려면 먼저 5초 로그인해 주세요."
                )
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-6 py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              5초 로그인하고 시작하기
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              href="/studio"
              className="inline-flex items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white px-5 py-3 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
            >
              스튜디오로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (editId) {
    const editSession = getSessionById(editId);
    if (!editSession) {
      if (!hydrated || (isLiveMode && loadingLive)) {
        return (
          <div className="mx-auto max-w-3xl px-4 py-20 text-center">
            <p className="text-[14px] font-medium text-[#5A5D62]">
              수정할 세션 정보를 불러오는 중...
            </p>
          </div>
        );
      }
      return (
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 space-y-4">
            <h1 className="font-display text-[20px] font-extrabold text-[#0E0F10]">
              수정할 세션을 찾을 수 없습니다
            </h1>
            <p className="text-[13.5px] text-[#5A5D62]">
              삭제되었거나 잘못된 세션 주소입니다.
            </p>
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> 스튜디오로 돌아가기
            </Link>
          </div>
        </div>
      );
    }

    if (!canManageSession(editSession.id)) {
      return (
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <div
            data-testid="studio-edit-forbidden"
            className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 space-y-4"
          >
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#E8451E]">
              <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
              ACCESS RESTRICTED
            </p>
            <h1 className="font-display text-[20px] font-extrabold text-[#0E0F10] break-keep">
              세션 수정 권한이 없습니다
            </h1>
            <p className="text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
              이 세션의 대표 호스트 또는 매니저 권한을 가진 공동 운영진만 정보를 수정할 수 있습니다.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> 스튜디오로
              </Link>
              <Link
                href={`/s/${editSession.slug}`}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
              >
                세션 페이지 보기
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return <SessionEditorForm key={editSession.id} editSession={editSession} />;
  }

  return <SessionEditorForm key="create-new" />;
}

export default function NewSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1160px] px-4 py-20 text-center text-[14px] text-[#5A5D62]">
          세션 편집기를 불러오는 중...
        </div>
      }
    >
      <NewOrEditSessionRouter />
    </Suspense>
  );
}
