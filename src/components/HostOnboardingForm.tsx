"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Lock,
  Save,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  RESERVED_HOST_HANDLES,
  extractHostInitials,
  normalizeHostHandle,
  useApp,
} from "@/lib/store";
import {
  CORE_SPORT_CATEGORIES,
  HOST_TYPE_LABELS,
  HostProfile,
  HostType,
  SPORT_META_CONFIG,
  SportCategory,
} from "@/lib/types";
import { ImageFramingModal } from "./ImageFramingModal";

const COVER_PRESETS: Array<{ label: string; url: string }> = [
  { label: "한강 러닝", url: "/posters/run-club.jpg" },
  { label: "트레일 능선", url: "/posters/trail-run.jpg" },
  { label: "하이킹 숲길", url: "/posters/hiking.jpg" },
  { label: "HYROX", url: "/posters/hyrox.jpg" },
  { label: "리커버리", url: "/posters/wellness.jpg" },
];

const HOST_TYPE_CARDS: Array<{
  id: HostType;
  label: string;
  desc: string;
}> = [
  {
    id: "influencer",
    label: "개인 · 크리에이터",
    desc: "일반 러너·아웃도어 리더·인플루언서 누구나",
  },
  {
    id: "crew",
    label: "커뮤니티 크루",
    desc: "정기 러닝·트레일·아웃도어 크루 운영",
  },
  {
    id: "coach",
    label: "전문 코치",
    desc: "러닝·HYROX·요가 클래스 및 트레이닝",
  },
  {
    id: "brand",
    label: "스포츠 브랜드",
    desc: "팝업 커뮤니티·브랜드 이벤트 운영",
  },
];

export interface HostOnboardingFormProps {
  mode: "create" | "edit";
  initialProfile?: HostProfile;
  onComplete?: (host?: HostProfile) => void;
}

