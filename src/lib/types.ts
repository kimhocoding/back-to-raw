export type SportCategory =
  // 01 MOVE (움직이고 활동하기)
  | "running"
  | "trail"
  | "hiking"
  | "fitness"
  | "hyrox"
  | "yoga"
  | "pilates"
  | "cycling"
  | "climbing"
  | "water"
  // 02 RECOVER (쉬고 회복하기)
  | "recovery"
  | "mobility"
  | "sauna"
  | "therapy"
  | "wellness"
  // 03 MIND (마음 돌보기)
  | "mindfulness"
  | "breathwork"
  | "soundbath"
  | "journaling"
  | "tea"
  // 04 GROW (배우고 성장하기)
  | "workshop"
  | "coaching"
  | "reading"
  | "nutrition"
  | "routine"
  // 05 EXPLORE (새로운 경험하기)
  | "earthing"
  | "retreat"
  | "social"
  | "outdoor"
  | "ritual";

export type WellnessPillarId = "move" | "recover" | "mind" | "grow" | "explore";
export type WellnessSpectrum = WellnessPillarId;

export type SessionType =
  | "influencer"
  | "crew_regular"
  | "paid_class"
  | "brand_trial";

export type SessionPillar = "event" | "class" | "crew";
export type ScheduleType = "short" | "regular";
export type SessionVisibility = "public" | "members_only";
export type OccurrenceStatus = "scheduled" | "completed" | "cancelled";
export type OccurrenceCheckinStatus = "present" | "absent" | "noshow";
export type CohostRole = "manager" | "staff";
export type CohostStatus = "pending" | "accepted" | "revoked";

export type PricingType = "free" | "deposit" | "paid" | "sponsor";
export type FeePayer = "guest" | "host";

export type HostType = "influencer" | "coach" | "crew" | "brand";

export type HostPayoutTaxType = "individual" | "sole_proprietor" | "corporate";

export const HOST_PAYOUT_TAX_LABELS: Record<HostPayoutTaxType, string> = {
  individual: "개인 (프리랜서 · 일반)",
  sole_proprietor: "개인사업자",
  corporate: "법인사업자",
};

export interface HostPayoutAccount {
  hostId: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  taxType: HostPayoutTaxType;
  payoutMemo: string;
  updatedAt: string;
}

export type CrewMemberStatus = "pending" | "active" | "inactive" | "rejected";
export type CrewMemberRole = "leader" | "staff" | "pacer" | "member";

