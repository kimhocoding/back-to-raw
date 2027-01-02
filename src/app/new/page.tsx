"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Search,
  Settings2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { normalizeHostHandle, useApp } from "@/lib/store";
import {
  COVER_GALLERY_PRESETS,
  DEFAULT_WAIVER_TEXT,
  getPillarConfig,
  getPillarForCategory,
  PricingType,
  SessionItem,
  SportCategory,
  WELCOME_TAG_LABELS,
  WELLNESS_PILLARS,
  WelcomeTag,
  WellnessPillarId,
} from "@/lib/types";
import { formatSessionDate, isValidHttpsUrl } from "@/lib/format";
import { DurationSplitInput } from "@/components/DurationSplitInput";
import { MiniPinMap } from "@/components/MiniPinMap";
import { PillarIcon } from "@/components/PineIcons";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";

interface PlaceItem {
  name: string;
  address: string;
  region: string;
  lat: number;
  lng: number;
  category?: string;
}

type PreviewMode = "invite" | "card";

const PILLAR_SHORT_KO: Record<WellnessPillarId, string> = {
  move: "움직임",
  recover: "회복",
  mind: "마음",
  grow: "성장",
  explore: "탐험",
};

const PILLAR_PLACEHOLDERS: Record<
  WellnessPillarId,
  {
    title: string;
    subtitle: string;
    description: string;
    question: string;
    optionExample: string;
  }
> = {
  move: {
    title: "예: 성수 새벽 8K 시티런",
    subtitle: "예: 6:00 페이스 천천히 달리고 서울숲에서 커피 한 잔 해요",
    description: "진행 순서 · 준비물 · 페이스/난이도 · 집결 팁 등을 자유롭게 적어 주세요",
    question: "사전 질문 (예: 평소 페이스 · 희망 그룹)",
    optionExample: "예: A그룹 5:30",
  },
  recover: {
    title: "예: 일요일 모닝 요가 & 사우나 리커버리",
    subtitle: "예: 굳은 몸을 풀고 깊은 이완으로 한 주를 마무리해요",
    description: "진행 순서 · 매트/수건 대여 안내 · 난이도 · 복장 팁 등을 적어 주세요",
    question: "사전 질문 (예: 매트 대여 여부 · 컨디션 메모)",
    optionExample: "예: 매트 대여 필요",
  },
  mind: {
    title: "예: 북촌 새벽 호흡 명상 & 티 리추얼",
    subtitle: "예: 하루를 열기 전 40분 호흡에 집중하고 따뜻한 차를 나눠요",
    description: "진행 순서 · 리추얼 구성 · 편안한 복장 안내 등을 적어 주세요",
    question: "사전 질문 (예: 참여 기대 한 줄 · 선호 음료)",
    optionExample: "예: 따뜻한 차 선호",
  },
  grow: {
    title: "예: 토요일 모닝페이지 & 독서 스터디",
    subtitle: "예: 각자 가져온 책을 40분 읽고 핵심 인사이트를 나눠요",
    description: "진행 방식 · 준비물(책/노트) · 대화 주제 등을 자유롭게 적어 주세요",
    question: "사전 질문 (예: 나누고 싶은 주제 · 목표)",
    optionExample: "예: 완독 목표 공유",
  },
  explore: {
    title: "예: 북한산 일출 하이킹 & 하산 커피",
    subtitle: "예: 초보자도 함께 걷는 3시간 코스, 정상에서 아침을 맞아요",
    description: "코스 안내 · 소요 시간 · 필수 장비(등산화/스틱 등) · 집결 팁을 적어 주세요",
    question: "사전 질문 (예: 등산 경험 · 장비 보유 여부)",
    optionExample: "예: 초보 코스 희망",
  },
};

function getNextWeekDateTimeLocal(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return getDefaultDateTimeLocal();
  d.setDate(d.getDate() + 7);
  const nowMs = Date.now();
  let guard = 0;
  while (d.getTime() <= nowMs && guard < 52) {
    d.setDate(d.getDate() + 7);
    guard += 1;
  }
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${mi}` };
}

function getDefaultDateTimeLocal(): { date: string; time: string } {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return { date: `${yyyy}-${mm}-${dd}`, time: "07:00" };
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

const fieldCls =
  "h-[42px] w-full min-w-0 rounded-[11px] border border-[#121F18]/[0.10] bg-[#F7F9F7] px-3.5 text-[13px] font-medium text-[#121F18] placeholder:text-[#8A9A91] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20";

const textareaCls =
  "w-full min-w-0 rounded-[11px] border border-[#121F18]/[0.10] bg-[#F7F9F7] px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-[#121F18] placeholder:text-[#8A9A91] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20";

function ToggleSwitchCard({
  testId,
  label,
  description,
  checked,
  onToggle,
}: {
  testId: string;
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#121F18]/[0.08] bg-[#FAFBF9] px-3.5 py-3">
      <div className="min-w-0">
        <p className="text-[13px] font-bold text-[#121F18]">{label}</p>
        <p className="mt-0.5 text-[11px] leading-snug text-[#7C8C83]">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        data-testid={testId}
        onClick={onToggle}
        className={`relative inline-flex h-[24px] w-[42px] shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/40 ${
          checked ? "bg-[#1B4332]" : "bg-[#D8DFDA]"
        }`}
      >
        <span
          className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow-xs transition-transform ${
            checked ? "translate-x-[21px]" : "translate-x-[3px]"
          }`}
        />
      </button>
    </div>
  );
}