export function HostOnboardingForm({
  mode,
  initialProfile,
  onComplete,
}: HostOnboardingFormProps) {
  const { hosts, crewChatUrls, createHostProfile, updateHostProfile, uploadPoster } =
    useApp();

  const [name, setName] = useState(initialProfile?.name ?? "");
  const [handle, setHandle] = useState(initialProfile?.handle ?? "");
  const [hostType, setHostType] = useState<HostType>(
    initialProfile?.hostType ?? "influencer"
  );
  const [primarySports, setPrimarySports] = useState<SportCategory[]>(
    initialProfile?.primarySports?.length
      ? initialProfile.primarySports
      : ["running"]
  );
  const [coverUrl, setCoverUrl] = useState(
    initialProfile?.coverUrl || "/posters/run-club.jpg"
  );
  const [tagline, setTagline] = useState(initialProfile?.tagline ?? "");
  const [bio, setBio] = useState(initialProfile?.bio ?? "");
  const [instagramHandle, setInstagramHandle] = useState(
    (initialProfile?.instagramHandle ?? "").replace(/^@+/, "")
  );
  const [bankInfo, setBankInfo] = useState(initialProfile?.bankInfo ?? "");
  const [homeRegion, setHomeRegion] = useState(initialProfile?.homeRegion ?? "");
  const [regularSchedule, setRegularSchedule] = useState(
    initialProfile?.regularSchedule ?? ""
  );
  const [paceRange, setPaceRange] = useState(initialProfile?.paceRange ?? "");
  const [isRecruitingMembers, setIsRecruitingMembers] = useState(
    initialProfile?.isRecruitingMembers ?? true
  );
  const [memberJoinQuestion, setMemberJoinQuestion] = useState(
    initialProfile?.memberJoinQuestion ?? ""
  );
  const [coachCredentialsText, setCoachCredentialsText] = useState(
    (initialProfile?.coachCredentials ?? []).join(", ")
  );
  const [crewChatUrlDraft, setCrewChatUrlDraft] = useState<string | null>(null);
  const crewChatUrl =
    crewChatUrlDraft ??
    (initialProfile ? crewChatUrls[initialProfile.id] ?? "" : "");
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cleanHandle = useMemo(() => normalizeHostHandle(handle), [handle]);

  const handleStatus = useMemo(() => {
    if (!cleanHandle) {
      return {
        state: "empty" as const,
        label: "영문 소문자·숫자·밑줄(_) 3자 이상",
      };
    }
    if (cleanHandle.length < 3) {
      return {
        state: "invalid" as const,
        label: "3자 이상 입력해 주세요",
      };
    }
    if (RESERVED_HOST_HANDLES.has(cleanHandle)) {
      return {
        state: "taken" as const,
        label: "시스템 예약어는 사용할 수 없습니다",
      };
    }
    const takenByOther = hosts.some(
      (h) =>
        h.handle.toLowerCase() === cleanHandle &&
        h.id !== initialProfile?.id
    );
    if (takenByOther) {
      return {
        state: "taken" as const,
        label: "이미 사용 중인 핸들입니다",
      };
    }
    return {
      state: "available" as const,
      label: "사용 가능",
    };
  }, [cleanHandle, hosts, initialProfile?.id]);

  const toggleSport = (sport: SportCategory) => {
    setPrimarySports((prev) => {
      if (prev.includes(sport)) {
        if (prev.length === 1) return prev; // 최소 1개 유지
        return prev.filter((s) => s !== sport);
      }
      return [...prev, sport];
    });
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingCoverFile(file);
    e.target.value = "";
  };

  const handleConfirmFramedCover = async (framedFile: File) => {
    setUploadingCover(true);
    try {
      const url = await uploadPoster(framedFile);
      if (url) setCoverUrl(url);
    } finally {
      setUploadingCover(false);
      setPendingCoverFile(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (name.trim().length < 2) {
      setErrorMsg("호스트 · 크루명을 2자 이상 입력해 주세요.");
      return;
    }
    if (handleStatus.state !== "available") {
      setErrorMsg(handleStatus.label);
      return;
    }
    if (tagline.trim().length < 2) {
      setErrorMsg("한 줄 슬로건을 입력해 주세요.");
      return;
    }

    const parsedCredentials = coachCredentialsText
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    if (mode === "create") {
      const res = await createHostProfile({
        name: name.trim(),
        handle: cleanHandle,
        hostType,
        tagline: tagline.trim(),
        bio: bio.trim(),
        instagramHandle: instagramHandle.trim().replace(/^@+/, ""),
        primarySports,
        coverUrl,
        bankInfo: bankInfo.trim(),
        homeRegion: homeRegion.trim(),
        regularSchedule: regularSchedule.trim(),
        paceRange: paceRange.trim(),
        isRecruitingMembers,
        memberJoinQuestion: memberJoinQuestion.trim(),
        coachCredentials: parsedCredentials,
        crewChatUrl: crewChatUrl.trim(),
      });
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }
      onComplete?.(res.host);
    } else {
      const res = await updateHostProfile({
        name: name.trim(),
        handle: cleanHandle,
        hostType,
        tagline: tagline.trim(),
        bio: bio.trim(),
        instagramHandle: instagramHandle.trim().replace(/^@+/, ""),
        primarySports,
        coverUrl,
        bankInfo: bankInfo.trim(),
        homeRegion: homeRegion.trim(),
        regularSchedule: regularSchedule.trim(),
        paceRange: paceRange.trim(),
        isRecruitingMembers,
        memberJoinQuestion: memberJoinQuestion.trim(),
        coachCredentials: parsedCredentials,
        crewChatUrl: crewChatUrl.trim(),
      });
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }
      onComplete?.(initialProfile);
    }
  };

  const previewInitials = extractHostInitials(name || "BR");
  const inputCls =
    "w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13.5px] text-[#0E0F10] transition-colors placeholder:text-[#8E9298] focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]";

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Main Form (7 Cols) */}
      <form
        onSubmit={handleSubmit}
        data-testid="host-onboarding-form"
        className="lg:col-span-7 space-y-5 rounded-[8px] border border-[#E6E5E0] bg-white p-5 sm:p-7"
      >
        <div className="border-b border-[#E6E5E0] pb-4">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
            {mode === "create"
              ? "30초 호스트 등록 · 평생 월 0원"
              : "링크인바이오 캘린더 설정"}
          </p>
          <h2 className="mt-2 font-display text-[22px] sm:text-[26px] font-extrabold tracking-[-0.035em] text-[#0E0F10] break-keep">
            {mode === "create"
              ? "나만의 호스트 · 크루 캘린더 만들기"
              : "호스트 프로필 수정"}
          </h2>
          <p className="mt-1 text-[13px] text-[#5A5D62] break-keep">
            {mode === "create"
              ? "인스타 프로필에 바로 걸 수 있는 전용 /@handle 링크와 정산 정보를 먼저 설정하세요."
              : "수정 사항은 내 전용 캘린더 페이지와 모든 세션 카드에 즉시 반영됩니다."}
          </p>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-[6px] border border-[#E8451E]/35 bg-[#E8451E]/[0.06] px-3.5 py-2.5 text-[12.5px] font-medium text-[#B93212]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 1. Host / Crew Name */}
        <div className="space-y-1.5">
          <label className="block text-[12.5px] font-bold text-[#0E0F10]">
            1. 호스트 · 크루명 <span className="text-[#E8451E]">*</span>
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 한강 주말 러너 민수, 성수 나이트 러너스, 코치 지훈"
            className={inputCls}
          />
        </div>

        {/* 2. Dedicated URL Handle + Real-Time Availability Check */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-[12.5px] font-bold text-[#0E0F10]">
              2. 나만의 전용 URL 핸들 <span className="text-[#E8451E]">*</span>
            </label>
            <span
              data-testid="handle-status-badge"
              className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${
                handleStatus.state === "available"
                  ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                  : handleStatus.state === "taken" ||
                      handleStatus.state === "invalid"
                    ? "border-[#E8451E]/35 bg-[#E8451E]/[0.08] text-[#E8451E]"
                    : "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62]"
              }`}
            >
              {handleStatus.state === "available" && (
                <CheckCircle2 className="h-3 w-3" />
              )}
              {handleStatus.label}
            </span>
          </div>

          <div className="flex items-center overflow-hidden rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] transition-colors focus-within:border-[#0E0F10] focus-within:bg-white">
            <span className="shrink-0 select-none border-r border-[#DCDAD3] bg-[#EEEDE8] px-3 py-2.5 font-mono text-[12px] text-[#5A5D62]">
              backtoraw.kr/@
            </span>
            <input
              type="text"
              required
              value={handle}
              onChange={(e) => setHandle(normalizeHostHandle(e.target.value))}
              placeholder="seongsu_runners"
              className="w-full bg-transparent px-3 py-2.5 font-mono text-[13px] font-semibold text-[#0E0F10] outline-none placeholder:font-normal placeholder:text-[#8E9298]"
            />
          </div>
        </div>

        {/* 3. Host Type Cards */}
        <div className="space-y-1.5">
          <label className="block text-[12.5px] font-bold text-[#0E0F10]">
            3. 호스트 유형
          </label>
          <div className="grid grid-cols-2 gap-2">
            {HOST_TYPE_CARDS.map((card) => {
              const active = hostType === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setHostType(card.id)}
                  className={`rounded-[6px] border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                    active
                      ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                      : "border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10] hover:border-[#0E0F10] hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[13px] font-bold">{card.label}</span>
                    {active && <Check className="h-3.5 w-3.5 text-[#E8451E]" />}
                  </div>
                  <p
                    className={`mt-0.5 text-[11px] leading-snug ${
                      active ? "text-white/75" : "text-[#5A5D62]"
                    }`}
                  >
                    {card.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Primary Sports (Multi-select Core 4 Areas) */}
        <div className="space-y-1.5">
          <label className="block text-[12.5px] font-bold text-[#0E0F10]">
            4. 주요 활동 영역 (복수 선택 가능)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {CORE_SPORT_CATEGORIES.map((sport) => {
              const active = primarySports.includes(sport);
              return (
                <button
                  key={sport}
                  type="button"
                  onClick={() => toggleSport(sport)}
                  className={`inline-flex items-center gap-1 rounded-[6px] border px-3.5 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                    active
                      ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                      : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                  }`}
                >
                  {active && <Check className="h-3 w-3 text-[#E8451E]" />}
                  {SPORT_META_CONFIG[sport].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Cover Image Presets + Upload */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#0E0F10]">
              <ImageIcon className="h-3.5 w-3.5 text-[#5A5D62]" /> 5. 캘린더 커버 이미지
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]">
              {uploadingCover ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Upload className="h-3 w-3" />
              )}
              내 사진 업로드
              <input
                type="file"
                accept="image/*"
                onChange={handleCoverUpload}
                className="hidden"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {COVER_PRESETS.map((preset) => {
              const active = coverUrl === preset.url;
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setCoverUrl(preset.url)}
                  className="group space-y-1 text-left focus-visible:outline-none"
                >
                  <div
                    className={`aspect-[4/3] overflow-hidden rounded-[6px] border-2 bg-[#EEEDE8] transition-colors ${
                      active
                        ? "border-[#0E0F10] ring-1 ring-[#0E0F10]"
                        : "border-transparent opacity-80 group-hover:border-[#DCDAD3] group-hover:opacity-100"
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p
                    className={`truncate text-[10.5px] ${
                      active
                        ? "font-bold text-[#0E0F10]"
                        : "font-medium text-[#5A5D62]"
                    }`}
                  >
                    {preset.label}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6. Tagline, Bio, Instagram, Bank Info */}
        <div className="space-y-4 border-t border-[#E6E5E0] pt-4">
          <div className="space-y-1.5">
            <label className="block text-[12.5px] font-bold text-[#0E0F10]">
              6. 한 줄 슬로건 <span className="text-[#E8451E]">*</span>
            </label>
            <input
              type="text"
              required
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="예: 매주 목요일 밤, 여의도 한강을 함께 달리는 오픈 러닝 크루"
              className={inputCls}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[12.5px] font-bold text-[#0E0F10]">
              호스트 소개 & 경력{" "}
              <span className="font-normal text-[#8E9298]">(선택)</span>
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="크루 분위기, 코칭 이력, 주로 활동하는 서울 코스를 자유롭게 소개해 주세요."
              className={inputCls}
            />
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-bold text-[#0E0F10]">
                인스타그램 ID{" "}
                <span className="font-normal text-[#8E9298]">(선택)</span>
              </label>
              <div className="flex items-center overflow-hidden rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] transition-colors focus-within:border-[#0E0F10] focus-within:bg-white">
                <span className="select-none pl-3 font-mono text-[13px] font-bold text-[#8E9298]">
                  @
                </span>
                <input
                  type="text"
                  value={instagramHandle}
                  onChange={(e) =>
                    setInstagramHandle(e.target.value.replace(/^@+/, ""))
                  }
                  placeholder="instagram_id"
                  className="w-full bg-transparent px-1.5 py-2.5 font-mono text-[13px] text-[#0E0F10] outline-none placeholder:text-[#8E9298]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-bold text-[#0E0F10]">
                기본 정산 계좌{" "}
                <span className="font-normal text-[#8E9298]">(선택)</span>
              </label>
              <input
                type="text"
                value={bankInfo}
                onChange={(e) => setBankInfo(e.target.value)}
                placeholder="토스뱅크 1000-0000-0000 (예금주)"
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* 7. Crew OS Metadata (Optional — Displayed on /@handle Crew Home) */}
        <div className="space-y-4 border-t border-[#E6E5E0] pt-5">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
              <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
              CREW OS · 크루 운영 정보 (선택 · 크루 홈에 표시)
            </p>
            <p className="mt-1 text-[12px] text-[#5A5D62] break-keep">
              정기 러닝·트레일·아웃도어 크루를 운영한다면 거점·정기 일정·신입 모집 설정을 채워두세요.
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-bold text-[#0E0F10]">
                주 활동 거점
              </label>
              <input
                type="text"
                value={homeRegion}
                onChange={(e) => setHomeRegion(e.target.value)}
                placeholder="예: 반포 한강공원 · 잠수교"
                className={inputCls}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-bold text-[#0E0F10]">
                정기 모임 일정
              </label>
              <input
                type="text"
                value={regularSchedule}
                onChange={(e) => setRegularSchedule(e.target.value)}
                placeholder="예: 매주 수 20:00 · 토 07:30"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 sm:items-end">
            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-bold text-[#0E0F10]">
                주요 페이스 · 레벨
              </label>
              <input
                type="text"
                value={paceRange}
                onChange={(e) => setPaceRange(e.target.value)}
                placeholder="예: 5'00&quot;~6'30&quot; · 초보 환영"
                className={inputCls}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-bold text-[#0E0F10]">
                신입 크루원 모집
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsRecruitingMembers(true)}
                  className={`rounded-[6px] border py-2.5 text-[12px] font-bold transition-colors ${
                    isRecruitingMembers
                      ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                      : "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62] hover:border-[#0E0F10]"
                  }`}
                >
                  모집 중 (ON)
                </button>
                <button
                  type="button"
                  onClick={() => setIsRecruitingMembers(false)}
                  className={`rounded-[6px] border py-2.5 text-[12px] font-bold transition-colors ${
                    !isRecruitingMembers
                      ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                      : "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62] hover:border-[#0E0F10]"
                  }`}
                >
                  모집 마감 (OFF)
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[12.5px] font-bold text-[#0E0F10]">
              크루 가입 신청 질문
            </label>
            <input
              type="text"
              value={memberJoinQuestion}
              onChange={(e) => setMemberJoinQuestion(e.target.value)}
              placeholder="예: 평소 10K 페이스와 크루 참여 목표를 알려주세요"
              className={inputCls}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[12.5px] font-bold text-[#0E0F10]">
              코치 자격 · 주요 이력{" "}
              <span className="font-normal text-[#8E9298]">(클래스 상세에 표시 · 쉼표 구분)</span>
            </label>
            <input
              type="text"
              value={coachCredentialsText}
              onChange={(e) => setCoachCredentialsText(e.target.value)}
              placeholder="예: 페도티스트 3급, 풀코스 2:48, 슈피팅 2,000명+"
              className={inputCls}
            />
          </div>

          <div className="space-y-1.5 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
            <label className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#0E0F10]">
              <Lock className="h-3.5 w-3.5 text-[#5A5D62]" />
              정회원 전용 오픈채팅 링크
            </label>
            <p className="text-[11.5px] leading-relaxed text-[#5A5D62]">
              외부에 절대 공개되지 않으며, 크루장이 <strong className="font-semibold text-[#0E0F10]">승인한 정회원에게만 자동 공개</strong>됩니다.
            </p>
            <input
              type="url"
              value={crewChatUrl}
              onChange={(e) => setCrewChatUrlDraft(e.target.value)}
              placeholder="https://open.kakao.com/o/..."
              className="w-full rounded-[6px] border border-[#DCDAD3] bg-white px-3.5 py-2 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] focus:border-[#0E0F10] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || uploadingCover}
          className="inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] py-3.5 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E] active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : mode === "create" ? (
            <Sparkles className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {mode === "create"
            ? "내 호스트 캘린더 개설하기"
            : "호스트 프로필 저장하기"}
        </button>
      </form>

      {/* Right Live Link-in-Bio Mini Preview Card (5 Cols — Zero Stickers over Photo) */}
      <aside className="lg:col-span-5 lg:sticky lg:top-[80px] space-y-2.5">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E9298]">
          LIVE LINK-IN-BIO PREVIEW
        </p>

        <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white">
          <div className="aspect-[3/1] w-full bg-[#EEEDE8]">
            <img
              src={coverUrl}
              alt="커버 미리보기"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="px-5 pb-5">
            <div className="-mt-7 relative z-10 flex h-14 w-14 items-center justify-center rounded-[6px] border-[3px] border-white bg-[#0E0F10] font-display text-[15px] font-extrabold text-white">
              {previewInitials}
            </div>

            <div className="mt-3">
              <p className="text-[11.5px] font-semibold text-[#5A5D62]">
                {HOST_TYPE_LABELS[hostType]}
              </p>
              <h3 className="mt-0.5 font-display text-[18px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
                {name.trim() || "호스트 · 크루명"}
              </h3>
              <p className="mt-0.5 font-mono text-[12px] text-[#8E9298]">
                backtoraw.kr/@{cleanHandle || "your_handle"}
                {instagramHandle.trim()
                  ? ` · @${instagramHandle.trim().replace(/^@+/, "")}`
                  : ""}
              </p>
            </div>

            <p className="mt-2.5 text-[13px] font-medium leading-snug text-[#0E0F10] break-keep">
              {tagline.trim() || "한 줄 슬로건이 이곳에 표시됩니다."}
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {primarySports.map((sp) => (
                <span
                  key={sp}
                  className="rounded-[4px] bg-[#F5F4F0] px-2 py-0.5 text-[11px] font-medium text-[#5A5D62]"
                >
                  {SPORT_META_CONFIG[sp].label}
                </span>
              ))}
            </div>

            {(homeRegion.trim() || regularSchedule.trim() || paceRange.trim()) && (
              <div className="mt-3.5 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-3 py-2.5 space-y-1 text-[11.5px] text-[#5A5D62]">
                {homeRegion.trim() && (
                  <p className="truncate">
                    <span className="font-semibold text-[#0E0F10]">거점</span> · {homeRegion.trim()}
                  </p>
                )}
                {regularSchedule.trim() && (
                  <p className="truncate">
                    <span className="font-semibold text-[#0E0F10]">정기</span> · {regularSchedule.trim()}
                  </p>
                )}
                {paceRange.trim() && (
                  <p className="truncate">
                    <span className="font-semibold text-[#0E0F10]">페이스</span> · {paceRange.trim()}
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-[#E6E5E0] pt-3 text-[11.5px] tabular-nums text-[#8E9298]">
              <span>호스트 월 0원 · 티켓가 100% 정산</span>
              <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#0E0F10]">
                {isRecruitingMembers && (
                  <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                )}
                {isRecruitingMembers ? "신입 모집 중" : "FOUNDING HOST"}
              </span>
            </div>
          </div>
        </div>
      </aside>

      <ImageFramingModal
        file={pendingCoverFile}
        aspectRatio={3 / 1}
        outputWidth={1440}
        outputHeight={480}
        title="호스트 커버 배너 비율 맞추기 (3:1)"
        onCancel={() => setPendingCoverFile(null)}
        onConfirm={handleConfirmFramedCover}
      />
    </div>
  );
}