export interface CrewMember {
  id: string;
  hostId: string;
  userId: string;
  memberName: string;
  memberInitials: string;
  status: CrewMemberStatus;
  role: CrewMemberRole;
  cohortLabel: string;
  joinAnswer: string;
  emergencyContact: string;
  adminMemo: string;
  joinedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const CREW_ROLE_LABELS: Record<CrewMemberRole, string> = {
  leader: "리더",
  staff: "운영진",
  pacer: "페이서·서포터",
  member: "정회원",
};

export const CREW_STATUS_LABELS: Record<CrewMemberStatus, string> = {
  pending: "가입 대기",
  active: "정회원",
  inactive: "휴면",
  rejected: "거절",
};

export type RegistrationStatus =
  | "pending_payment"
  | "confirmed"
  | "waitlisted"
  | "attended"
  | "noshow"
  | "cancelled";

export type AttributionRef = "host_link" | "discover" | "direct";
export type PaymentMethod = "none" | "tosspay" | "kakaopay" | "card" | "bank_transfer";
export type TimeSlotFilter = "all" | "morning" | "afternoon" | "weekday_evening" | "weekend";

export type WelcomeTag = "beginner_friendly" | "solo_friendly";

export const WELCOME_TAG_LABELS = {
  beginner_friendly: "초보 환영",
  solo_friendly: "혼자 참여 OK",
} as const;

export interface SportMeta {
  // Guest Welcome Signals
  welcomeTags?: Array<"beginner_friendly" | "solo_friendly">;
  // Move (Running, Trail, Hiking, Fitness, Yoga, etc.)
  distanceKm?: number;
  paceGroups?: string[];
  bagDrop?: boolean;
  showerAvailable?: boolean;
  routeNote?: string;
  mountainName?: string;
  elevationGainM?: number;
  difficulty?: "입문" | "초중급" | "중급" | "상급";
  gearChecklist?: string[];
  environment?: "실외" | "실내" | "실내·외 복합";
  intensity?: 1 | 2 | 3 | 4 | 5;
  equipmentNote?: string;
  // Brand Trial / Collab
  brandName?: string;
  featuredProduct?: string;
  collectShoeSize?: boolean;
}

export interface UserProfile {
  id: string;
  displayName: string;
  email: string;
  avatarInitials: string;
  avatarBg: string;
  avatarUrl?: string;
  emergencyContact: string;
  bio: string;
  favoriteSports: SportCategory[];
  totalAttended: number;
  totalNoshow: number;
  attendanceRate: number;
  ownedHostId?: string;
}

export interface TicketTier {
  id: string;
  name: string;
  priceKrw: number;
  capacity: number;
  description?: string;
  sessionsCount?: number;
}

export interface ClassTimelineStep {
  time: string;
  title: string;
  detail?: string;
}

export interface ClassDetails {
  targetAudience?: string;
  timeline?: ClassTimelineStep[];
  includedItems?: string[];
  bringItems?: string[];
}

export interface AutoAlimtalkSettings {
  apply: boolean;
  confirm: boolean;
  status: boolean;
  reminder: boolean;
}

export const DEFAULT_AUTO_ALIMTALK_SETTINGS: AutoAlimtalkSettings = {
  apply: true,
  confirm: true,
  status: true,
  reminder: true,
};

export interface DefaultCohostPreset {
  role: CohostRole;
  label: string;
  displayName?: string;
}

export interface HostProfile {
  id: string;
  ownerId: string;
  handle: string;
  name: string;
  hostType: HostType;
  tagline: string;
  bio: string;
  avatarInitials: string;
  avatarUrl?: string;
  accentColor: string;
  coverUrl: string;
  instagramHandle: string;
  primarySports: SportCategory[];
  isVerified: boolean;
  isFoundingHost: boolean;
  bankInfo: string;
  defaultPayoutAccount?: string;
  defaultOpenchatUrl?: string;
  defaultCohosts?: DefaultCohostPreset[];
  defaultPaymentLink?: string;
  totalSessionsHosted: number;
  avgAttendanceRate: number;
  followerCount: number;
  homeRegion: string;
  regularSchedule: string;
  paceRange: string;
  isRecruitingMembers: boolean;
  memberJoinQuestion: string;
  memberCount: number;
  coachCredentials: string[];
}

export interface SessionItem {
  id: string;
  hostId: string;
  slug: string;
  shortCode?: string;
  title: string;
  subtitle: string;
  description: string;
  posterUrl: string;
  sportCategory: SportCategory;
  sessionType: SessionType;
  pillar: SessionPillar;
  scheduleType: ScheduleType;
  parentSessionId?: string | null;
  visibility: SessionVisibility;
  approvalRequired: boolean;
  requireWaiver?: boolean;
  isPublicExplore?: boolean;
  paymentLink?: string;
  isSponsored: boolean;
  recurrenceLabel: string;
  nextOccurrenceAt?: string | null;
  hasInviteCode?: boolean;
  memberInviteCode?: string;
  cancelDeadlineHours?: number;
  pricingType: PricingType;
  feePayer?: FeePayer;
  priceKrw: number;
  bankAccountNotice: string;
  refundPolicy: string;
  region: string;
  locationName: string;
  lat?: number | null;
  lng?: number | null;
  startsAt: string; // ISO string
  durationMin: number;
  capacity: number;
  allowWaitlist: boolean;
  waiverText: string;
  sportMeta: SportMeta;
  ticketTiers?: TicketTier[];
  classDetails?: ClassDetails;
  customQuestionLabel?: string;
  preQuestionOptions?: string[];
  autoAlimtalkSettings?: AutoAlimtalkSettings;
  openchatUrl: string;
  exactMeetingNote: string;
  hostAnnouncement: string;
  status: "open" | "closed" | "completed" | "cancelled";
  createdAt: string;
}

export interface SessionPhotoItem {
  id: string;
  sessionId: string;
  uploaderUserId: string;
  uploaderName: string;
  storagePath: string;
  publicUrl: string;
  caption: string;
  createdAt: string;
}

export interface PublicAttendee {
  displayName: string;
  avatarInitials: string;
  avatarBg: string;
  totalAttended: number;
  status: string;
}

export interface SessionOccurrenceItem {
  id: string;
  sessionId: string;
  weekNumber: number;
  title: string;
  startsAt: string;
  locationNote: string;
  status: OccurrenceStatus;
}

export interface OccurrenceCheckinItem {
  id: string;
  occurrenceId: string;
  sessionId: string;
  registrationId: string;
  userId: string;
  status: OccurrenceCheckinStatus;
}

export interface SessionCohostItem {
  id: string;
  sessionId: string;
  userId?: string | null;
  displayName: string;
  invitedLabel: string;
  role: CohostRole;
  status: CohostStatus;
  inviteToken: string;
  createdAt: string;
}

export interface RegistrationItem {
  id: string;
  sessionId: string;
  userId: string;
  applicantName: string;
  applicantInitials: string;
  applicantAttendanceRate: number;
  applicantNoshowCount: number;
  status: RegistrationStatus;
  selectedOption: string;
  customAnswer?: string;
  emergencyContact: string;
  depositorName?: string;
  waiverAgreedAt: string;
  refType: AttributionRef;
  checkinCode: string;
  feeRatePct?: number;
  platformFeeKrw?: number;
  paymentMethod?: PaymentMethod;
  paymentOrderId?: string;
  paymentKey?: string;
  receiptUrl?: string;
  refundStatus?: "none" | "refunded" | "failed";
  coachNote?: string;
  coachVideoUrl?: string;
  coachNoteUpdatedAt?: string | null;
  waitlistPosition?: number;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  sessionId: string;
  hostId: string;
  userId: string;
  authorName: string;
  rating: number;
  content: string;
  isVerifiedAttendance?: boolean;
  createdAt: string;
}

export interface WellnessPillarConfig {
  id: WellnessPillarId;
  number: string;
  en: string;
  ko: string;
  categories: SportCategory[];
}

export const WELLNESS_PILLARS: WellnessPillarConfig[] = [
  {
    id: "move",
    number: "01",
    en: "MOVE",
    ko: "움직이고 활동하기",
    categories: [
      "running",
      "trail",
      "hiking",
      "fitness",
      "hyrox",
      "yoga",
      "pilates",
      "cycling",
      "climbing",
      "water",
    ],
  },
  {
    id: "recover",
    number: "02",
    en: "RECOVER",
    ko: "쉬고 회복하기",
    categories: ["recovery", "mobility", "sauna", "therapy", "wellness"],
  },
  {
    id: "mind",
    number: "03",
    en: "MIND",
    ko: "마음 돌보기",
    categories: ["mindfulness", "breathwork", "soundbath", "journaling", "tea"],
  },
  {
    id: "grow",
    number: "04",
    en: "GROW",
    ko: "배우고 성장하기",
    categories: ["workshop", "coaching", "reading", "nutrition", "routine"],
  },
  {
    id: "explore",
    number: "05",
    en: "EXPLORE",
    ko: "새로운 경험하기",
    categories: ["earthing", "retreat", "social", "outdoor", "ritual"],
  },
];

export const WELLNESS_SPECTRUMS = WELLNESS_PILLARS.map((p) => ({
  id: p.id,
  label: `${p.en} · ${p.ko}`,
  enLabel: p.en,
  description: p.ko,
  categories: p.categories,
}));

export const SPORT_META_CONFIG: Record<
  SportCategory,
  {
    label: string;
    shortLabel: string;
    tag: string;
    emoji: string;
    pillar: WellnessPillarId;
    spectrum: WellnessPillarId;
    defaultPoster: string;
  }
> = {
  // 01 MOVE
  running: {
    label: "러닝",
    shortLabel: "러닝",
    tag: "RUN",
    emoji: "",
    pillar: "move",
    spectrum: "move",
    defaultPoster: "/posters/print-move-01.jpg",
  },
  trail: {
    label: "트레일 러닝",
    shortLabel: "트레일",
    tag: "TRAIL",
    emoji: "",
    pillar: "move",
    spectrum: "move",
    defaultPoster: "/posters/print-move-01.jpg",
  },
  hiking: {
    label: "하이킹 · 등산",
    shortLabel: "하이킹",
    tag: "HIKE",
    emoji: "",
    pillar: "move",
    spectrum: "move",
    defaultPoster: "/posters/print-move-01.jpg",
  },
  fitness: {
    label: "피트니스",
    shortLabel: "피트니스",
    tag: "FIT",
    emoji: "",
    pillar: "move",
    spectrum: "move",
    defaultPoster: "/posters/print-move-02.jpg",
  },
  hyrox: {
    label: "HYROX · 기능성 트레이닝",
    shortLabel: "HYROX",
    tag: "HYROX",
    emoji: "",
    pillar: "move",
    spectrum: "move",
    defaultPoster: "/posters/print-move-02.jpg",
  },
  yoga: {
    label: "요가",
    shortLabel: "요가",
    tag: "YOGA",
    emoji: "",
    pillar: "move",
    spectrum: "move",
    defaultPoster: "/posters/print-move-02.jpg",
  },
  pilates: {
    label: "필라테스 · 발레핏",
    shortLabel: "필라테스",
    tag: "PILATES",
    emoji: "",
    pillar: "move",
    spectrum: "move",
    defaultPoster: "/posters/print-move-02.jpg",
  },
  cycling: {
    label: "사이클",
    shortLabel: "사이클",
    tag: "RIDE",
    emoji: "",
    pillar: "move",
    spectrum: "move",
    defaultPoster: "/posters/print-move-01.jpg",
  },
  climbing: {
    label: "클라이밍",
    shortLabel: "클라이밍",
    tag: "CLIMB",
    emoji: "",
    pillar: "move",
    spectrum: "move",
    defaultPoster: "/posters/print-move-01.jpg",
  },
  water: {
    label: "수영 · 서핑",
    shortLabel: "수영·서핑",
    tag: "WATER",
    emoji: "",
    pillar: "move",
    spectrum: "move",
    defaultPoster: "/posters/print-move-02.jpg",
  },
  // 02 RECOVER
  recovery: {
    label: "리커버리",
    shortLabel: "리커버리",
    tag: "RECOVER",
    emoji: "",
    pillar: "recover",
    spectrum: "recover",
    defaultPoster: "/posters/print-recover-01.jpg",
  },
  mobility: {
    label: "모빌리티 · 스트레칭",
    shortLabel: "모빌리티",
    tag: "MOBILITY",
    emoji: "",
    pillar: "recover",
    spectrum: "recover",
    defaultPoster: "/posters/print-recover-01.jpg",
  },
  sauna: {
    label: "사우나 · 콜드플런지",
    shortLabel: "사우나·콜드",
    tag: "SAUNA",
    emoji: "",
    pillar: "recover",
    spectrum: "recover",
    defaultPoster: "/posters/print-recover-02.jpg",
  },
  therapy: {
    label: "아로마 · 테라피",
    shortLabel: "테라피",
    tag: "THERAPY",
    emoji: "",
    pillar: "recover",
    spectrum: "recover",
    defaultPoster: "/posters/print-recover-02.jpg",
  },
  wellness: {
    label: "휴식 · 수면 웰니스",
    shortLabel: "휴식·웰니스",
    tag: "WELLNESS",
    emoji: "",
    pillar: "recover",
    spectrum: "recover",
    defaultPoster: "/posters/print-recover-01.jpg",
  },
  // 03 MIND
  mindfulness: {
    label: "명상 · 마음챙김",
    shortLabel: "명상",
    tag: "MIND",
    emoji: "",
    pillar: "mind",
    spectrum: "mind",
    defaultPoster: "/posters/print-mind-01.jpg",
  },
  breathwork: {
    label: "호흡법 (Breathwork)",
    shortLabel: "호흡법",
    tag: "BREATH",
    emoji: "",
    pillar: "mind",
    spectrum: "mind",
    defaultPoster: "/posters/print-mind-01.jpg",
  },
  soundbath: {
    label: "사운드배스 · 싱잉볼",
    shortLabel: "사운드배스",
    tag: "SOUND",
    emoji: "",
    pillar: "mind",
    spectrum: "mind",
    defaultPoster: "/posters/print-mind-02.jpg",
  },
  journaling: {
    label: "저널링 · 글쓰기",
    shortLabel: "저널링",
    tag: "JOURNAL",
    emoji: "",
    pillar: "mind",
    spectrum: "mind",
    defaultPoster: "/posters/print-mind-01.jpg",
  },
  tea: {
    label: "티 세레모니 · 차 명상",
    shortLabel: "티 세레모니",
    tag: "TEA",
    emoji: "",
    pillar: "mind",
    spectrum: "mind",
    defaultPoster: "/posters/print-mind-02.jpg",
  },
  // 04 GROW
  workshop: {
    label: "웰니스 워크숍",
    shortLabel: "워크숍",
    tag: "WORKSHOP",
    emoji: "",
    pillar: "grow",
    spectrum: "grow",
    defaultPoster: "/posters/print-grow-02.jpg",
  },
  coaching: {
    label: "코칭 · 클리닉",
    shortLabel: "코칭·클리닉",
    tag: "COACHING",
    emoji: "",
    pillar: "grow",
    spectrum: "grow",
    defaultPoster: "/posters/print-grow-01.jpg",
  },
  reading: {
    label: "독서 · 인사이트 살롱",
    shortLabel: "독서·살롱",
    tag: "READING",
    emoji: "",
    pillar: "grow",
    spectrum: "grow",
    defaultPoster: "/posters/print-grow-02.jpg",
  },
  nutrition: {
    label: "영양 · 건강식 클래스",
    shortLabel: "영양·건강식",
    tag: "NUTRITION",
    emoji: "",
    pillar: "grow",
    spectrum: "grow",
    defaultPoster: "/posters/print-grow-01.jpg",
  },
  routine: {
    label: "모닝 루틴 · 자기계발",
    shortLabel: "루틴",
    tag: "ROUTINE",
    emoji: "",
    pillar: "grow",
    spectrum: "grow",
    defaultPoster: "/posters/print-grow-01.jpg",
  },
  // 05 EXPLORE
  earthing: {
    label: "숲치유 · 어싱",
    shortLabel: "숲치유·어싱",
    tag: "EARTHING",
    emoji: "",
    pillar: "explore",
    spectrum: "explore",
    defaultPoster: "/posters/print-explore-02.jpg",
  },
  retreat: {
    label: "웰니스 리트릿",
    shortLabel: "리트릿",
    tag: "RETREAT",
    emoji: "",
    pillar: "explore",
    spectrum: "explore",
    defaultPoster: "/posters/print-explore-02.jpg",
  },
  social: {
    label: "논알코올 소셜 · 런앤커피",
    shortLabel: "소셜·커피",
    tag: "SOCIAL",
    emoji: "",
    pillar: "explore",
    spectrum: "explore",
    defaultPoster: "/posters/print-explore-01.jpg",
  },
  outdoor: {
    label: "아웃도어 탐험",
    shortLabel: "아웃도어",
    tag: "OUTDOOR",
    emoji: "",
    pillar: "explore",
    spectrum: "explore",
    defaultPoster: "/posters/print-explore-02.jpg",
  },
  ritual: {
    label: "로컬 리추얼 · 팝업",
    shortLabel: "리추얼·팝업",
    tag: "RITUAL",
    emoji: "",
    pillar: "explore",
    spectrum: "explore",
    defaultPoster: "/posters/print-explore-01.jpg",
  },
};

export function getPillarForCategory(cat: SportCategory): WellnessPillarId {
  return SPORT_META_CONFIG[cat]?.pillar ?? "move";
}

export function getPillarConfig(pillarId: WellnessPillarId): WellnessPillarConfig {
  return WELLNESS_PILLARS.find((p) => p.id === pillarId) ?? WELLNESS_PILLARS[0];
}

export function getSpectrumForCategory(cat: SportCategory): WellnessPillarId {
  return getPillarForCategory(cat);
}

export const COVER_GALLERY_PRESETS: Array<{
  url: string;
  label: string;
  pillar: WellnessPillarId;
}> = [
  // Row 1: Ivory Cotton (01 MOVE — 05 EXPLORE)
  { url: "/posters/print-move-01.jpg", label: "MOVE · 아이보리 코튼", pillar: "move" },
  { url: "/posters/print-recover-01.jpg", label: "RECOVER · 아이보리 코튼", pillar: "recover" },
  { url: "/posters/print-mind-01.jpg", label: "MIND · 아이보리 코튼", pillar: "mind" },
  { url: "/posters/print-grow-01.jpg", label: "GROW · 아이보리 코튼", pillar: "grow" },
  { url: "/posters/print-explore-01.jpg", label: "EXPLORE · 아이보리 코튼", pillar: "explore" },
  // Row 2: Deep Pine Night (01 MOVE — 05 EXPLORE)
  { url: "/posters/print-move-02.jpg", label: "MOVE · 딥파인 나이트", pillar: "move" },
  { url: "/posters/print-recover-02.jpg", label: "RECOVER · 딥파인 나이트", pillar: "recover" },
  { url: "/posters/print-mind-02.jpg", label: "MIND · 딥파인 나이트", pillar: "mind" },
  { url: "/posters/print-grow-02.jpg", label: "GROW · 딥파인 나이트", pillar: "grow" },
  { url: "/posters/print-explore-02.jpg", label: "EXPLORE · 딥파인 나이트", pillar: "explore" },
];

export const PILLAR_CONFIG: Record<
  SessionPillar,
  {
    label: string;
    verb: string;
    fullLabel: string;
    description: string;
    pillClass: string;
  }
> = {
  event: {
    label: "세션",
    verb: "함께하기",
    fullLabel: "웰니스 세션",
    description: "원데이 세션 · 팝업 · 소셜 리추얼",
    pillClass: "bg-[#F5F4F0] text-[#0E0F10] border border-[#DCDAD3]",
  },
  class: {
    label: "클래스",
    verb: "배우기",
    fullLabel: "웰니스 클래스",
    description: "원데이 클리닉 · 요가 · 명상 · 트레이닝",
    pillClass: "bg-[#F5F4F0] text-[#0E0F10] border border-[#DCDAD3]",
  },
  crew: {
    label: "커뮤니티",
    verb: "하나되기",
    fullLabel: "정기 커뮤니티",
    description: "정기 러닝 · 산행 · 웰니스 클럽",
    pillClass: "bg-[#F5F4F0] text-[#0E0F10] border border-[#DCDAD3]",
  },
};

export const SCHEDULE_TYPE_CONFIG: Record<
  ScheduleType,
  { label: string; badge: string; badgeClass: string }
> = {
  short: {
    label: "원데이",
    badge: "원데이",
    badgeClass: "bg-[#F5F4F0] text-[#5A5D62]",
  },
  regular: {
    label: "정기",
    badge: "정기 세션",
    badgeClass: "bg-[#0E0F10] text-white",
  },
};

export const SESSION_TYPE_CONFIG: Record<
  SessionType,
  { label: string; badge: string }
> = {
  influencer: { label: "오픈 세션", badge: "SESSION" },
  crew_regular: { label: "커뮤니티 정기", badge: "COMMUNITY" },
  paid_class: { label: "클래스", badge: "CLASS" },
  brand_trial: { label: "브랜드 세션", badge: "BRAND" },
};

export const HOST_TYPE_LABELS: Record<HostType, string> = {
  influencer: "호스트 · 크리에이터",
  coach: "강사 · 코치",
  crew: "커뮤니티 · 크루",
  brand: "웰니스 스튜디오 · 브랜드",
};

export interface ProvinceFilter {
  id: string;
  label: string;
  keywords: string[];
}

export const NATIONWIDE_PROVINCES: ProvinceFilter[] = [
  { id: "all", label: "전국", keywords: [] },
  { id: "seoul", label: "서울", keywords: ["서울"] },
  { id: "gyeonggi", label: "경기·인천", keywords: ["경기", "인천", "수원", "성남", "분당", "판교", "과천", "용인", "고양", "일산"] },
  { id: "busan", label: "부산", keywords: ["부산", "해운대", "광안리", "수영", "서면"] },
  { id: "jeju", label: "제주", keywords: ["제주", "서귀포", "애월", "함덕", "성산"] },
  { id: "gangwon", label: "강원", keywords: ["강원", "강릉", "속초", "양양", "춘천", "원주", "평창"] },
  { id: "daegu_gb", label: "대구·경북", keywords: ["대구", "경북", "경주", "포항", "구미", "안동"] },
  { id: "daejeon_cc", label: "대전·세종·충청", keywords: ["대전", "세종", "충북", "충남", "청주", "천안", "아산"] },
  { id: "gwangju_jl", label: "광주·전라", keywords: ["광주", "전북", "전남", "전주", "여수", "순천", "목포"] },
  { id: "ulsan_gn", label: "울산·경남", keywords: ["울산", "경남", "창원", "김해", "진주", "통영", "거제"] },
];

export function matchesProvince(
  region: string,
  locationName: string,
  provinceId: string
): boolean {
  if (provinceId === "all") return true;
  const prov = NATIONWIDE_PROVINCES.find((p) => p.id === provinceId);
  if (!prov) return true;
  const hay = `${region} ${locationName}`.toLowerCase();
  return prov.keywords.some((kw) => hay.includes(kw.toLowerCase()));
}

// Legacy alias kept only for backward imports during transition
export const CORE_SPORT_CATEGORIES: SportCategory[] = [
  "running",
  "trail",
  "hiking",
  "yoga",
  "mindfulness",
  "recovery",
  "ritual",
];

export const DEFAULT_WAIVER_TEXT = `[Back to Raw 웰니스 세션 안전 면책 및 참여 동의서]

1. 자발적 참여 및 건강 확인: 본인은 본 세션(러닝·트레일·하이킹·피트니스·요가·리커버리 등)에 자발적으로 참여하며, 현재 참여에 무리가 없는 건강 상태임을 확인합니다.
2. 안전 수칙 준수: 호스트 및 운영진의 안전 안내와 코스 지침을 준수하며, 기상 악화·몸 이상 징후 발생 시 즉시 중단하고 알립니다.
3. 책임 범위: 호스트의 고의 또는 중대한 과실이 없는 한, 개인 부주의로 발생한 부상 및 소지품 분실에 대한 책임은 본인에게 있습니다.
4. 노쇼·취소 정책: 무단 불참(노쇼) 시 출석 기록에 반영되며, 취소 및 환불은 호스트가 명시한 기준을 따릅니다.
5. 현장 기록 동의: 세션 공유 포토 앨범 및 커뮤니티 아카이빙을 위한 단체 사진 촬영이 진행될 수 있습니다(미희망 시 현장 사전 요청).`;
