export type SportCategory =
  | "running"
  | "trail"
  | "hiking"
  | "hyrox"
  | "wellness"
  | "cycling"
  | "climbing";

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
  leader: "크루장",
  staff: "운영진",
  pacer: "페이서",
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

export interface SportMeta {
  // Running & Trail
  distanceKm?: number;
  paceGroups?: string[];
  bagDrop?: boolean;
  showerAvailable?: boolean;
  routeNote?: string;
  // Hiking & Outdoor
  mountainName?: string;
  elevationGainM?: number;
  difficulty?: "입문" | "초중급" | "중급" | "상급";
  gearChecklist?: string[];
  // HYROX / Fitness / Wellness
  environment?: "실외" | "실내" | "실내·외 복합";
  intensity?: 1 | 2 | 3 | 4 | 5;
  equipmentNote?: string;
  // Brand Trial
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

export interface HostProfile {
  id: string;
  ownerId: string;
  handle: string;
  name: string;
  hostType: HostType;
  tagline: string;
  bio: string;
  avatarInitials: string;
  accentColor: string;
  coverUrl: string;
  instagramHandle: string;
  primarySports: SportCategory[];
  isVerified: boolean;
  isFoundingHost: boolean;
  bankInfo: string;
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
  isSponsored: boolean;
  recurrenceLabel: string;
  nextOccurrenceAt?: string | null;
  hasInviteCode?: boolean;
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
  openchatUrl: string;
  exactMeetingNote: string;
  hostAnnouncement: string;
  status: "open" | "closed" | "completed" | "cancelled";
  createdAt: string;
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

export const SPORT_META_CONFIG: Record<
  SportCategory,
  { label: string; shortLabel: string; tag: string; emoji: string }
> = {
  running: { label: "러닝", shortLabel: "러닝", tag: "RUN", emoji: "⚡" },
  trail: { label: "트레일 러닝", shortLabel: "트레일", tag: "TRAIL", emoji: "⛰️" },
  hiking: { label: "하이킹·아웃도어", shortLabel: "하이킹", tag: "HIKE", emoji: "🌲" },
  hyrox: { label: "HYROX·피트니스", shortLabel: "HYROX", tag: "HYROX", emoji: "🔥" },
  wellness: { label: "요가·리커버리", shortLabel: "웰니스", tag: "FLOW", emoji: "🌊" },
  cycling: { label: "사이클", shortLabel: "사이클", tag: "RIDE", emoji: "🚴" },
  climbing: { label: "클라이밍", shortLabel: "클라이밍", tag: "CLIMB", emoji: "🧗" },
};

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
    label: "이벤트",
    verb: "함께하기",
    fullLabel: "이벤트 · 함께하기",
    description: "팝업런 · 주말 산행 · 브랜드 시착회 · 번개 모임",
    pillClass: "bg-orange-50 text-orange-700 border border-orange-200/70",
  },
  class: {
    label: "클래스",
    verb: "배우기",
    fullLabel: "클래스 · 배우기",
    description: "원데이 클리닉 · 4~8주 정규반 · HYROX · 모빌리티",
    pillClass: "bg-violet-50 text-violet-700 border border-violet-200/70",
  },
  crew: {
    label: "크루",
    verb: "하나되기",
    fullLabel: "크루 · 하나되기",
    description: "매주 정기런 · 정기 산행 · 신규 크루원 상시 모집",
    pillClass: "bg-emerald-50 text-emerald-700 border border-emerald-200/70",
  },
};

export const SCHEDULE_TYPE_CONFIG: Record<
  ScheduleType,
  { label: string; badge: string; badgeClass: string }
> = {
  short: {
    label: "단기",
    badge: "단기",
    badgeClass: "bg-black/[0.06] text-[#474B52]",
  },
  regular: {
    label: "정기",
    badge: "정기 코스",
    badgeClass: "bg-[#131517] text-white",
  },
};