function NewSessionBuilderInner({
  editTarget,
  copyTarget,
  isEditMode,
}: {
  editTarget?: SessionItem;
  copyTarget?: SessionItem;
  isEditMode: boolean;
}) {
  const router = useRouter();
  const {
    isAuthenticated,
    currentUser,
    myHostProfile,
    canManageSession,
    createSession,
    updateSession,
    uploadPoster,
    openAuthModal,
    showToast,
  } = useApp();

  const src = editTarget ?? copyTarget;
  const isCopyMode = Boolean(!isEditMode && copyTarget);
  const originalEditPillarId: WellnessPillarId | null = src
    ? getPillarForCategory(src.sportCategory)
    : null;

  const initialDt = useMemo(() => {
    if (editTarget) return splitIsoToLocal(editTarget.startsAt);
    if (copyTarget) return getNextWeekDateTimeLocal(copyTarget.startsAt);
    return getDefaultDateTimeLocal();
  }, [editTarget, copyTarget]);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const placeSearchSeqRef = useRef(0);

  // P0-3: First-time / auto-generated host identity check
  const isAutoGeneratedHost = Boolean(
    myHostProfile && /_[0-9]{4}$/.test(myHostProfile.handle)
  );
  const needsInlineHostSetup = !isEditMode && (!myHostProfile || isAutoGeneratedHost);
  const [hostNameInput, setHostNameInput] = useState(
    myHostProfile?.name || (isAuthenticated ? currentUser.displayName : "")
  );
  const [hostHandleInput, setHostHandleInput] = useState(
    myHostProfile && !isAutoGeneratedHost ? myHostProfile.handle : ""
  );

  const [title, setTitle] = useState(src?.title ?? "");
  const [pillarId, setPillarId] = useState<WellnessPillarId>(
    src ? getPillarForCategory(src.sportCategory) : "move"
  );
  const [sportCategory, setSportCategory] = useState<SportCategory>(
    src?.sportCategory ?? WELLNESS_PILLARS[0].categories[0]
  );

  const initialPosterUrl = src?.posterUrl || "/posters/print-move-01.jpg";
  const [posterUrl, setPosterUrl] = useState(initialPosterUrl);
  const [uploadedCoverUrl, setUploadedCoverUrl] = useState<string | null>(
    COVER_GALLERY_PRESETS.some((p) => p.url === initialPosterUrl)
      ? null
      : initialPosterUrl
  );
  const [uploadingCover, setUploadingCover] = useState(false);

  const [dateStr, setDateStr] = useState(initialDt.date);
  const [timeStr, setTimeStr] = useState(initialDt.time);
  const [durationMin, setDurationMin] = useState(src?.durationMin || 60);

  const [placeQuery, setPlaceQuery] = useState("");
  const [placeResults, setPlaceResults] = useState<PlaceItem[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [placeSearchDoneEmpty, setPlaceSearchDoneEmpty] = useState(false);
  const [locationName, setLocationName] = useState(src?.locationName ?? "");
  const [region, setRegion] = useState(src?.region ?? "");
  const [lat, setLat] = useState<number | null>(src?.lat ?? null);
  const [lng, setLng] = useState<number | null>(src?.lng ?? null);

  const [capacity, setCapacity] = useState(src?.capacity || 20);
  const [allowWaitlist, setAllowWaitlist] = useState(src ? src.allowWaitlist : true);

  const [pricingType, setPricingType] = useState<PricingType>(
    src ? (src.pricingType === "sponsor" ? "free" : src.pricingType) : "free"
  );
  const [priceInput, setPriceInput] = useState<string>(
    src && src.priceKrw > 0 ? String(src.priceKrw) : ""
  );
  const [bankAccountNotice, setBankAccountNotice] = useState<string>(
    src?.bankAccountNotice ?? ""
  );

  // Visibility & Options + Welcome Tags
  const [welcomeTags, setWelcomeTags] = useState<WelcomeTag[]>(
    src?.sportMeta?.welcomeTags ?? []
  );
  const [isPublicExplore, setIsPublicExplore] = useState(src?.isPublicExplore ?? true);
  const [membersOnly, setMembersOnly] = useState(src?.visibility === "members_only");
  const [approvalRequired, setApprovalRequired] = useState(Boolean(src?.approvalRequired));
  const [requireWaiver, setRequireWaiver] = useState(src?.requireWaiver ?? true);

  // Collapsible Optional Details
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [subtitle, setSubtitle] = useState(src?.subtitle ?? "");
  const [description, setDescription] = useState(src?.description ?? "");
  const [customQuestionLabel, setCustomQuestionLabel] = useState(
    src?.customQuestionLabel ?? ""
  );
  const [preQuestionOptions, setPreQuestionOptions] = useState<string[]>(
    src?.preQuestionOptions ?? []
  );
  const [preOptionDraft, setPreOptionDraft] = useState("");
  const [exactMeetingNote, setExactMeetingNote] = useState(src?.exactMeetingNote ?? "");
  const [openchatUrl, setOpenchatUrl] = useState(
    src ? src.openchatUrl : myHostProfile?.defaultOpenchatUrl ?? ""
  );
  const [refundPolicy, setRefundPolicy] = useState(src?.refundPolicy ?? "");

  // Live Preview State
  const [previewMode, setPreviewMode] = useState<PreviewMode>("invite");
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const executePlaceSearch = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (q.length < 2) {
      setPlaceResults([]);
      setPlaceSearchDoneEmpty(false);
      return;
    }
    const seq = ++placeSearchSeqRef.current;
    setSearchingPlaces(true);
    setPlaceSearchDoneEmpty(false);
    try {
      const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}`);
      if (seq !== placeSearchSeqRef.current) return;
      if (res.ok) {
        const json = (await res.json()) as { items?: PlaceItem[] };
        const items = json.items ?? [];
        setPlaceResults(items);
        setPlaceSearchDoneEmpty(items.length === 0);
      } else {
        setPlaceResults([]);
        setPlaceSearchDoneEmpty(true);
      }
    } catch {
      if (seq === placeSearchSeqRef.current) {
        setPlaceResults([]);
        setPlaceSearchDoneEmpty(true);
      }
    } finally {
      if (seq === placeSearchSeqRef.current) {
        setSearchingPlaces(false);
      }
    }
  };

  useEffect(() => {
    const q = placeQuery.trim();
    if (q.length < 2) return;
    const timer = window.setTimeout(() => {
      void executePlaceSearch(q);
    }, 350);
    return () => {
      window.clearTimeout(timer);
    };
  }, [placeQuery]);

  const startsAtIso = useMemo(() => {
    const dt = new Date(`${dateStr}T${timeStr || "07:00"}:00`);
    return Number.isNaN(dt.getTime()) ? new Date().toISOString() : dt.toISOString();
  }, [dateStr, timeStr]);

  const activePillar = getPillarConfig(pillarId);
  const isPaid = pricingType === "paid" || pricingType === "deposit";
  const parsedPriceKrw = useMemo(() => {
    const digits = priceInput.replace(/[^\d]/g, "");
    return digits ? Number(digits) : 0;
  }, [priceInput]);

  const formattedPriceInput = useMemo(() => {
    const digits = priceInput.replace(/[^\d]/g, "");
    if (!digits) return "";
    return Number(digits).toLocaleString("ko-KR");
  }, [priceInput]);

  const handleSelectPillar = (nextId: WellnessPillarId) => {
    setPillarId(nextId);
    const nextPillar = getPillarConfig(nextId);
    if (editTarget && originalEditPillarId === nextId) {
      setSportCategory(editTarget.sportCategory);
    } else {
      setSportCategory(nextPillar.categories[0]);
    }
    const isUsingPresetCover = COVER_GALLERY_PRESETS.some(
      (p) => p.url === posterUrl
    );
    if (isUsingPresetCover) {
      const pillarPoster = COVER_GALLERY_PRESETS.find(
        (p) => p.pillar === nextId
      );
      if (pillarPoster) {
        setPosterUrl(pillarPoster.url);
      }
    }
  };

  const handleSelectPlace = (item: PlaceItem) => {
    setLocationName(item.name);
    setRegion(item.region);
    setLat(item.lat);
    setLng(item.lng);
    setPlaceQuery("");
    setPlaceResults([]);
    setPlaceSearchDoneEmpty(false);
  };

  const handleAddPreOption = () => {
    const trimmed = preOptionDraft.trim();
    if (!trimmed) return;
    if (preQuestionOptions.length >= 6) {
      showToast("선택지는 최대 6개까지 추가할 수 있습니다.", "error");
      return;
    }
    if (preQuestionOptions.includes(trimmed)) {
      setPreOptionDraft("");
      return;
    }
    setPreQuestionOptions((prev) => [...prev, trimmed]);
    setPreOptionDraft("");
  };

  const handleSelectPricingType = (nextType: PricingType) => {
    setPricingType(nextType);
    if (
      (nextType === "paid" || nextType === "deposit") &&
      !bankAccountNotice.trim()
    ) {
      const savedAccount =
        myHostProfile?.defaultPayoutAccount?.trim() ||
        myHostProfile?.bankInfo?.trim() ||
        "";
      if (savedAccount) {
        setBankAccountNotice(savedAccount);
      }
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingCover(true);
    try {
      const uploaded = await uploadPoster(file);
      if (uploaded) {
        setUploadedCoverUrl(uploaded);
        setPosterUrl(uploaded);
      }
    } finally {
      setUploadingCover(false);
    }
  };

  const clampCapacity = (next: number) => {
    if (!Number.isFinite(next)) return 1;
    return Math.max(1, Math.min(500, Math.round(next)));
  };

  const toggleWelcomeTag = (tag: WelcomeTag) => {
    setWelcomeTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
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

    if (isPaid && parsedPriceKrw < 1000) {
      showToast("금액은 1,000원 이상 직접 입력해 주세요.", "error");
      return;
    }
    if (isPaid && !bankAccountNotice.trim()) {
      showToast("입금 계좌번호를 직접 입력해 주세요.", "error");
      return;
    }
    if (openchatUrl.trim() && !isValidHttpsUrl(openchatUrl.trim())) {
      showToast("오픈채팅 링크는 https:// URL이어야 합니다.", "error");
      return;
    }
    const cleanOverrideHandle = hostHandleInput.trim()
      ? normalizeHostHandle(hostHandleInput)
      : "";
    if (needsInlineHostSetup && cleanOverrideHandle && cleanOverrideHandle.length < 3) {
      showToast("호스트 핸들은 영문 소문자·숫자·밑줄(_) 3자 이상 입력해 주세요.", "error");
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
        isPublicExplore,
        paymentLink: "",
        isSponsored: false,
        recurrenceLabel: "",
        cancelDeadlineHours: 24,
        pricingType,
        feePayer: "guest" as const,
        priceKrw: isPaid ? parsedPriceKrw : 0,
        bankAccountNotice: isPaid ? bankAccountNotice.trim() : "",
        refundPolicy: refundPolicy.trim(),
        region: region.trim() || "전국",
        locationName: locationName.trim(),
        lat,
        lng,
        startsAt: startsAtIso,
        durationMin,
        capacity: clampCapacity(capacity),
        allowWaitlist,
        waiverText: requireWaiver ? DEFAULT_WAIVER_TEXT : "",
        sportMeta: (() => {
          const rest = { ...(src?.sportMeta ?? {}) };
          delete rest.welcomeTags;
          return welcomeTags.length > 0 ? { ...rest, welcomeTags } : rest;
        })(),
        ticketTiers: [],
        classDetails: {},
        customQuestionLabel: customQuestionLabel.trim(),
        preQuestionOptions: preQuestionOptions
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 6),
        hostOverride:
          needsInlineHostSetup && (hostNameInput.trim() || cleanOverrideHandle)
            ? {
                name: hostNameInput.trim(),
                handle: cleanOverrideHandle,
              }
            : undefined,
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

  // Live Preview Computed Display Values
  const activePlaceholders = PILLAR_PLACEHOLDERS[pillarId];
  const previewTitle = title.trim();
  const previewSubtitle = subtitle.trim();
  const previewLocation = locationName.trim();
  const previewRegion = region.trim() || "전국";
  const previewHostName =
    (needsInlineHostSetup && hostNameInput.trim()) ||
    myHostProfile?.name ||
    (isAuthenticated && currentUser.displayName ? currentUser.displayName : "Back to Raw");

  const previewPriceNode = (() => {
    if (pricingType === "free") {
      return { text: "무료", muted: false };
    }
    if (parsedPriceKrw > 0) {
      const formatted = `${parsedPriceKrw.toLocaleString("ko-KR")}원`;
      return {
        text: pricingType === "deposit" ? `보증금 ${formatted}` : formatted,
        muted: false,
      };
    }
    return { text: "금액 직접 입력", muted: true };
  })();

  const coverThumbnails = useMemo(() => {
    const base = COVER_GALLERY_PRESETS.map((p) => ({
      url: p.url,
      label: p.label,
    }));
    if (uploadedCoverUrl && !base.some((b) => b.url === uploadedCoverUrl)) {
      return [{ url: uploadedCoverUrl, label: "직접 업로드" }, ...base];
    }
    return base;
  }, [uploadedCoverUrl]);

  const activePosterLabel = useMemo(() => {
    const found = coverThumbnails.find((t) => t.url === posterUrl);
    return found ? found.label : "직접 업로드";
  }, [coverThumbnails, posterUrl]);

  const extraOpsFilledCount = useMemo(() => {
    return (
      [
        customQuestionLabel,
        exactMeetingNote,
        openchatUrl,
        refundPolicy,
      ].filter((v) => v.trim().length > 0).length +
      (preQuestionOptions.length > 0 ? 1 : 0)
    );
  }, [
    customQuestionLabel,
    preQuestionOptions.length,
    exactMeetingNote,
    openchatUrl,
    refundPolicy,
  ]);

  const publishSummaryLine = useMemo(() => {
    const parts: string[] = [
      isPublicExplore ? "전체 공개 (캘린더 노출)" : "링크 전용 (비공개)",
    ];
    if (pricingType === "free") {
      parts.push("무료");
    } else if (parsedPriceKrw > 0) {
      parts.push(
        pricingType === "deposit"
          ? `보증금 ${parsedPriceKrw.toLocaleString("ko-KR")}원`
          : `유료 ${parsedPriceKrw.toLocaleString("ko-KR")}원`
      );
    } else {
      parts.push(pricingType === "deposit" ? "보증금" : "유료");
    }
    parts.push(approvalRequired ? "호스트 승인제" : "선착순 확정");
    if (membersOnly) parts.push("정회원 전용");
    return parts.join(" · ");
  }, [isPublicExplore, pricingType, parsedPriceKrw, approvalRequired, membersOnly]);

  const previewHelperCopy =
    previewMode === "invite"
      ? "카톡·인스타 링크(/s/...)로 공유했을 때 게스트에게 보이는 화면"
      : "전국 캘린더(/explore) 목록에 노출되는 카드";

  const renderPreviewModeSwitcher = (scope: "desktop" | "mobile") => (
    <div
      role="tablist"
      aria-label="미리보기 화면 전환"
      className="inline-flex items-center rounded-full border border-[#121F18]/[0.08] bg-[#EEF2EF] p-0.5"
    >
      <button
        type="button"
        role="tab"
        aria-selected={previewMode === "invite"}
        data-testid={scope === "desktop" ? "preview-mode-invite" : "mobile-preview-mode-invite"}
        onClick={() => setPreviewMode("invite")}
        className={`rounded-full px-3 py-1 text-[11.5px] transition-all ${
          previewMode === "invite"
            ? "bg-white font-bold text-[#121F18] shadow-xs"
            : "font-semibold text-[#53635A] hover:text-[#121F18]"
        }`}
      >
        공유 초대장
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={previewMode === "card"}
        data-testid={scope === "desktop" ? "preview-mode-card" : "mobile-preview-mode-card"}
        onClick={() => setPreviewMode("card")}
        className={`rounded-full px-3 py-1 text-[11.5px] transition-all ${
          previewMode === "card"
            ? "bg-white font-bold text-[#121F18] shadow-xs"
            : "font-semibold text-[#53635A] hover:text-[#121F18]"
        }`}
      >
        캘린더 목록
      </button>
    </div>
  );

  const renderLivePreview = () => {
    if (previewMode === "card") {
      return (
        <div
          data-testid="live-preview-card"
          className="rounded-[20px] border border-[#121F18]/[0.08] bg-white p-2.5 shadow-[0_18px_40px_-24px_rgba(18,31,24,0.2)]"
        >
          {/* 4:3 Full-Bleed Unadorned Photo */}
          <div className="aspect-[4/3] w-full overflow-hidden rounded-[13px] bg-[#EEF2EF]">
            <img
              src={posterUrl}
              alt="캘린더 카드 미리보기"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="mt-3 px-1 pb-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                <PillarIcon pillar={activePillar.id} size={12} className="shrink-0" />
                <span className="truncate">
                  <span className="font-grotesk font-bold tabular-nums">
                    {activePillar.number}
                  </span>{" "}
                  <span className="font-jakarta font-bold">{activePillar.en}</span>
                  <span className="font-sans font-medium text-[#53635A]">
                    {" "}
                    · {previewRegion}
                  </span>
                </span>
              </span>

              <span
                className={`shrink-0 font-grotesk text-[13px] font-bold tabular-nums ${
                  previewPriceNode.muted ? "text-[#8A9A91]" : "text-[#121F18]"
                }`}
              >
                {previewPriceNode.text}
              </span>
            </div>

            <h3
              className={`mt-2 line-clamp-2 text-[15.5px] font-bold leading-snug tracking-[-0.025em] break-keep ${
                previewTitle ? "text-[#121F18]" : "text-[#8A9A91]"
              }`}
            >
              {previewTitle || "세션 제목을 입력해 보세요"}
            </h3>

            <p className="mt-1 truncate text-[12px] tabular-nums text-[#53635A]">
              {formatSessionDate(startsAtIso)} · {previewLocation || "장소를 입력해 주세요"}
            </p>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#121F18]/[0.06] pt-2.5 text-[12px] tabular-nums">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-[11.5px] font-medium text-[#8B9B92]">
                  {previewHostName}
                </span>
                {membersOnly && (
                  <span className="shrink-0 rounded-full bg-[#EEF2EF] px-2 py-0.5 text-[10px] font-semibold text-[#53635A]">
                    정회원 전용
                  </span>
                )}
              </div>

              <span className="shrink-0 font-grotesk font-semibold text-[#53635A]">
                0/{clampCapacity(capacity)}명
              </span>
            </div>
          </div>
        </div>
      );
    }

    // DEFAULT: FULL-BLEED INVITE PREVIEW (NO TOP TEXT/URL BAR, NO BOTTOM 3-TAB BAR)
    return (
      <div
        data-testid="live-preview-invite"
        className="overflow-hidden rounded-[24px] border border-[#121F18]/[0.09] bg-white shadow-[0_24px_54px_-28px_rgba(18,31,24,0.22)]"
      >
        {/* Full-Bleed Unadorned Cover Photo */}
        <div className="aspect-[16/10] w-full overflow-hidden bg-[#EEF2EF]">
          <img
            src={posterUrl}
            alt="초대장 커버 미리보기"
            className="h-full w-full object-cover"
          />
        </div>

        {/* Clean Preview Body */}
        <div className="p-4">
          {/* 1. Meta & Visibility Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                data-testid="preview-pillar-badge"
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EEF4F0] px-2.5 py-0.5 font-grotesk text-[11px] font-bold text-[#1B4332]"
              >
                <PillarIcon pillar={activePillar.id} size={12} />
                <span>
                  {activePillar.number} {activePillar.en}
                </span>
              </span>
              <span className="truncate text-[11.5px] font-medium text-[#7C8C83]">
                {previewRegion}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <span
                data-testid="preview-explore-badge"
                className="rounded-full border border-[#121F18]/[0.08] bg-[#FAFBF9] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#53635A]"
              >
                {isPublicExplore ? "공개 캘린더" : "링크 전용"}
              </span>
              {membersOnly && (
                <span
                  data-testid="preview-members-badge"
                  className="rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#1B4332]"
                >
                  정회원 전용
                </span>
              )}
            </div>
          </div>

          {/* 2. Live Title & Subtitle */}
          <h3
            data-testid="preview-title"
            className={`mt-2.5 text-[18px] font-extrabold leading-snug tracking-[-0.025em] break-keep ${
              previewTitle ? "text-[#121F18]" : "text-[#8A9A91]"
            }`}
          >
            {previewTitle || "세션 제목을 입력해 보세요"}
          </h3>
          <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[#7C8C83] break-keep">
            {previewSubtitle || "작성하는 내용이 게스트 초대장 화면에 실시간 반영됩니다"}
          </p>

          {/* 3. 2-Split Core Fact Card */}
          <div className="mt-3.5 grid grid-cols-2 divide-x divide-[#121F18]/[0.07] overflow-hidden rounded-[14px] border border-[#121F18]/[0.08] bg-[#FAFBF9]">
            <div className="flex items-start gap-2 p-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] bg-[#EEF4F0] text-[#1B4332]">
                <Calendar className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-bold tabular-nums text-[#121F18]">
                  {formatSessionDate(startsAtIso)}
                </p>
                <p className="mt-0.5 truncate text-[10.5px] text-[#7C8C83]">
                  약 {durationMin}분 · {approvalRequired ? "호스트 승인제" : "선착순 확정"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 p-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] bg-[#EEF4F0] text-[#1B4332]">
                <MapPin className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p
                  data-testid="preview-location"
                  className={`truncate text-[11.5px] font-bold ${
                    previewLocation ? "text-[#121F18]" : "text-[#8A9A91]"
                  }`}
                >
                  {previewLocation || "장소를 입력해 주세요"}
                </p>
                <p className="mt-0.5 text-[10.5px] font-semibold text-[#1B4332]">
                  지도 보기 →
                </p>
              </div>
            </div>
          </div>

          {/* 4. Mini Ticket Box + Live 5-Pillar RawPebble + Kakao Visual Preview */}
          <div className="mt-3.5 rounded-[16px] border border-[#121F18]/[0.08] bg-white p-3.5 shadow-[0_10px_24px_-18px_rgba(18,31,24,0.18)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    data-testid="preview-price"
                    className={`font-grotesk text-[16px] font-bold leading-none tabular-nums ${
                      previewPriceNode.muted ? "text-[#8A9A91]" : "text-[#121F18]"
                    }`}
                  >
                    {previewPriceNode.text}
                  </span>
                  <span className="rounded-full bg-[#EEF4F0] px-2 py-0.5 text-[10px] font-bold text-[#1B4332]">
                    수수료 0원
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] font-medium tabular-nums text-[#7C8C83]">
                  0/{clampCapacity(capacity)}명 참여 ·{" "}
                  {allowWaitlist ? "대기열 켜짐" : "선착순 마감"}
                </p>
              </div>

              <div className="shrink-0">
                <RawPebbleCharacter variant={pillarId} size={40} interactive />
              </div>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none mt-3 flex h-[40px] w-full items-center justify-center gap-1.5 rounded-full bg-[#FEE500] text-[12.5px] font-bold text-[#191919]"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#191919"
                  d="M12 3C6.477 3 2 6.463 2 10.735c0 2.748 1.825 5.16 4.572 6.535-.199.742-.723 2.69-.828 3.106-.13.516.189.509.398.37.164-.109 2.607-1.771 3.662-2.487.705.1 1.437.152 2.196.152 5.523 0 10-3.463 10-7.676C22 6.463 17.523 3 12 3z"
                />
              </svg>
              카카오로 1초 참여하기
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAFBF9]">
      <div className="mx-auto max-w-[1160px] px-4 py-6 pb-24 sm:px-6 sm:py-8 lg:pb-14">
        {/* TOP BREADCRUMB BAR */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link
            href={isEditMode && editTarget ? `/manage/${editTarget.id}` : "/"}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#53635A] transition-colors hover:text-[#121F18]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isEditMode ? "운영 룸으로 돌아가기" : "홈으로 돌아가기"}
          </Link>

          <div className="flex items-center gap-2">
            {isEditMode && (
              <span className="rounded-full border border-[#121F18]/[0.08] bg-white px-3 py-1 text-[11.5px] font-semibold text-[#1B4332]">
                세션 수정
              </span>
            )}
            {isCopyMode && (
              <span
                data-testid="copy-mode-badge"
                className="rounded-full border border-[#1B4332]/20 bg-[#EEF4F0] px-3 py-1 text-[11.5px] font-semibold text-[#1B4332]"
              >
                이전 세션 복제 · +7일 자동 설정
              </span>
            )}

            <span className="hidden text-[12px] font-semibold text-[#53635A] lg:inline-block">
              30초 생성 · 수수료 0원
            </span>

            {/* MOBILE LIVE PREVIEW TRIGGER */}
            <button
              type="button"
              data-testid="mobile-preview-btn"
              onClick={() => setMobilePreviewOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#EEF4F0] px-3 text-[12px] font-bold text-[#1B4332] transition-colors hover:bg-[#DFECE4] lg:hidden"
            >
              <span className="h-2 w-2 rounded-full bg-[#1B4332]" aria-hidden="true" />
              실시간 미리보기
            </button>
          </div>
        </div>

        {/* 2-COLUMN LIVE STUDIO GRID (LEFT 7: FORM | RIGHT 5: STICKY LIVE PREVIEW) */}
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12 lg:gap-8">
          {/* LEFT 7 COLUMNS: SESSION BUILDER FORM */}
          <form
            onSubmit={handleSubmit}
            data-testid="new-session-form"
            className="min-w-0 space-y-4 lg:col-span-7"
          >
            {/* 1. Editorial Title Input */}
            <div className="pb-1">
              <input
                id="session-title"
                data-testid="session-title-input"
                aria-label="세션 제목"
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={activePlaceholders.title}
                className="w-full border-b border-[#121F18]/[0.12] bg-transparent pb-3 font-display text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-[#121F18] placeholder:text-[#98A69E] transition-colors focus:border-[#1B4332] focus:outline-none sm:text-[30px]"
              />
            </div>

            {/* P0-3: Host Identity Inline Setup (first/auto host) or 1-line Summary Badge */}
            {!isEditMode && needsInlineHostSetup ? (
              <section
                data-testid="inline-host-setup"
                className="rounded-[16px] border border-[#1B4332]/18 bg-[#F4F8F5] px-4 py-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[12px] font-bold text-[#1B4332]">
                    발행 호스트 정보 (크루명 · /@핸들)
                  </span>
                  <span className="text-[11px] font-medium text-[#53635A]">
                    초대장·포스터에 표시됩니다
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    data-testid="inline-host-name-input"
                    aria-label="크루명 또는 호스트명"
                    maxLength={40}
                    value={hostNameInput}
                    onChange={(e) => setHostNameInput(e.target.value)}
                    placeholder="크루명 · 호스트명 (예: 성수새벽런)"
                    className="h-[38px] w-full rounded-[10px] border border-[#121F18]/[0.10] bg-white px-3 text-[12.5px] font-medium text-[#121F18] placeholder:text-[#8A9A91] focus:border-[#1B4332] focus:outline-none"
                  />
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3 font-grotesk text-[12px] font-semibold text-[#7C8C83]">
                      /@
                    </span>
                    <input
                      type="text"
                      data-testid="inline-host-handle-input"
                      aria-label="호스트 전용 핸들"
                      maxLength={28}
                      value={hostHandleInput}
                      onChange={(e) =>
                        setHostHandleInput(normalizeHostHandle(e.target.value))
                      }
                      placeholder={
                        isAutoGeneratedHost && myHostProfile?.handle
                          ? `비워두면 @${myHostProfile.handle} 유지 · 영문 핸들 입력`
                          : "영문 핸들 (예: seongsu_run)"
                      }
                      className="h-[38px] w-full rounded-[10px] border border-[#121F18]/[0.10] bg-white pl-8 pr-3 font-grotesk text-[12.5px] font-medium text-[#121F18] placeholder:font-sans placeholder:text-[#8A9A91] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>
              </section>
            ) : !isEditMode && myHostProfile ? (
              <div
                data-testid="inline-host-summary"
                className="flex flex-wrap items-center justify-between gap-2 rounded-[13px] border border-[#121F18]/[0.07] bg-white px-3.5 py-2.5 text-[12px]"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="shrink-0 font-semibold text-[#7C8C83]">
                    발행 호스트
                  </span>
                  <span className="truncate font-bold text-[#121F18]">
                    {myHostProfile.name}
                  </span>
                  <span className="shrink-0 font-grotesk text-[11.5px] font-medium text-[#53635A]">
                    /@{myHostProfile.handle}
                  </span>
                </div>
                <Link
                  href="/my?tab=host"
                  className="shrink-0 font-semibold text-[#1B4332] transition-opacity hover:opacity-75"
                >
                  프로필 수정 →
                </Link>
              </div>
            ) : null}

            {/* 2. 5 WELLNESS PILLARS ONLY (Mobile 3+2 Grid, Desktop 5-Col Grid — 0% Clipping) */}
            <div
              data-testid="builder-five-pillars"
              className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-2.5"
            >
              {WELLNESS_PILLARS.map((pillar) => {
                const active = pillarId === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    data-testid={`builder-pillar-${pillar.id}`}
                    aria-pressed={active}
                    onClick={() => handleSelectPillar(pillar.id)}
                    className={`min-w-0 rounded-[14px] border p-2.5 text-left transition-all sm:p-3 ${
                      active
                        ? "border-[#1B4332] bg-[#1B4332] text-[#FAFBF9] shadow-[0_12px_24px_-14px_rgba(27,67,50,0.55)]"
                        : "border-[#121F18]/[0.08] bg-white text-[#121F18] hover:border-[#1B4332]/30"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-grotesk text-[10.5px] font-bold tabular-nums ${
                          active ? "text-[#A7D3BE]" : "text-[#7C8C83]"
                        }`}
                      >
                        {pillar.number}
                      </span>
                      <PillarIcon
                        pillar={pillar.id}
                        size={14}
                        className={active ? "text-[#FAFBF9]" : "text-[#1B4332]"}
                      />
                    </div>
                    <p
                      className={`mt-1.5 font-jakarta text-[13px] font-extrabold tracking-[-0.01em] ${
                        active ? "text-[#FAFBF9]" : "text-[#121F18]"
                      }`}
                    >
                      {pillar.en}
                    </p>
                    <p
                      className={`mt-0.5 text-[11px] font-medium ${
                        active ? "text-[#D8EAE0]" : "text-[#7C8C83]"
                      }`}
                    >
                      {PILLAR_SHORT_KO[pillar.id]}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* 3. PRINT POSTER GALLERY (10종 5x2 그리드) + CUSTOM UPLOAD */}
            <section className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] bg-[#EEF4F0] text-[#1B4332]">
                    <ImageIcon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-[13px] font-bold text-[#121F18]">
                    커버 포스터
                  </span>
                  <span
                    data-testid="active-poster-label"
                    className="truncate rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]"
                  >
                    {activePosterLabel}
                  </span>
                </div>

                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  data-testid="builder-cover-upload"
                  disabled={uploadingCover}
                  onClick={() => coverInputRef.current?.click()}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-[#121F18]/[0.2] bg-[#FAFBF9] px-3 text-[11.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332] hover:bg-[#EEF4F0]/50 hover:text-[#1B4332] disabled:opacity-50"
                >
                  {uploadingCover ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1B4332]" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-[#1B4332]" />
                  )}
                  <span>내 사진 업로드</span>
                </button>
              </div>

              <div
                data-testid="poster-gallery-grid"
                className="grid grid-cols-5 gap-1.5 sm:gap-2"
              >
                {coverThumbnails.map((thumb) => {
                  const selected = posterUrl === thumb.url;
                  return (
                    <button
                      key={thumb.url}
                      type="button"
                      title={thumb.label}
                      aria-label={thumb.label}
                      aria-pressed={selected}
                      data-testid={`poster-option-${thumb.url.replace(/[^a-z0-9]/gi, "-")}`}
                      onClick={() => setPosterUrl(thumb.url)}
                      className={`group relative aspect-[4/3] w-full overflow-hidden rounded-[10px] border transition-all ${
                        selected
                          ? "border-[#1B4332] ring-2 ring-[#1B4332] ring-offset-1"
                          : "border-[#121F18]/[0.08] opacity-90 hover:border-[#1B4332]/40 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={thumb.url}
                        alt={thumb.label}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 4. 일시 · 소요 시간 */}
            <section className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2 text-[13px] font-bold text-[#121F18]">
                <span className="flex h-6 w-6 items-center justify-center rounded-[8px] bg-[#EEF4F0] text-[#1B4332]">
                  <Calendar className="h-3.5 w-3.5" />
                </span>
                <span>일시 · 소요 시간</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-12">
                <input
                  id="session-date"
                  aria-label="날짜"
                  type="date"
                  required
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className={`${fieldCls} tabular-nums sm:col-span-4`}
                />
                <input
                  id="session-time"
                  aria-label="시작 시간"
                  type="time"
                  required
                  value={timeStr}
                  onChange={(e) => setTimeStr(e.target.value)}
                  className={`${fieldCls} tabular-nums sm:col-span-3`}
                />
                <DurationSplitInput
                  value={durationMin}
                  onChange={setDurationMin}
                  idPrefix="builder-duration"
                  className="col-span-2 sm:col-span-5"
                />
              </div>
            </section>

            {/* 5. 장소 (카카오 장소 검색 + 집결지/지역 입력, 프리셋 완전 제거) */}
            <section className="space-y-2.5 rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 sm:p-5">
              <div className="flex items-center gap-2 text-[13px] font-bold text-[#121F18]">
                <span className="flex h-6 w-6 items-center justify-center rounded-[8px] bg-[#EEF4F0] text-[#1B4332]">
                  <MapPin className="h-3.5 w-3.5" />
                </span>
                <span>장소</span>
              </div>

              <div className="relative">
                <div className="flex items-center gap-2">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A9A91]" />
                    <input
                      type="text"
                      data-testid="place-search-input"
                      value={placeQuery}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPlaceQuery(val);
                        setPlaceSearchDoneEmpty(false);
                        if (val.trim().length < 2) setPlaceResults([]);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void executePlaceSearch(placeQuery);
                        }
                      }}
                      placeholder="장소 검색 (예: 서울숲역, 반포한강공원)"
                      className={`${fieldCls} pl-10 pr-9`}
                    />
                    {searchingPlaces && (
                      <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#1B4332]" />
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="place-search-submit"
                    disabled={searchingPlaces || placeQuery.trim().length < 2}
                    onClick={() => void executePlaceSearch(placeQuery)}
                    className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-[11px] border border-[#1B4332]/25 bg-[#EEF4F0] px-3.5 text-[12.5px] font-bold text-[#1B4332] transition-colors hover:bg-[#E1ECE4] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {searchingPlaces ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Search className="h-3.5 w-3.5" />
                    )}
                    <span>검색</span>
                  </button>
                </div>

                {placeResults.length > 0 && (
                  <div
                    data-testid="place-search-results"
                    className="absolute inset-x-0 top-full z-20 mt-1.5 divide-y divide-[#121F18]/[0.06] overflow-hidden rounded-[14px] border border-[#121F18]/[0.12] bg-white shadow-[0_18px_36px_-18px_rgba(18,31,24,0.28)]"
                  >
                    {placeResults.map((item, idx) => (
                      <button
                        key={`${item.name}-${idx}`}
                        type="button"
                        onClick={() => handleSelectPlace(item)}
                        className="flex w-full items-start justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-[#FAFBF9]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-bold text-[#121F18]">
                            {item.name}
                          </p>
                          <p className="truncate text-[11.5px] text-[#53635A]">
                            {item.address}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#1B4332]">
                          {item.region}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {placeSearchDoneEmpty && !searchingPlaces && placeQuery.trim().length >= 2 && (
                  <p
                    data-testid="place-search-empty"
                    className="mt-1.5 px-0.5 text-[11.5px] font-medium text-[#7C8C83]"
                  >
                    검색 결과가 없어요. 아래에 집결지를 직접 입력할 수 있어요.
                  </p>
                )}
              </div>

              {lat !== null && lng !== null && locationName.trim() && (
                <div
                  data-testid="selected-place-chip"
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#1B4332]/20 bg-[#EEF4F0] px-3 py-1 text-[11.5px] font-semibold text-[#1B4332]"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {locationName.trim()}
                    {region.trim() ? ` · ${region.trim()}` : ""}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                <input
                  id="session-location"
                  data-testid="session-location-input"
                  aria-label="집결지"
                  type="text"
                  required
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="집결지 · 스튜디오명"
                  className={`${fieldCls} sm:col-span-8`}
                />
                <input
                  id="session-region"
                  data-testid="session-region-input"
                  aria-label="지역"
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="지역 (예: 서울 서초·반포)"
                  className={`${fieldCls} sm:col-span-4`}
                />
              </div>

              {lat !== null && lng !== null && (
                <div className="pt-1">
                  <MiniPinMap
                    lat={lat}
                    lng={lng}
                    label={locationName || "장소"}
                    heightClassName="h-[200px]"
                  />
                </div>
              )}
            </section>

            {/* 6. 정원 · 참가비 (스텝퍼 + 무료/유료/보증금 직접 입력, 송금 링크 제거) */}
            <section className="space-y-3.5 rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[13px] font-bold text-[#121F18]">
                  <span className="flex h-6 w-6 items-center justify-center rounded-[8px] bg-[#EEF4F0] text-[#1B4332]">
                    <Users className="h-3.5 w-3.5" />
                  </span>
                  <span>정원 · 참가비</span>
                </div>
                <span className="rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332]">
                  수수료 0원
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Pill Capacity Stepper */}
                <div className="inline-flex h-[40px] items-center rounded-full border border-[#121F18]/[0.10] bg-[#FAFBF9] px-1.5">
                  <button
                    type="button"
                    aria-label="정원 감소"
                    data-testid="capacity-decrement"
                    onClick={() => setCapacity((c) => clampCapacity(c - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[#53635A] transition-colors hover:bg-[#EEF4F0] hover:text-[#1B4332]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <div className="flex items-center px-2">
                    <input
                      id="session-capacity"
                      aria-label="정원"
                      type="number"
                      min={1}
                      max={500}
                      required
                      value={capacity}
                      onChange={(e) => setCapacity(clampCapacity(Number(e.target.value)))}
                      className="w-11 bg-transparent text-center font-grotesk text-[14px] font-bold tabular-nums text-[#121F18] focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <span className="text-[12.5px] font-semibold text-[#53635A]">명</span>
                  </div>
                  <button
                    type="button"
                    aria-label="정원 증가"
                    data-testid="capacity-increment"
                    onClick={() => setCapacity((c) => clampCapacity(c + 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[#53635A] transition-colors hover:bg-[#EEF4F0] hover:text-[#1B4332]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-[#121F18]">
                  <input
                    type="checkbox"
                    checked={allowWaitlist}
                    onChange={(e) => setAllowWaitlist(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#1B4332]"
                  />
                  대기열 사용
                </label>
              </div>

              {/* Segmented Pricing Track */}
              <div className="grid grid-cols-3 gap-1 rounded-[14px] bg-[#EEF2EF] p-1">
                {(
                  [
                    { id: "free", label: "무료" },
                    { id: "paid", label: "유료" },
                    { id: "deposit", label: "보증금" },
                  ] as Array<{ id: PricingType; label: string }>
                ).map((opt) => {
                  const active = pricingType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`builder-pricing-${opt.id}`}
                      aria-pressed={active}
                      onClick={() => handleSelectPricingType(opt.id)}
                      className={`h-[38px] rounded-[11px] text-[13px] transition-all ${
                        active
                          ? "bg-[#1B4332] font-bold text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.55)]"
                          : "font-semibold text-[#53635A] hover:text-[#121F18]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {isPaid && (
                <div className="grid grid-cols-1 gap-2.5 border-t border-[#121F18]/[0.07] pt-3.5 sm:grid-cols-12">
                  <input
                    id="session-price"
                    data-testid="session-price-input"
                    aria-label="금액"
                    type="text"
                    inputMode="numeric"
                    required
                    value={formattedPriceInput}
                    onChange={(e) => setPriceInput(e.target.value.replace(/[^\d]/g, ""))}
                    placeholder="금액 직접 입력 (원)"
                    className={`${fieldCls} tabular-nums sm:col-span-5`}
                  />
                  <input
                    id="session-bank"
                    data-testid="session-bank-input"
                    aria-label="입금 계좌번호"
                    type="text"
                    required
                    value={bankAccountNotice}
                    onChange={(e) => setBankAccountNotice(e.target.value)}
                    placeholder="은행 · 계좌번호 · 예금주 직접 입력"
                    className={`${fieldCls} sm:col-span-7`}
                  />
                </div>
              )}
            </section>

            {/* 7. 독립된 세션 상세 안내 카드 (항상 노출: 한 줄 소개 · 상세 안내 + 접이식 추가 운영 정보) */}
            <section
              data-testid="session-details-card"
              className="space-y-3 rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[13px] font-bold text-[#121F18]">
                  <span className="flex h-6 w-6 items-center justify-center rounded-[8px] bg-[#EEF4F0] text-[#1B4332]">
                    <FileText className="h-3.5 w-3.5" />
                  </span>
                  <span>세션 상세 안내</span>
                </div>
                <span className="text-[11px] font-semibold text-[#7C8C83]">
                  선택 입력
                </span>
              </div>

              <div className="space-y-2.5">
                <input
                  id="opt-subtitle"
                  data-testid="opt-subtitle-input"
                  aria-label="한 줄 소개"
                  type="text"
                  maxLength={120}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder={activePlaceholders.subtitle}
                  className={fieldCls}
                />
                <textarea
                  id="opt-description"
                  data-testid="opt-description-input"
                  aria-label="상세 안내"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={activePlaceholders.description}
                  className={textareaCls}
                />
              </div>

              <div className="border-t border-[#121F18]/[0.07] pt-3">
                <button
                  type="button"
                  data-testid="builder-advanced-toggle"
                  aria-expanded={advancedOpen}
                  onClick={() => setAdvancedOpen((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 rounded-[12px] bg-[#F7F9F7] px-3.5 py-2.5 text-left text-[12.5px] font-semibold text-[#24332B] transition-colors hover:bg-[#EEF4F0] hover:text-[#1B4332]"
                >
                  <span className="min-w-0 truncate">
                    추가 운영 정보 (사전 질문 · 확정자 집결지 · 오픈채팅 · 환불)
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-2">
                    {extraOpsFilledCount > 0 && (
                      <span
                        data-testid="extra-ops-count"
                        className="rounded-full bg-[#1B4332] px-2 py-0.5 text-[10.5px] font-bold text-[#FAFBF9]"
                      >
                        {extraOpsFilledCount}개 입력됨
                      </span>
                    )}
                    {advancedOpen ? (
                      <ChevronUp className="h-4 w-4 text-[#1B4332]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#53635A]" />
                    )}
                  </span>
                </button>

                {advancedOpen && (
                  <div className="mt-2.5 space-y-2.5">
                    <input
                      id="opt-question"
                      aria-label="사전 질문"
                      type="text"
                      maxLength={120}
                      value={customQuestionLabel}
                      onChange={(e) => setCustomQuestionLabel(e.target.value)}
                      placeholder={activePlaceholders.question}
                      className={fieldCls}
                    />
                    <div className="space-y-2 rounded-[12px] border border-[#121F18]/[0.07] bg-[#FAFBF9] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11.5px] font-bold text-[#121F18]">
                          객관식 선택지 (선택 · 최대 6개)
                        </span>
                        <span className="font-grotesk text-[11px] font-semibold tabular-nums text-[#7C8C83]">
                          {preQuestionOptions.length}/6
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          data-testid="pre-question-option-input"
                          aria-label="객관식 선택지 입력"
                          maxLength={40}
                          value={preOptionDraft}
                          onChange={(e) => setPreOptionDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddPreOption();
                            }
                          }}
                          placeholder={`${activePlaceholders.optionExample} (Enter 또는 + 추가)`}
                          className="h-[36px] min-w-0 flex-1 rounded-[10px] border border-[#121F18]/[0.10] bg-white px-3 text-[12.5px] font-medium text-[#121F18] placeholder:text-[#8A9A91] focus:border-[#1B4332] focus:outline-none"
                        />
                        <button
                          type="button"
                          data-testid="pre-question-option-add"
                          disabled={!preOptionDraft.trim() || preQuestionOptions.length >= 6}
                          onClick={handleAddPreOption}
                          className="inline-flex h-[36px] shrink-0 items-center gap-1 rounded-[10px] border border-[#1B4332]/25 bg-[#EEF4F0] px-3 text-[12px] font-bold text-[#1B4332] transition-colors hover:bg-[#E1ECE4] disabled:opacity-45"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>추가</span>
                        </button>
                      </div>
                      {preQuestionOptions.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {preQuestionOptions.map((opt) => (
                            <span
                              key={opt}
                              className="inline-flex items-center gap-1 rounded-full border border-[#1B4332]/20 bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#1B4332]"
                            >
                              <span>{opt}</span>
                              <button
                                type="button"
                                aria-label={`${opt} 삭제`}
                                onClick={() =>
                                  setPreQuestionOptions((prev) =>
                                    prev.filter((x) => x !== opt)
                                  )
                                }
                                className="rounded-full p-0.5 text-[#7C8C83] hover:bg-[#EEF4F0] hover:text-[#121F18]"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#7C8C83]">
                          선택지를 추가하면 게스트가 칩 버튼으로 원터치 선택하고, 비워두면 주관식으로 입력합니다.
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        id="opt-meeting-note"
                        aria-label="확정자 전용 집결지 메모"
                        type="text"
                        value={exactMeetingNote}
                        onChange={(e) => setExactMeetingNote(e.target.value)}
                        placeholder="확정자 전용 집결지 메모"
                        className={fieldCls}
                      />
                      <input
                        id="opt-openchat"
                        aria-label="확정자 오픈채팅 링크"
                        type="url"
                        value={openchatUrl}
                        onChange={(e) => setOpenchatUrl(e.target.value)}
                        placeholder="확정자 오픈채팅 링크 (https://...)"
                        className={fieldCls}
                      />
                    </div>
                    <div className="space-y-1">
                      <input
                        id="opt-refund"
                        aria-label="취소 · 환불 안내"
                        type="text"
                        value={refundPolicy}
                        onChange={(e) => setRefundPolicy(e.target.value)}
                        placeholder="예: 시작 24시간 전까지 무료 취소 · 우천 시 전날 21시 알림톡 안내"
                        className={fieldCls}
                      />
                      <p className="px-0.5 text-[11px] text-[#7C8C83]">
                        비워두면 기본 취소 · 우천 안내 문구가 초대장에 자동으로 표시됩니다.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* 8. 공개 · 운영 옵션 (4개 완전 독립 스위치) */}
            <section className="space-y-3.5 rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 sm:p-5">
              <div className="flex items-center gap-2 text-[13px] font-bold text-[#121F18]">
                <span className="flex h-6 w-6 items-center justify-center rounded-[8px] bg-[#EEF4F0] text-[#1B4332]">
                  <Settings2 className="h-3.5 w-3.5" />
                </span>
                <span>공개 · 운영 옵션</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11.5px] font-semibold text-[#7C8C83]">
                  게스트 안심 태그 (선택)
                </span>
                {(["beginner_friendly", "solo_friendly"] as const).map((tag) => {
                  const active = welcomeTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      data-testid={`builder-welcome-tag-${tag}`}
                      aria-pressed={active}
                      onClick={() => toggleWelcomeTag(tag)}
                      className={`inline-flex h-8 items-center rounded-full border px-3 text-[12px] font-semibold transition-colors ${
                        active
                          ? "border-[#1B4332] bg-[#1B4332] text-[#FAFBF9]"
                          : "border-[#121F18]/[0.10] bg-[#FAFBF9] text-[#53635A] hover:border-[#1B4332]/35 hover:text-[#121F18]"
                      }`}
                    >
                      {WELCOME_TAG_LABELS[tag]}
                    </button>
                  );
                })}
              </div>

              {/* P0-5: Explicit Visibility 2-Way Segmented Selector */}
              <div className="space-y-1.5">
                <div
                  role="group"
                  aria-label="공개 범위 선택"
                  className="grid grid-cols-2 gap-1 rounded-[14px] bg-[#EEF2EF] p-1"
                >
                  <button
                    type="button"
                    data-testid="visibility-public-explore"
                    aria-pressed={isPublicExplore}
                    onClick={() => setIsPublicExplore(true)}
                    className={`h-[40px] rounded-[11px] px-2 text-[12.5px] transition-all sm:text-[13px] ${
                      isPublicExplore
                        ? "bg-[#1B4332] font-bold text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.55)]"
                        : "font-semibold text-[#53635A] hover:text-[#121F18]"
                    }`}
                  >
                    전체 공개 (캘린더 노출)
                  </button>
                  <button
                    type="button"
                    data-testid="visibility-link-only"
                    aria-pressed={!isPublicExplore}
                    onClick={() => setIsPublicExplore(false)}
                    className={`h-[40px] rounded-[11px] px-2 text-[12.5px] transition-all sm:text-[13px] ${
                      !isPublicExplore
                        ? "bg-[#1B4332] font-bold text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.55)]"
                        : "font-semibold text-[#53635A] hover:text-[#121F18]"
                    }`}
                  >
                    링크 전용 (비공개)
                  </button>
                </div>
                <p className="px-0.5 text-[11px] font-medium text-[#7C8C83]">
                  {isPublicExplore
                    ? "전국 공개 캘린더와 홈 목록에 노출되어 누구나 탐색할 수 있습니다."
                    : "전국 캘린더에 노출되지 않으며, 초대 링크를 받은 사람만 접근할 수 있습니다."}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <ToggleSwitchCard
                  testId="toggle-members-only"
                  label="정회원 전용"
                  description="크루 정회원만 신청 가능"
                  checked={membersOnly}
                  onToggle={() => setMembersOnly((v) => !v)}
                />
                <ToggleSwitchCard
                  testId="toggle-approval-required"
                  label="호스트 승인제"
                  description="신청 확인 후 확정"
                  checked={approvalRequired}
                  onToggle={() => setApprovalRequired((v) => !v)}
                />
                <ToggleSwitchCard
                  testId="toggle-require-waiver"
                  label="안전 면책 동의"
                  description="참여 전 기본 동의서 확인"
                  checked={requireWaiver}
                  onToggle={() => setRequireWaiver((v) => !v)}
                />
              </div>
            </section>

            {/* 8. FULL-WIDTH DEEP PINE PUBLISH CTA + 1-LINE PRE-PUBLISH SUMMARY */}
            <div className="space-y-2.5 pt-1">
              <div
                data-testid="publish-summary-line"
                className="flex items-center justify-center rounded-[12px] border border-[#121F18]/[0.07] bg-white px-3.5 py-2 text-center text-[12px] font-semibold text-[#53635A]"
              >
                {publishSummaryLine}
              </div>
              <button
                type="submit"
                data-testid="publish-session-btn"
                disabled={submitting}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] text-[15px] font-bold text-[#FAFBF9] shadow-[0_14px_30px_-14px_rgba(27,67,50,0.55)] transition-colors hover:bg-[#245741] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/40"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEditMode
                  ? "세션 변경사항 저장하기"
                  : "세션 발행하고 초대 링크 만들기"}
              </button>
            </div>
          </form>

          {/* RIGHT 5 COLUMNS: DESKTOP STICKY REAL-TIME LIVE PREVIEW */}
          <aside className="hidden lg:sticky lg:top-[82px] lg:col-span-5 lg:flex lg:flex-col">
            <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
              <div className="inline-flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1B4332]/45" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#1B4332]" />
                </span>
                <span className="text-[12.5px] font-bold text-[#121F18]">
                  실시간 미리보기
                </span>
              </div>

              {renderPreviewModeSwitcher("desktop")}
            </div>

            <p
              data-testid="preview-helper-copy"
              className="mb-2.5 px-0.5 text-[11.5px] font-medium text-[#7C8C83]"
            >
              {previewHelperCopy}
            </p>

            {renderLivePreview()}
          </aside>
        </div>
      </div>

      {/* MOBILE LIVE PREVIEW BOTTOM SHEET */}
      {mobilePreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="실시간 미리보기"
          data-testid="mobile-preview-sheet"
          className="fixed inset-0 z-50 flex items-end bg-[#121F18]/45 backdrop-blur-xs lg:hidden"
          onClick={() => setMobilePreviewOpen(false)}
        >
          <div
            className="max-h-[88vh] w-full overflow-y-auto rounded-t-[28px] bg-[#FAFBF9] px-4 pb-[calc(24px+env(safe-area-inset-bottom))] pt-3 shadow-[0_-20px_50px_-16px_rgba(18,31,24,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#121F18]/15"
              aria-hidden="true"
            />

            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#1B4332]" aria-hidden="true" />
                <span className="text-[14px] font-bold text-[#121F18]">
                  실시간 미리보기
                </span>
              </div>

              <div className="flex items-center gap-2">
                {renderPreviewModeSwitcher("mobile")}
                <button
                  type="button"
                  data-testid="mobile-preview-close"
                  onClick={() => setMobilePreviewOpen(false)}
                  aria-label="미리보기 닫기"
                  className="rounded-full border border-[#121F18]/[0.1] bg-white p-1.5 text-[#53635A] transition-colors hover:border-[#1B4332]/30 hover:text-[#121F18]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <p className="mb-3 text-[11.5px] font-medium text-[#7C8C83]">
              {previewHelperCopy}
            </p>

            {renderLivePreview()}
          </div>
        </div>
      )}
    </div>
  );
}

function NewSessionBuilderContent() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const copyId = searchParams.get("copy");
  const { hydrated, myHostProfile, getSessionById } = useApp();

  const editTarget = editId ? getSessionById(editId) : undefined;
  const isEditMode = Boolean(editId && editTarget);
  const copyTarget = !editId && copyId ? getSessionById(copyId) : undefined;

  const formKey = !hydrated
    ? "loading"
    : editId
      ? `edit:${editId}:${editTarget ? "ready" : "wait"}`
      : copyId
        ? `copy:${copyId}:${copyTarget ? "ready" : "wait"}`
        : `new:${myHostProfile?.id ?? "guest"}`;

  return (
    <NewSessionBuilderInner
      key={formKey}
      editTarget={editTarget}
      copyTarget={copyTarget}
      isEditMode={isEditMode}
    />
  );
}

export default function NewSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1160px] px-4 py-16 text-center text-sm text-[#53635A]">
          불러오는 중...
        </div>
      }
    >
      <NewSessionBuilderContent />
    </Suspense>
  );
}