export const SESSION_TYPE_CONFIG: Record<
  SessionType,
  { label: string; badge: string }
> = {
  influencer: { label: "인플루언서", badge: "INFLUENCER" },
  crew_regular: { label: "크루 정기", badge: "CREW" },
  paid_class: { label: "유료 클래스", badge: "CLASS" },
  brand_trial: { label: "브랜드 시착", badge: "BRAND TRIAL" },
};

export const HOST_TYPE_LABELS: Record<HostType, string> = {
  influencer: "개인 · 크리에이터",
  coach: "전문 코치",
  crew: "커뮤니티 크루",
  brand: "스포츠 브랜드",
};

export interface RegionGroup {
  id: string;
  label: string;
  sublabel: string;
  keywords: string[];
  badgeBg: string;
  badgeColor: string;
}

export const CORE_SPORT_CATEGORIES: SportCategory[] = [
  "running",
  "trail",
  "hiking",
  "hyrox",
  "wellness",
];

export const REGION_GROUPS: RegionGroup[] = [
  {
    id: "all",
    label: "전체 (서울·수도권)",
    sublabel: "서울 핵심 거점 전체",
    keywords: [],
    badgeBg: "bg-black/[0.06]",
    badgeColor: "text-[#111315]",
  },
  {
    id: "hangang",
    label: "한강·여의도·잠실",
    sublabel: "반포 · 여의도 · 잠실 · 송파 · 영등포 · 강남",
    keywords: ["반포", "서초", "여의도", "여의나루", "영등포", "잠실", "송파", "강남", "한강"],
    badgeBg: "bg-blue-50",
    badgeColor: "text-blue-600",
  },
  {
    id: "seongsu",
    label: "성수·한남·남산",
    sublabel: "성수 · 서울숲 · 한남 · 용산 · 남산",
    keywords: ["성수", "서울숲", "뚝섬", "한남", "용산", "한강진", "남산"],
    badgeBg: "bg-amber-50",
    badgeColor: "text-amber-600",
  },
  {
    id: "mountain",
    label: "북한산·인왕산·청계산",
    sublabel: "강북 · 종로 · 인왕산 · 북한산 · 과천 · 청계산",
    keywords: ["강북", "북한산", "우이", "종로", "인왕산", "과천", "청계산", "경기"],
    badgeBg: "bg-emerald-50",
    badgeColor: "text-emerald-600",
  },
];

export function matchesRegionGroup(
  region: string,
  locationName: string,
  groupId: string
): boolean {
  if (groupId === "all") return true;
  const group = REGION_GROUPS.find((g) => g.id === groupId);
  if (!group) return true;
  const target = `${region} ${locationName}`.toLowerCase();
  return group.keywords.some((kw) => target.includes(kw.toLowerCase()));
}

export const DEFAULT_WAIVER_TEXT = `[Back to Raw 스포츠 세션 안전 면책 및 참여 동의서]

1. 자발적 참여 및 건강 확인: 본인은 본 세션(러닝·트레일·하이킹·피트니스·웰니스 등)이 신체적 부담을 동반함을 인지하며, 현재 참여에 무리가 없는 건강 상태임을 확인합니다.
2. 안전 수칙 준수: 호스트 및 운영진의 안전 안내와 코스 지침을 준수하며, 기상 악화·부상 징후 발생 시 즉시 중단하고 알립니다.
3. 책임 범위: 호스트의 고의 또는 중대한 과실이 없는 한, 개인 부주의로 발생한 부상 및 소지품 분실에 대한 책임은 본인에게 있습니다.
4. 노쇼·취소 정책: 무단 불참(노쇼) 시 Back to Raw 출석 신뢰도에 기록되며, 향후 인기 세션 참여가 제한될 수 있습니다.
5. 촬영 동의: 세션 현장 기록 및 커뮤니티 아카이빙을 위한 단체 사진/영상 촬영이 진행될 수 있습니다(미희망 시 현장 사전 요청).`;
