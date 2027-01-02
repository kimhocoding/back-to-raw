"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import {
  AttributionRef,
  AutoAlimtalkSettings,
  ClassDetails,
  CohostRole,
  CrewMember,
  CrewMemberRole,
  CrewMemberStatus,
  DEFAULT_AUTO_ALIMTALK_SETTINGS,
  DefaultCohostPreset,
  FeePayer,
  HostPayoutAccount,
  HostPayoutTaxType,
  HostProfile,
  HostType,
  OccurrenceCheckinItem,
  OccurrenceCheckinStatus,
  PaymentMethod,
  PublicAttendee,
  RegistrationItem,
  RegistrationStatus,
  ReviewItem,
  ScheduleType,
  SessionCohostItem,
  SessionItem,
  SessionOccurrenceItem,
  SessionPhotoItem,
  SessionPillar,
  SessionVisibility,
  SportCategory,
  SportMeta,
  TicketTier,
  UserProfile,
} from "./types";
import {
  SEED_FOLLOWS,
  SEED_HOSTS,
  SEED_REGISTRATIONS,
  SEED_REVIEWS,
  SEED_SESSIONS,
  SEED_USERS,
} from "./seed";
import {
  generateCheckinCode,
  generateShortCode,
  normalizeKrPhone,
  safeDecodeSlug,
  slugifyTitle,
} from "./format";
import { createClient, isSupabaseConfigured } from "./supabase/client";

const STORAGE_KEY = "back_to_raw_os_state_v21";

const GUEST_USER: UserProfile = {
  id: "guest",
  displayName: "게스트",
  email: "",
  avatarInitials: "BR",
  avatarBg: "#131517",
  emergencyContact: "",
  bio: "Back to Raw 액티브 멤버",
  favoriteSports: ["running", "hiking"],
  totalAttended: 0,
  totalNoshow: 0,
  attendanceRate: 100,
};

interface PublicSessionStat {
  confirmed: number;
  pending: number;
  waitlisted: number;
  attended: number;
  noshow: number;
}

interface PersistedState {
  currentUserId: string;
  users: UserProfile[];
  hosts: HostProfile[];
  sessions: SessionItem[];
  occurrences: SessionOccurrenceItem[];
  occurrenceCheckins: OccurrenceCheckinItem[];
  cohosts: SessionCohostItem[];
  registrations: RegistrationItem[];
  reviews: ReviewItem[];
  follows: Record<string, string[]>;
  crewMembers: CrewMember[];
  crewChatUrls: Record<string, string>;
  hostPayoutAccount: HostPayoutAccount | null;
  sessionPhotos: SessionPhotoItem[];
}

export interface CreateOccurrenceInput {
  title: string;
  startsAt: string;
  locationNote?: string;
}

export const RESERVED_HOST_HANDLES = new Set([
  "studio",
  "sessions",
  "hosts",
  "explore",
  "new",
  "manage",
  "my",
  "admin",
  "auth",
  "api",
  "login",
  "signup",
]);

export function normalizeHostHandle(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 28);
}

export function extractHostInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "BR";
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (/^[a-zA-Z0-9]/.test(cleaned)) {
    if (words.length >= 2) {
      return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase().slice(0, 2);
    }
    return cleaned.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "BR";
  }
  return cleaned.replace(/\s+/g, "").slice(0, 2);
}

export interface CreateHostProfileInput {
  name: string;
  handle: string;
  hostType: HostType;
  tagline: string;
  bio: string;
  instagramHandle: string;
  primarySports: SportCategory[];
  coverUrl: string;
  bankInfo: string;
  defaultPaymentLink?: string;
  homeRegion?: string;
  regularSchedule?: string;
  paceRange?: string;
  isRecruitingMembers?: boolean;
  memberJoinQuestion?: string;
  crewChatUrl?: string;
  coachCredentials?: string[];
}

export interface ReviewCrewMemberPatch {
  status: CrewMemberStatus;
  role?: CrewMemberRole;
  cohortLabel?: string;
  adminMemo?: string;
  sessionId?: string;
}

export interface CrewMemberAttendanceStats {
  thisMonthAttended: number;
  totalAttended: number;
  totalNoshow: number;
  lastAttendedAt: string | null;
}

export interface CreateSessionInput {
  title: string;
  subtitle: string;
  description: string;
  posterUrl: string;
  sportCategory: SessionItem["sportCategory"];
  sessionType: SessionItem["sessionType"];
  pillar: SessionPillar;
  scheduleType: ScheduleType;
  visibility?: SessionVisibility;
  approvalRequired?: boolean;
  requireWaiver?: boolean;
  isPublicExplore?: boolean;
  paymentLink?: string;
  isSponsored?: boolean;
  recurrenceLabel?: string;
  inviteCode?: string;
  cancelDeadlineHours?: number;
  occurrences?: CreateOccurrenceInput[];
  pricingType: SessionItem["pricingType"];
  feePayer?: FeePayer;
  priceKrw: number;
  bankAccountNotice: string;
  refundPolicy: string;
  region: string;
  locationName: string;
  lat?: number | null;
  lng?: number | null;
  startsAt: string;
  durationMin: number;
  capacity: number;
  allowWaitlist: boolean;
  waiverText: string;
  sportMeta: SessionItem["sportMeta"];
  ticketTiers?: TicketTier[];
  classDetails?: ClassDetails;
  customQuestionLabel?: string;
  preQuestionOptions?: string[];
  autoAlimtalkSettings?: AutoAlimtalkSettings;
  hostOverride?: {
    name: string;
    handle: string;
  };
  openchatUrl: string;
  exactMeetingNote: string;
}

export interface CreateFlashEventInput {
  parentSessionId: string;
  title: string;
  subtitle?: string;
  description?: string;
  locationName: string;
  startsAt: string;
  durationMin: number;
  capacity: number;
  visibility: SessionVisibility;
  openchatUrl?: string;
}

interface ApplySessionInput {
  sessionId: string;
  selectedOption: string;
  customAnswer?: string;
  emergencyContact: string;
  depositorName?: string;
  refType: AttributionRef;
  paymentMethod?: PaymentMethod;
  inviteCode?: string;
}

interface ToastMessage {
  id: string;
  text: string;
  tone?: "volt" | "dark" | "error";
}

interface AuthResult {
  ok: boolean;
  message: string;
  needsEmailConfirm?: boolean;
  needsEmailVerify?: boolean;
}

interface AppContextValue {
  hydrated: boolean;
  loadingLive: boolean;
  isLiveMode: boolean;
  isAuthenticated: boolean;
  authModalOpen: boolean;
  authModalReason: string;
  authModalNextPath: string;
  openAuthModal: (reason?: string, nextPath?: string) => void;
  closeAuthModal: () => void;
  currentUser: UserProfile;
  users: UserProfile[];
  hosts: HostProfile[];
  sessions: SessionItem[];
  occurrences: SessionOccurrenceItem[];
  occurrenceCheckins: OccurrenceCheckinItem[];
  cohosts: SessionCohostItem[];
  registrations: RegistrationItem[];
  reviews: ReviewItem[];
  followedHostIds: string[];
  crewMembers: CrewMember[];
  crewChatUrls: Record<string, string>;
  hostPayoutAccount: HostPayoutAccount | null;
  sessionPhotos: SessionPhotoItem[];
  myHostProfile: HostProfile | undefined;
  coHostedSessions: SessionItem[];
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage["tone"]) => void;
  switchUser: (userId: string) => void;
  quickSignIn: (name: string, email: string, emergencyContact: string) => void;
  signInWithPassword: (email: string, password: string) => Promise<AuthResult>;
  signUpWithPassword: (
    name: string,
    email: string,
    password: string,
    emergencyContact: string,
    nextPath?: string
  ) => Promise<AuthResult>;
  signInWithMagicLink: (email: string, nextPath?: string) => Promise<AuthResult>;
  resendSignupEmail: (email: string, nextPath?: string) => Promise<AuthResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  updatePassword: (newPassword: string) => Promise<AuthResult>;
  signInWithOAuth: (
    provider: "google" | "kakao",
    nextPath?: string
  ) => Promise<AuthResult>;
  updateMyProfile: (patch: {
    displayName?: string;
    emergencyContact?: string;
    bio?: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  uploadPoster: (file: File) => Promise<string | null>;
  uploadHostAvatar: (file: File) => Promise<string | null>;
  uploadSessionPhoto: (
    sessionId: string,
    file: File,
    caption?: string
  ) => Promise<{ ok: boolean; photo?: SessionPhotoItem; message: string }>;
  deleteSessionPhoto: (photoId: string) => Promise<{ ok: boolean; message: string }>;
  getPhotosBySessionId: (sessionId: string) => SessionPhotoItem[];
  fetchSessionAttendees: (sessionId: string) => Promise<PublicAttendee[]>;
  refreshData: () => Promise<void>;
  toggleFollowHost: (hostId: string) => Promise<void>;
  getHostById: (hostId: string) => HostProfile | undefined;
  getHostByHandle: (handle: string) => HostProfile | undefined;
  getSessionBySlug: (slug: string) => SessionItem | undefined;
  getSessionById: (id: string) => SessionItem | undefined;
  getOccurrencesBySessionId: (sessionId: string) => SessionOccurrenceItem[];
  getCheckinsBySessionId: (sessionId: string) => OccurrenceCheckinItem[];
  getCohostsBySessionId: (sessionId: string) => SessionCohostItem[];
  getFlashEventsByParentId: (parentSessionId: string) => SessionItem[];
  isSessionOwner: (sessionId: string) => boolean;
  canManageSession: (sessionId: string) => boolean;
  canStaffSession: (sessionId: string) => boolean;
  getWaitlistPosition: (registrationId: string) => number | undefined;
  getSessionCounts: (sessionId: string) => {
    confirmed: number;
    pending: number;
    waitlisted: number;
    attended: number;
    noshow: number;
    spotsLeft: number;
  };
  applyToSession: (input: ApplySessionInput) => Promise<{
    ok: boolean;
    registration?: RegistrationItem;
    message: string;
  }>;
  cancelMyRegistration: (registrationId: string) => Promise<void>;
  updateRegistrationStatus: (
    registrationId: string,
    nextStatus: RegistrationStatus
  ) => Promise<void>;
  createHostProfile: (input: CreateHostProfileInput) => Promise<{
    ok: boolean;
    host?: HostProfile;
    message: string;
  }>;
  createSession: (input: CreateSessionInput) => Promise<SessionItem | null>;
  updateSession: (
    sessionId: string,
    input: CreateSessionInput
  ) => Promise<{ ok: boolean; session?: SessionItem; message: string }>;
  cloneSession: (sessionId: string) => Promise<SessionItem | null>;
  deleteSession: (sessionId: string) => Promise<{ ok: boolean; message: string }>;
  updateSessionAnnouncement: (sessionId: string, announcement: string) => Promise<void>;
  updateSessionAutoAlimtalkSettings: (
    sessionId: string,
    settings: AutoAlimtalkSettings
  ) => Promise<boolean>;
  updateHostProfile: (patch: Partial<HostProfile> & { crewChatUrl?: string }) => Promise<{
    ok: boolean;
    message: string;
  }>;
  applyToCrew: (
    hostId: string,
    joinAnswer?: string,
    emergencyContact?: string
  ) => Promise<{ ok: boolean; message: string }>;
  reviewCrewMember: (
    memberId: string,
    patch: ReviewCrewMemberPatch
  ) => Promise<{ ok: boolean; message: string }>;
  leaveCrew: (hostId: string) => Promise<{ ok: boolean; message: string }>;
  getCrewMemberStats: (hostId: string, userId: string) => CrewMemberAttendanceStats;
  saveCoachNote: (
    registrationId: string,
    coachNote: string,
    coachVideoUrl?: string
  ) => Promise<{ ok: boolean; message: string }>;
  saveHostPayoutAccount: (input: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
    taxType: HostPayoutTaxType;
    payoutMemo?: string;
  }) => Promise<{ ok: boolean; message: string }>;
  sendSessionReminder: (
    sessionId: string
  ) => Promise<{ ok: boolean; message: string; sentCount?: number; skippedNoKey?: number }>;
  addReview: (
    sessionId: string,
    hostId: string,
    rating: number,
    content: string
  ) => Promise<void>;
  addOccurrence: (
    sessionId: string,
    title: string,
    startsAt: string,
    locationNote?: string
  ) => Promise<boolean>;
  toggleOccurrenceCheckin: (
    occurrenceId: string,
    registrationId: string,
    status: OccurrenceCheckinStatus | "clear"
  ) => Promise<boolean>;
  createCohostInvite: (
    sessionId: string,
    role: CohostRole,
    invitedLabel: string
  ) => Promise<{ ok: boolean; inviteToken?: string; message?: string }>;
  revokeCohost: (cohostId: string) => Promise<boolean>;
  createFlashEvent: (
    input: CreateFlashEventInput
  ) => Promise<{ ok: boolean; slug?: string; sessionId?: string; message?: string }>;
  resetDemoData: () => void;
}

const defaultDemoState: PersistedState = {
  currentUserId: SEED_USERS[0].id,
  users: SEED_USERS,
  hosts: SEED_HOSTS,
  sessions: SEED_SESSIONS,
  occurrences: [],
  occurrenceCheckins: [],
  cohosts: [],
  registrations: SEED_REGISTRATIONS,
  reviews: SEED_REVIEWS,
  follows: SEED_FOLLOWS,
  crewMembers: [],
  crewChatUrls: {},
  hostPayoutAccount: null,
  sessionPhotos: [],
};

const emptyLiveState: PersistedState = {
  currentUserId: GUEST_USER.id,
  users: [],
  hosts: [],
  sessions: [],
  occurrences: [],
  occurrenceCheckins: [],
  cohosts: [],
  registrations: [],
  reviews: [],
  follows: {},
  crewMembers: [],
  crewChatUrls: {},
  hostPayoutAccount: null,
  sessionPhotos: [],
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapHostRow(row: any): HostProfile {
  return {
    id: row.id,
    ownerId: row.owner_id ?? "",
    handle: row.handle,
    name: row.name,
    hostType: row.host_type,
    tagline: row.tagline ?? "",
    bio: row.bio ?? "",
    avatarInitials: row.avatar_initials ?? "BR",
    avatarUrl: row.avatar_url ?? "",
    accentColor: row.accent_color ?? "#131517",
    coverUrl: row.cover_url ?? "/posters/run-club.jpg",
    instagramHandle: row.instagram_handle ?? "",
    primarySports: (row.primary_sports ?? []) as SportCategory[],
    isVerified: Boolean(row.is_verified),
    isFoundingHost: Boolean(row.is_founding_host),
    bankInfo: row.bank_info ?? "",
    defaultPayoutAccount: row.default_payout_account ?? row.bank_info ?? "",
    defaultOpenchatUrl: row.default_openchat_url ?? "",
    defaultCohosts: Array.isArray(row.default_cohosts)
      ? (row.default_cohosts as DefaultCohostPreset[])
      : [],
    defaultPaymentLink: row.default_payment_link ?? "",
    totalSessionsHosted: Number(row.total_sessions_hosted ?? 0),
    avgAttendanceRate: Number(row.avg_attendance_rate ?? 100),
    followerCount: Number(row.follower_count ?? 0),
    homeRegion: row.home_region ?? "",
    regularSchedule: row.regular_schedule ?? "",
    paceRange: row.pace_range ?? "",
    isRecruitingMembers:
      row.is_recruiting_members === undefined
        ? true
        : Boolean(row.is_recruiting_members),
    memberJoinQuestion: row.member_join_question ?? "",
    memberCount: Number(row.member_count ?? 0),
    coachCredentials: Array.isArray(row.coach_credentials)
      ? row.coach_credentials.filter((x: unknown): x is string => typeof x === "string" && x.trim().length > 0)
      : [],
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapCrewMemberRow(row: any): CrewMember {
  return {
    id: row.id,
    hostId: row.host_id,
    userId: row.user_id,
    memberName: row.member_name ?? "러너",
    memberInitials: row.member_initials ?? "RW",
    status: (row.status ?? "pending") as CrewMemberStatus,
    role: (row.role ?? "member") as CrewMemberRole,
    cohortLabel: row.cohort_label ?? "",
    joinAnswer: row.join_answer ?? "",
    emergencyContact: row.emergency_contact ?? "",
    adminMemo: row.admin_memo ?? "",
    joinedAt: row.joined_at ?? null,
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? row.created_at ?? new Date().toISOString(),
  };
}

function getKstYearMonth(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(d);
  const y = parts.find((p) => p.type === "year")?.value ?? "";
  const m = parts.find((p) => p.type === "month")?.value ?? "";
  return y && m ? `${y}-${m}` : "";
}

function mapSessionRow(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  row: any,
  privateMap: Map<
    string,
    { openchat_url: string; exact_meeting_note: string; invite_code?: string }
  >
): SessionItem {
  const priv = privateMap.get(row.id);
  const rawAutoAlimtalk =
    row.auto_alimtalk_settings && typeof row.auto_alimtalk_settings === "object"
      ? row.auto_alimtalk_settings
      : null;
  const autoAlimtalkSettings: AutoAlimtalkSettings = {
    apply:
      rawAutoAlimtalk?.apply === undefined
        ? DEFAULT_AUTO_ALIMTALK_SETTINGS.apply
        : Boolean(rawAutoAlimtalk.apply),
    confirm:
      rawAutoAlimtalk?.confirm === undefined
        ? DEFAULT_AUTO_ALIMTALK_SETTINGS.confirm
        : Boolean(rawAutoAlimtalk.confirm),
    status:
      rawAutoAlimtalk?.status === undefined
        ? DEFAULT_AUTO_ALIMTALK_SETTINGS.status
        : Boolean(rawAutoAlimtalk.status),
    reminder:
      rawAutoAlimtalk?.reminder === undefined
        ? DEFAULT_AUTO_ALIMTALK_SETTINGS.reminder
        : Boolean(rawAutoAlimtalk.reminder),
  };
  return {
    id: row.id,
    hostId: row.host_id,
    slug: row.slug,
    shortCode: row.short_code ?? "",
    title: row.title,
    subtitle: row.subtitle ?? "",
    description: row.description ?? "",
    posterUrl: row.poster_url ?? "/posters/run-club.jpg",
    sportCategory: row.sport_category,
    sessionType: row.session_type,
    pillar: (row.pillar ?? "event") as SessionPillar,
    scheduleType: (row.schedule_type ?? "short") as ScheduleType,
    parentSessionId: row.parent_session_id ?? null,
    visibility: (row.visibility ?? "public") as SessionVisibility,
    approvalRequired: Boolean(row.approval_required),
    requireWaiver: row.require_waiver === undefined ? true : Boolean(row.require_waiver),
    isPublicExplore:
      row.is_public_explore === undefined ? true : Boolean(row.is_public_explore),
    paymentLink: row.payment_link ?? "",
    isSponsored: Boolean(row.is_sponsored),
    recurrenceLabel: row.recurrence_label ?? "",
    nextOccurrenceAt: row.next_occurrence_at ?? row.starts_at,
    hasInviteCode: Boolean(row.has_invite_code),
    memberInviteCode: priv?.invite_code ?? "",
    cancelDeadlineHours: Number(row.cancel_deadline_hours ?? 24),
    pricingType: row.pricing_type,
    feePayer: "guest" as FeePayer,
    priceKrw: Number(row.price_krw ?? 0),
    bankAccountNotice: row.bank_account_notice ?? "",
    refundPolicy: row.refund_policy ?? "",
    region: row.region,
    locationName: row.location_name,
    lat: row.lat !== null && row.lat !== undefined ? Number(row.lat) : null,
    lng: row.lng !== null && row.lng !== undefined ? Number(row.lng) : null,
    startsAt: row.starts_at,
    durationMin: Number(row.duration_min ?? 90),
    capacity: Number(row.capacity ?? 20),
    allowWaitlist: Boolean(row.allow_waitlist),
    waiverText: row.waiver_text ?? "",
    sportMeta: (row.sport_meta ?? {}) as SportMeta,
    ticketTiers: Array.isArray(row.ticket_tiers) ? (row.ticket_tiers as TicketTier[]) : [],
    classDetails: (row.class_details && typeof row.class_details === "object"
      ? row.class_details
      : {}) as ClassDetails,
    customQuestionLabel: row.custom_question_label || undefined,
    preQuestionOptions: Array.isArray(row.pre_question_options)
      ? row.pre_question_options.filter(
          (x: unknown): x is string => typeof x === "string" && x.trim().length > 0
        )
      : [],
    autoAlimtalkSettings,
    openchatUrl: priv?.openchat_url ?? "",
    exactMeetingNote: priv?.exact_meeting_note ?? "",
    hostAnnouncement: row.host_announcement ?? "",
    status: row.status ?? "open",
    createdAt: row.created_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOccurrenceRow(row: any): SessionOccurrenceItem {
  return {
    id: row.id,
    sessionId: row.session_id,
    weekNumber: Number(row.week_number ?? 1),
    title: row.title,
    startsAt: row.starts_at,
    locationNote: row.location_note ?? "",
    status: row.status ?? "scheduled",
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapCheckinRow(row: any): OccurrenceCheckinItem {
  return {
    id: row.id,
    occurrenceId: row.occurrence_id,
    sessionId: row.session_id,
    registrationId: row.registration_id,
    userId: row.user_id,
    status: row.status as OccurrenceCheckinStatus,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapCohostRow(row: any): SessionCohostItem {
  return {
    id: row.id,
    sessionId: row.session_id,
    userId: row.user_id ?? null,
    displayName: row.display_name ?? "",
    invitedLabel: row.invited_label ?? "",
    role: row.role as CohostRole,
    status: row.status,
    inviteToken: row.invite_token,
    createdAt: row.created_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRegistrationRow(row: any): RegistrationItem {
  return {
    id: row.id,
    sessionId: row.session_id,
    userId: row.user_id,
    applicantName: row.applicant_name,
    applicantInitials: row.applicant_initials ?? "BR",
    applicantAttendanceRate: Number(row.applicant_attendance_rate ?? 100),
    applicantNoshowCount: Number(row.applicant_noshow_count ?? 0),
    status: row.status,
    selectedOption: row.selected_option ?? "",
    customAnswer: row.custom_answer || undefined,
    emergencyContact: row.emergency_contact ?? "",
    depositorName: row.depositor_name ?? "",
    waiverAgreedAt: row.waiver_agreed_at,
    refType: row.ref_type ?? "discover",
    checkinCode: row.checkin_code,
    feeRatePct: Number(row.fee_rate_pct ?? 0),
    platformFeeKrw: Number(row.platform_fee_krw ?? 0),
    paymentMethod: (row.payment_method ?? "none") as PaymentMethod,
    paymentOrderId: row.payment_order_id || undefined,
    paymentKey: row.payment_key || undefined,
    receiptUrl: row.receipt_url || undefined,
    refundStatus: (row.refund_status ?? "none") as "none" | "refunded" | "failed",
    coachNote: row.coach_note ?? "",
    coachVideoUrl: row.coach_video_url ?? "",
    coachNoteUpdatedAt: row.coach_note_updated_at ?? null,
    createdAt: row.created_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapReviewRow(row: any): ReviewItem {
  return {
    id: row.id,
    sessionId: row.session_id,
    hostId: row.host_id,
    userId: row.user_id ?? "",
    authorName: row.author_name,
    rating: Number(row.rating ?? 5),
    content: row.content,
    isVerifiedAttendance: Boolean(row.is_verified_attendance),
    createdAt: row.created_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProfileRow(row: any, ownedHostId?: string): UserProfile {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email ?? "",
    avatarInitials: row.avatar_initials ?? "BR",
    avatarBg: row.avatar_bg ?? "#131517",
    avatarUrl: row.avatar_url || undefined,
    emergencyContact: row.emergency_contact ?? "",
    bio: row.bio ?? "",
    favoriteSports: (row.favorite_sports ?? []) as SportCategory[],
    totalAttended: Number(row.total_attended ?? 0),
    totalNoshow: Number(row.total_noshow ?? 0),
    attendanceRate: Number(row.attendance_rate ?? 100),
    ownedHostId,
  };
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const isLiveMode = isSupabaseConfigured();
  const [state, setState] = useState<PersistedState>(
    isLiveMode ? emptyLiveState : defaultDemoState
  );
  const [publicStats, setPublicStats] = useState<Record<string, PublicSessionStat>>({});
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [loadingLive, setLoadingLive] = useState(isLiveMode);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState("");
  const [authModalNextPath, setAuthModalNextPath] = useState("/");
  const mountedRef = useRef(true);

  const showToast = useCallback(
    (text: string, tone: ToastMessage["tone"] = "dark") => {
      const id = String(Date.now());
      setToast({ id, text, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3600);
    },
    []
  );

  const openAuthModal = useCallback((reason = "", nextPath?: string) => {
    setAuthModalReason(reason);
    if (nextPath) {
      setAuthModalNextPath(nextPath);
    } else if (typeof window !== "undefined") {
      setAuthModalNextPath(`${window.location.pathname}${window.location.search}`);
    } else {
      setAuthModalNextPath("/");
    }
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason("");
  }, []);

  const refreshData = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;

    try {
      const [
        userRes,
        hostsRes,
        sessionsRes,
        occurrencesRes,
        reviewsRes,
        statsRes,
      ] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("hosts").select("*").order("follower_count", { ascending: false }),
        supabase.from("sessions").select("*").order("starts_at", { ascending: true }),
        supabase
          .from("session_occurrences")
          .select("*")
          .order("week_number", { ascending: true }),
        supabase.from("reviews").select("*").order("created_at", { ascending: false }),
        supabase.rpc("get_session_public_stats"),
      ]);

      if (!mountedRef.current) return;

      for (const [tableName, res] of [
        ["hosts", hostsRes],
        ["sessions", sessionsRes],
        ["session_occurrences", occurrencesRes],
        ["reviews", reviewsRes],
        ["get_session_public_stats", statsRes],
      ] as const) {
        if (res.error) {
          console.error(
            `[Back to Raw] Supabase sync error (${tableName}):`,
            res.error.message,
            res.error
          );
        }
      }

      const authUser = userRes.data?.user ?? null;
      const uid = authUser?.id ?? null;
      setAuthUserId(uid);

      const hosts = (hostsRes.data ?? []).map(mapHostRow);
      const occurrences = (occurrencesRes.data ?? []).map(mapOccurrenceRow);
      const reviews = (reviewsRes.data ?? []).map(mapReviewRow);
      let sessionPhotos: SessionPhotoItem[] = [];

      const statsMap: Record<string, PublicSessionStat> = {};
      if (Array.isArray(statsRes.data)) {
        for (const row of statsRes.data) {
          statsMap[row.session_id] = {
            confirmed: Number(row.confirmed_count ?? 0),
            pending: Number(row.pending_count ?? 0),
            waitlisted: Number(row.waitlisted_count ?? 0),
            attended: Number(row.attended_count ?? 0),
            noshow: Number(row.noshow_count ?? 0),
          };
        }
      }
      setPublicStats(statsMap);

      let privateMap = new Map<
        string,
        { openchat_url: string; exact_meeting_note: string; invite_code?: string }
      >();
      let registrations: RegistrationItem[] = [];
      let occurrenceCheckins: OccurrenceCheckinItem[] = [];
      let cohosts: SessionCohostItem[] = [];
      let users: UserProfile[] = [];
      let follows: Record<string, string[]> = {};
      let crewMembers: CrewMember[] = [];
      const crewChatUrls: Record<string, string> = {};
      let hostPayoutAccount: HostPayoutAccount | null = null;

      if (uid) {
        const [
          profileRes,
          regsRes,
          followsRes,
          privRes,
          checkinsRes,
          cohostsRes,
          waitPosRes,
          crewMembersRes,
          hostPrivateRes,
          photosRes,
        ] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
          supabase
            .from("registrations")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase.from("follows").select("host_id").eq("user_id", uid),
          supabase
            .from("session_private_info")
            .select("session_id, openchat_url, exact_meeting_note, invite_code"),
          supabase.from("occurrence_checkins").select("*"),
          supabase
            .from("session_cohosts")
            .select("*")
            .neq("status", "revoked")
            .order("created_at", { ascending: false }),
          supabase.rpc("get_my_waitlist_positions"),
          supabase
            .from("crew_members")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase.from("host_private_info").select("host_id, crew_chat_url"),
          supabase
            .from("session_photos")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(300),
        ]);

        if (!mountedRef.current) return;

        for (const [tableName, res] of [
          ["profiles", profileRes],
          ["registrations", regsRes],
          ["follows", followsRes],
          ["session_private_info", privRes],
          ["occurrence_checkins", checkinsRes],
          ["session_cohosts", cohostsRes],
          ["get_my_waitlist_positions", waitPosRes],
          ["crew_members", crewMembersRes],
          ["host_private_info", hostPrivateRes],
        ] as const) {
          if (res.error) {
            console.error(
              `[Back to Raw] Supabase sync error (${tableName}):`,
              res.error.message,
              res.error
            );
          }
        }

        if (privRes.data) {
          privateMap = new Map(
            privRes.data.map((p) => [
              p.session_id,
              {
                openchat_url: p.openchat_url ?? "",
                exact_meeting_note: p.exact_meeting_note ?? "",
                invite_code: p.invite_code ?? "",
              },
            ])
          );
        }

        const waitPosMap = new Map<string, number>();
        if (Array.isArray(waitPosRes.data)) {
          for (const w of waitPosRes.data) {
            waitPosMap.set(w.registration_id, Number(w.waitlist_position));
          }
        }

        registrations = (regsRes.data ?? []).map((row) => {
          const mapped = mapRegistrationRow(row);
          const pos = waitPosMap.get(mapped.id);
          return pos ? { ...mapped, waitlistPosition: pos } : mapped;
        });
        occurrenceCheckins = (checkinsRes.data ?? []).map(mapCheckinRow);
        cohosts = (cohostsRes.data ?? []).map(mapCohostRow);
        crewMembers = (crewMembersRes.data ?? []).map(mapCrewMemberRow);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        sessionPhotos = (photosRes.data ?? []).map((row: any) => ({
          id: row.id,
          sessionId: row.session_id,
          uploaderUserId: row.uploader_user_id,
          uploaderName: row.uploader_name ?? "멤버",
          storagePath: row.storage_path ?? "",
          publicUrl: row.public_url ?? "",
          caption: row.caption ?? "",
          createdAt: row.created_at ?? new Date().toISOString(),
        }));
        for (const hp of hostPrivateRes.data ?? []) {
          if (hp.host_id && hp.crew_chat_url) {
            crewChatUrls[hp.host_id] = hp.crew_chat_url;
          }
        }
        follows = {
          [uid]: (followsRes.data ?? []).map((f) => f.host_id),
        };

        const ownedHost = hosts.find((h) => h.ownerId === uid);
        if (ownedHost) {
          const payoutRes = await supabase
            .from("host_payout_accounts")
            .select("*")
            .eq("host_id", ownedHost.id)
            .maybeSingle();
          if (payoutRes.error) {
            console.error(
              "[Back to Raw] Supabase sync error (host_payout_accounts):",
              payoutRes.error.message,
              payoutRes.error
            );
          } else if (payoutRes.data) {
            hostPayoutAccount = {
              hostId: payoutRes.data.host_id,
              bankName: payoutRes.data.bank_name ?? "",
              accountNumber: payoutRes.data.account_number ?? "",
              accountHolder: payoutRes.data.account_holder ?? "",
              taxType: (payoutRes.data.tax_type ?? "individual") as HostPayoutTaxType,
              payoutMemo: payoutRes.data.payout_memo ?? "",
              updatedAt: payoutRes.data.updated_at ?? new Date().toISOString(),
            };
          }
        }
        if (profileRes.data) {
          const mappedProfile = mapProfileRow(profileRes.data, ownedHost?.id);
          // Auto-sync Kakao Biz App phone_number if profile emergency_contact is still empty
          if (!mappedProfile.emergencyContact && authUser) {
            const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
            const rawPhone =
              (typeof authUser.phone === "string" && authUser.phone.trim()) ||
              (typeof meta.phone_number === "string" && meta.phone_number.trim()) ||
              (typeof meta.phone === "string" && meta.phone.trim()) ||
              "";
            if (rawPhone) {
              const normalized = normalizeKrPhone(rawPhone);
              if (normalized) {
                mappedProfile.emergencyContact = normalized;
                void supabase.rpc("sync_my_kakao_phone", { p_raw_phone: normalized });
              }
            }
          }
          users = [mappedProfile];
        } else if (authUser) {
          const fallbackName =
            (authUser.user_metadata?.display_name as string) ||
            authUser.email?.split("@")[0] ||
            "러너";
          users = [
            {
              ...GUEST_USER,
              id: uid,
              displayName: fallbackName,
              email: authUser.email ?? "",
              avatarInitials: fallbackName.slice(0, 2).toUpperCase(),
              ownedHostId: ownedHost?.id,
            },
          ];
        }
      }

      const sessions = (sessionsRes.data ?? []).map((row) =>
        mapSessionRow(row, privateMap)
      );

      setState({
        currentUserId: uid ?? GUEST_USER.id,
        users,
        hosts,
        sessions,
        occurrences,
        occurrenceCheckins,
        cohosts,
        registrations,
        reviews,
        follows,
        crewMembers,
        crewChatUrls,
        hostPayoutAccount,
        sessionPhotos,
      });
    } catch (err) {
      console.error("Failed to sync Supabase data:", err);
    } finally {
      if (mountedRef.current) {
        setLoadingLive(false);
        setHydrated(true);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    if (isLiveMode) {
      const timer = window.setTimeout(() => {
        void refreshData();
      }, 0);
      const supabase = createClient();
      if (supabase) {
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange(() => {
          void refreshData();
        });
        return () => {
          window.clearTimeout(timer);
          mountedRef.current = false;
          subscription.unsubscribe();
        };
      }
      return () => {
        window.clearTimeout(timer);
        mountedRef.current = false;
      };
    }

    const demoTimer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as PersistedState;
          if (parsed && Array.isArray(parsed.sessions) && Array.isArray(parsed.hosts)) {
            setState({
              ...defaultDemoState,
              ...parsed,
              crewMembers: Array.isArray(parsed.crewMembers) ? parsed.crewMembers : [],
              crewChatUrls: parsed.crewChatUrls ?? {},
            });
          }
        }
      } catch {
        // ignore corrupted storage
      }
      setHydrated(true);
    }, 0);
    return () => {
      window.clearTimeout(demoTimer);
      mountedRef.current = false;
    };
  }, [isLiveMode, refreshData]);

  useEffect(() => {
    if (!hydrated || isLiveMode) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated, isLiveMode]);

  const isAuthenticated = isLiveMode ? Boolean(authUserId) : true;

  const currentUser = isLiveMode
    ? state.users.find((u) => u.id === authUserId) ?? GUEST_USER
    : state.users.find((u) => u.id === state.currentUserId) ??
      state.users[0] ??
      GUEST_USER;

  const myHostProfile = isAuthenticated
    ? state.hosts.find((h) => h.ownerId === currentUser.id)
    : undefined;

  const followedHostIds = isAuthenticated
    ? state.follows[currentUser.id] ?? []
    : [];

  // Permission helpers
  const isSessionOwner = useCallback(
    (sessionId: string) => {
      if (!isAuthenticated) return false;
      const session = state.sessions.find((s) => s.id === sessionId);
      if (!session) return false;
      const host = state.hosts.find((h) => h.id === session.hostId);
      return Boolean(host && host.ownerId === currentUser.id);
    },
    [isAuthenticated, state.sessions, state.hosts, currentUser.id]
  );

  const canManageSession = useCallback(
    (sessionId: string) => {
      if (!isAuthenticated) return false;
      if (isSessionOwner(sessionId)) return true;
      return state.cohosts.some(
        (c) =>
          c.sessionId === sessionId &&
          c.userId === currentUser.id &&
          c.status === "accepted" &&
          c.role === "manager"
      );
    },
    [isAuthenticated, isSessionOwner, state.cohosts, currentUser.id]
  );

  const canStaffSession = useCallback(
    (sessionId: string) => {
      if (!isAuthenticated) return false;
      if (isSessionOwner(sessionId)) return true;
      return state.cohosts.some(
        (c) =>
          c.sessionId === sessionId &&
          c.userId === currentUser.id &&
          c.status === "accepted" &&
          (c.role === "manager" || c.role === "staff")
      );
    },
    [isAuthenticated, isSessionOwner, state.cohosts, currentUser.id]
  );

  const coHostedSessions = isAuthenticated
    ? state.sessions.filter(
        (s) =>
          !isSessionOwner(s.id) &&
          state.cohosts.some(
            (c) =>
              c.sessionId === s.id &&
              c.userId === currentUser.id &&
              c.status === "accepted"
          )
      )
    : [];

  // ============================================================
  // AUTH ACTIONS
  // ============================================================
  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const supabase = createClient();
      if (!supabase) return { ok: false, message: "Supabase가 설정되지 않았습니다." };
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes("email not confirmed")) {
          return {
            ok: false,
            needsEmailVerify: true,
            message:
              "이메일 인증이 아직 완료되지 않았습니다. 메일함의 확인 링크를 누르거나 아래 버튼으로 인증 메일을 다시 받아주세요.",
          };
        }
        if (lower.includes("rate limit") || lower.includes("too many")) {
          return {
            ok: false,
            message: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
          };
        }
        const msg = lower.includes("invalid login credentials")
          ? "이메일 또는 비밀번호가 올바르지 않습니다."
          : error.message;
        return { ok: false, message: msg };
      }
      await refreshData();
      closeAuthModal();
      showToast("로그인되었습니다. 환영합니다!", "volt");
      return { ok: true, message: "로그인 성공" };
    },
    [refreshData, closeAuthModal, showToast]
  );

  const signUpWithPassword = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      emergencyContact: string,
      nextPath = "/"
    ): Promise<AuthResult> => {
      const supabase = createClient();
      if (!supabase) return { ok: false, message: "Supabase가 설정되지 않았습니다." };
      const origin = window.location.origin;
      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
          data: {
            display_name: name.trim(),
            emergency_contact: emergencyContact.trim(),
          },
        },
      });
      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes("already registered")) {
          return {
            ok: false,
            message: "이미 가입된 이메일입니다. 로그인 탭에서 로그인해 주세요.",
          };
        }
        if (lower.includes("rate limit") || lower.includes("too many")) {
          return {
            ok: false,
            message: "이메일 발송 한도에 도달했습니다. 1분 후 다시 시도해 주세요.",
          };
        }
        return { ok: false, message: error.message };
      }
      // Supabase returns empty identities array when email already exists under enumeration protection
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          ok: false,
          message: "이미 가입된 이메일입니다. 로그인 탭에서 로그인하거나 비밀번호 재설정을 이용해 주세요.",
        };
      }
      if (data.session) {
        await refreshData();
        closeAuthModal();
        showToast(`${name.trim()}님, Back to Raw에 오신 걸 환영합니다!`, "volt");
        return { ok: true, message: "가입 및 로그인 완료" };
      }
      return {
        ok: true,
        needsEmailConfirm: true,
        message: "인증 메일을 보냈습니다! 메일함(스팸함 포함)의 확인 링크를 누르면 바로 로그인됩니다.",
      };
    },
    [refreshData, closeAuthModal, showToast]
  );

  const signInWithMagicLink = useCallback(
    async (email: string, nextPath = "/"): Promise<AuthResult> => {
      const supabase = createClient();
      if (!supabase) return { ok: false, message: "Supabase가 설정되지 않았습니다." };
      const origin = window.location.origin;
      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });
      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes("rate limit") || lower.includes("too many")) {
          return {
            ok: false,
            message: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
          };
        }
        return { ok: false, message: error.message };
      }
      return {
        ok: true,
        needsEmailConfirm: true,
        message: "1회용 로그인 링크를 이메일로 보냈습니다. 메일함에서 링크를 클릭해 주세요!",
      };
    },
    []
  );

  const resendSignupEmail = useCallback(
    async (email: string, nextPath = "/"): Promise<AuthResult> => {
      const supabase = createClient();
      if (!supabase) return { ok: false, message: "Supabase가 설정되지 않았습니다." };
      const origin = window.location.origin;
      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });
      if (error) {
        return {
          ok: false,
          message: error.message.toLowerCase().includes("rate")
            ? "잠시 후(1분 뒤) 다시 요청해 주세요."
            : error.message,
        };
      }
      return {
        ok: true,
        message: "인증 메일을 다시 발송했습니다! 메일함을 확인해 주세요.",
      };
    },
    []
  );

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    const supabase = createClient();
    if (!supabase) return { ok: false, message: "Supabase가 설정되지 않았습니다." };
    const origin = window.location.origin;
    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      {
        redirectTo: `${origin}/auth/callback?next=/auth/reset-password`,
      }
    );
    if (error) {
      return {
        ok: false,
        message: error.message.toLowerCase().includes("rate")
          ? "요청이 너무 많습니다. 1분 후 다시 시도해 주세요."
          : error.message,
      };
    }
    return {
      ok: true,
      needsEmailConfirm: true,
      message: "비밀번호 재설정 링크를 이메일로 보냈습니다. 메일함을 확인해 주세요.",
    };
  }, []);

  const updatePassword = useCallback(
    async (newPassword: string): Promise<AuthResult> => {
      const supabase = createClient();
      if (!supabase) return { ok: false, message: "Supabase가 설정되지 않았습니다." };
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        return { ok: false, message: error.message };
      }
      await refreshData();
      showToast("비밀번호가 성공적으로 변경되었습니다!", "volt");
      return { ok: true, message: "비밀번호 변경 완료" };
    },
    [refreshData, showToast]
  );

  const signInWithOAuth = useCallback(
    async (provider: "google" | "kakao", nextPath = "/"): Promise<AuthResult> => {
      const supabase = createClient();
      if (!supabase) return { ok: false, message: "Supabase가 설정되지 않았습니다." };
      const origin = window.location.origin;
      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      try {
        document.cookie = `btr_auth_next=${encodeURIComponent(safeNext)}; path=/; max-age=600; SameSite=Lax`;
      } catch {
        // ignore cookie storage errors
      }
      // Do NOT hardcode scopes (prevents Kakao KOE205 when account_email is not approved yet)
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });
      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes("unsupported provider") || lower.includes("not enabled")) {
          return {
            ok: false,
            message:
              provider === "kakao"
                ? "카카오 로그인 연동이 아직 활성화되지 않았습니다. Google 또는 이메일로 로그인해 주세요."
                : "Google 로그인 연동이 아직 활성화되지 않았습니다. 이메일로 로그인해 주세요.",
          };
        }
        return { ok: false, message: error.message };
      }
      return {
        ok: true,
        message:
          provider === "kakao"
            ? "카카오 로그인 페이지로 이동합니다."
            : "Google 로그인 페이지로 이동합니다.",
      };
    },
    []
  );

  const updateMyProfile = useCallback(
    async (patch: { displayName?: string; emergencyContact?: string; bio?: string }) => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) return;
        const dbPatch: Record<string, string> = {};
        if (patch.displayName?.trim()) {
          dbPatch.display_name = patch.displayName.trim();
          dbPatch.avatar_initials = patch.displayName.trim().slice(0, 2).toUpperCase();
        }
        if (patch.emergencyContact !== undefined) {
          dbPatch.emergency_contact = patch.emergencyContact.trim();
        }
        if (patch.bio !== undefined) {
          dbPatch.bio = patch.bio.trim();
        }
        const { error } = await supabase
          .from("profiles")
          .update(dbPatch)
          .eq("id", authUserId);
        if (error) {
          showToast(error.message, "error");
          return;
        }
        await refreshData();
        showToast("프로필이 저장되었습니다.", "volt");
        return;
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === prev.currentUserId
            ? {
                ...u,
                displayName: patch.displayName?.trim() || u.displayName,
                emergencyContact:
                  patch.emergencyContact !== undefined
                    ? patch.emergencyContact.trim()
                    : u.emergencyContact,
                bio: patch.bio !== undefined ? patch.bio.trim() : u.bio,
              }
            : u
        ),
      }));
      showToast("프로필이 저장되었습니다.", "volt");
    },
    [isLiveMode, authUserId, refreshData, showToast]
  );

  const signOut = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    await refreshData();
    showToast("로그아웃되었습니다.", "dark");
  }, [refreshData, showToast]);

  const switchUser = useCallback(
    (userId: string) => {
      if (isLiveMode) return;
      setState((prev) => ({ ...prev, currentUserId: userId }));
    },
    [isLiveMode]
  );

  const quickSignIn = useCallback(
    (name: string, email: string, emergencyContact: string) => {
      if (isLiveMode) {
        openAuthModal();
        return;
      }
      const trimmedName = name.trim();
      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedName || !trimmedEmail) return;
      const newUser: UserProfile = {
        id: `user-${Date.now()}`,
        displayName: trimmedName,
        email: trimmedEmail,
        avatarInitials: trimmedName.slice(0, 2).toUpperCase(),
        avatarBg: "#0D0E0D",
        emergencyContact: emergencyContact.trim() || "010-0000-0000",
        bio: "Back to Raw 액티브 멤버",
        favoriteSports: ["running", "hiking"],
        totalAttended: 0,
        totalNoshow: 0,
        attendanceRate: 100,
      };
      setState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        currentUserId: newUser.id,
      }));
    },
    [isLiveMode, openAuthModal]
  );

  const uploadPoster = useCallback(
    async (file: File): Promise<string | null> => {
      if (!isLiveMode) return URL.createObjectURL(file);
      const supabase = createClient();
      if (!supabase || !authUserId) {
        openAuthModal("포스터 이미지를 업로드하려면 먼저 로그인해 주세요.");
        return null;
      }
      if (file.size > 5 * 1024 * 1024) {
        showToast("이미지는 5MB 이하만 업로드할 수 있습니다.", "error");
        return null;
      }
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${authUserId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from("posters")
        .upload(filePath, file, { upsert: false });
      if (error) {
        showToast(`포스터 업로드 실패: ${error.message}`, "error");
        return null;
      }
      const { data } = supabase.storage.from("posters").getPublicUrl(filePath);
      showToast("포스터 이미지가 업로드되었습니다.", "volt");
      return data.publicUrl;
    },
    [isLiveMode, authUserId, openAuthModal, showToast]
  );

  const uploadHostAvatar = useCallback(
    async (file: File): Promise<string | null> => {
      if (!file.type.startsWith("image/")) {
        showToast("이미지 파일(JPG, PNG, WEBP)만 업로드할 수 있습니다.", "error");
        return null;
      }
      if (file.size > 5 * 1024 * 1024) {
        showToast("프로필 이미지는 5MB 이하만 업로드할 수 있습니다.", "error");
        return null;
      }
      if (!isLiveMode) return URL.createObjectURL(file);
      const supabase = createClient();
      if (!supabase || !authUserId) {
        openAuthModal("크루 로고 이미지를 업로드하려면 먼저 로그인해 주세요.");
        return null;
      }
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const safeExt = ["jpg", "jpeg", "png", "webp", "avif"].includes(ext) ? ext : "jpg";
      const storagePath = `avatars/${authUserId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${safeExt}`;
      const { error } = await supabase.storage
        .from("session-photos")
        .upload(storagePath, file, { upsert: false, contentType: file.type });

      if (error) {
        // Fallback to public `posters` bucket (`{authUserId}/avatar-...`) if avatar policy is unavailable
        const fallbackPath = `${authUserId}/avatar-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${safeExt}`;
        const fallbackRes = await supabase.storage
          .from("posters")
          .upload(fallbackPath, file, { upsert: false, contentType: file.type });
        if (fallbackRes.error) {
          showToast(`로고 업로드 실패: ${fallbackRes.error.message}`, "error");
          return null;
        }
        const { data: fallbackPub } = supabase.storage
          .from("posters")
          .getPublicUrl(fallbackPath);
        showToast("크루 로고 이미지가 업로드되었습니다.", "volt");
        return fallbackPub.publicUrl;
      }

      const { data } = supabase.storage.from("session-photos").getPublicUrl(storagePath);
      showToast("크루 로고 이미지가 업로드되었습니다.", "volt");
      return data.publicUrl;
    },
    [isLiveMode, authUserId, openAuthModal, showToast]
  );

  const uploadSessionPhoto = useCallback(
    async (
      sessionId: string,
      file: File,
      caption = ""
    ): Promise<{ ok: boolean; photo?: SessionPhotoItem; message: string }> => {
      if (!file.type.startsWith("image/")) {
        const msg = "이미지 파일(JPG, PNG, WEBP)만 업로드할 수 있습니다.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      if (file.size > 10 * 1024 * 1024) {
        const msg = "사진은 10MB 이하만 업로드할 수 있습니다.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      if (!isLiveMode) {
        const localUrl = URL.createObjectURL(file);
        const demoPhoto: SessionPhotoItem = {
          id: `photo-${Date.now()}`,
          sessionId,
          uploaderUserId: currentUser.id,
          uploaderName: currentUser.displayName,
          storagePath: `demo/${file.name}`,
          publicUrl: localUrl,
          caption: caption.trim(),
          createdAt: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          sessionPhotos: [demoPhoto, ...prev.sessionPhotos],
        }));
        showToast("세션 사진이 앨범에 업로드되었습니다.", "volt");
        return { ok: true, photo: demoPhoto, message: "업로드 완료" };
      }

      const supabase = createClient();
      if (!supabase || !authUserId) {
        openAuthModal("사진을 올리려면 먼저 로그인해 주세요.");
        return { ok: false, message: "로그인이 필요합니다." };
      }

      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const safeExt = ["jpg", "jpeg", "png", "webp", "avif"].includes(ext) ? ext : "jpg";
      const storagePath = `${sessionId}/${authUserId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${safeExt}`;

      const { error: uploadErr } = await supabase.storage
        .from("session-photos")
        .upload(storagePath, file, { upsert: false, contentType: file.type });

      if (uploadErr) {
        const msg = `사진 업로드 실패: ${uploadErr.message}`;
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      const { data: pub } = supabase.storage
        .from("session-photos")
        .getPublicUrl(storagePath);

      const { data: inserted, error: dbErr } = await supabase
        .from("session_photos")
        .insert({
          session_id: sessionId,
          uploader_user_id: authUserId,
          uploader_name: currentUser.displayName || "멤버",
          storage_path: storagePath,
          public_url: pub.publicUrl,
          caption: caption.trim().slice(0, 140),
        })
        .select("*")
        .single();

      if (dbErr || !inserted) {
        const msg = `사진 정보 저장 실패: ${dbErr?.message ?? "권한을 확인해 주세요."}`;
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      await refreshData();
      const photo: SessionPhotoItem = {
        id: inserted.id,
        sessionId: inserted.session_id,
        uploaderUserId: inserted.uploader_user_id,
        uploaderName: inserted.uploader_name,
        storagePath: inserted.storage_path,
        publicUrl: inserted.public_url,
        caption: inserted.caption ?? "",
        createdAt: inserted.created_at,
      };
      showToast("현장 사진이 공유 포토 앨범에 등록되었습니다.", "volt");
      return { ok: true, photo, message: "업로드 완료" };
    },
    [isLiveMode, authUserId, currentUser, openAuthModal, refreshData, showToast]
  );

  const deleteSessionPhoto = useCallback(
    async (photoId: string): Promise<{ ok: boolean; message: string }> => {
      const target = state.sessionPhotos.find((p) => p.id === photoId);
      if (!isLiveMode) {
        setState((prev) => ({
          ...prev,
          sessionPhotos: prev.sessionPhotos.filter((p) => p.id !== photoId),
        }));
        showToast("사진을 삭제했습니다.", "dark");
        return { ok: true, message: "삭제 완료" };
      }

      const supabase = createClient();
      if (!supabase || !authUserId) {
        return { ok: false, message: "로그인이 필요합니다." };
      }
      const { error } = await supabase.from("session_photos").delete().eq("id", photoId);
      if (error) {
        showToast(`삭제 실패: ${error.message}`, "error");
        return { ok: false, message: error.message };
      }
      if (target?.storagePath) {
        await supabase.storage
          .from("session-photos")
          .remove([target.storagePath])
          .catch(() => {});
      }
      await refreshData();
      showToast("사진이 삭제되었습니다.", "dark");
      return { ok: true, message: "삭제 완료" };
    },
    [isLiveMode, authUserId, state.sessionPhotos, refreshData, showToast]
  );

  const getPhotosBySessionId = useCallback(
    (sessionId: string) =>
      state.sessionPhotos
        .filter((p) => p.sessionId === sessionId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.sessionPhotos]
  );

  const fetchSessionAttendees = useCallback(
    async (sessionId: string): Promise<PublicAttendee[]> => {
      if (!isLiveMode) {
        return state.registrations
          .filter(
            (r) =>
              r.sessionId === sessionId &&
              (r.status === "confirmed" || r.status === "attended")
          )
          .map((r) => ({
            displayName: r.applicantName,
            avatarInitials: r.applicantInitials,
            avatarBg: "#0E0F10",
            totalAttended: 1,
            status: r.status,
          }));
      }
      const supabase = createClient();
      if (!supabase) return [];
      const { data, error } = await supabase.rpc("get_session_public_attendees", {
        p_session_id: sessionId,
      });
      if (error || !Array.isArray(data)) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return data.map((row: any) => ({
        displayName: row.display_name ?? "멤버",
        avatarInitials: row.avatar_initials ?? "BR",
        avatarBg: row.avatar_bg ?? "#0E0F10",
        totalAttended: Number(row.total_attended ?? 0),
        status: row.status ?? "confirmed",
      }));
    },
    [isLiveMode, state.registrations]
  );

  // ============================================================
  // DATA READ HELPERS
  // ============================================================
  const getHostById = useCallback(
    (hostId: string) => state.hosts.find((h) => h.id === hostId),
    [state.hosts]
  );

  const getHostByHandle = useCallback(
    (handle: string) => {
      const normalized = safeDecodeSlug(handle).toLowerCase();
      return state.hosts.find(
        (h) => safeDecodeSlug(h.handle).toLowerCase() === normalized
      );
    },
    [state.hosts]
  );

  const getSessionBySlug = useCallback(
    (slug: string) => {
      const normalized = safeDecodeSlug(slug);
      const lower = normalized.toLowerCase();
      return state.sessions.find(
        (s) =>
          safeDecodeSlug(s.slug) === normalized ||
          (Boolean(s.shortCode) && s.shortCode?.toLowerCase() === lower)
      );
    },
    [state.sessions]
  );

  const getSessionById = useCallback(
    (id: string) => state.sessions.find((s) => s.id === id),
    [state.sessions]
  );

  const getOccurrencesBySessionId = useCallback(
    (sessionId: string) =>
      state.occurrences
        .filter((o) => o.sessionId === sessionId)
        .sort((a, b) => a.weekNumber - b.weekNumber),
    [state.occurrences]
  );

  const getCheckinsBySessionId = useCallback(
    (sessionId: string) =>
      state.occurrenceCheckins.filter((c) => c.sessionId === sessionId),
    [state.occurrenceCheckins]
  );

  const getCohostsBySessionId = useCallback(
    (sessionId: string) =>
      state.cohosts.filter(
        (c) => c.sessionId === sessionId && c.status !== "revoked"
      ),
    [state.cohosts]
  );

  const getFlashEventsByParentId = useCallback(
    (parentSessionId: string) =>
      state.sessions
        .filter((s) => s.parentSessionId === parentSessionId && s.status === "open")
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    [state.sessions]
  );

  const getWaitlistPosition = useCallback(
    (registrationId: string): number | undefined => {
      const target = state.registrations.find((r) => r.id === registrationId);
      if (!target || target.status !== "waitlisted") return undefined;
      if (target.waitlistPosition) return target.waitlistPosition;
      const queue = state.registrations
        .filter((r) => r.sessionId === target.sessionId && r.status === "waitlisted")
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const idx = queue.findIndex((r) => r.id === registrationId);
      return idx >= 0 ? idx + 1 : 1;
    },
    [state.registrations]
  );

  const getSessionCounts = useCallback(
    (sessionId: string) => {
      const session = state.sessions.find((s) => s.id === sessionId);
      const capacity = session?.capacity ?? 0;

      if (isLiveMode) {
        const stat = publicStats[sessionId];
        const confirmed = stat?.confirmed ?? 0;
        const pending = stat?.pending ?? 0;
        const waitlisted = stat?.waitlisted ?? 0;
        const attended = stat?.attended ?? 0;
        const noshow = stat?.noshow ?? 0;
        const spotsLeft = Math.max(0, capacity - confirmed - pending);
        return { confirmed, pending, waitlisted, attended, noshow, spotsLeft };
      }

      const regs = state.registrations.filter((r) => r.sessionId === sessionId);
      const confirmed = regs.filter(
        (r) => r.status === "confirmed" || r.status === "attended"
      ).length;
      const pending = regs.filter((r) => r.status === "pending_payment").length;
      const waitlisted = regs.filter((r) => r.status === "waitlisted").length;
      const attended = regs.filter((r) => r.status === "attended").length;
      const noshow = regs.filter((r) => r.status === "noshow").length;
      const spotsLeft = Math.max(0, capacity - confirmed - pending);
      return { confirmed, pending, waitlisted, attended, noshow, spotsLeft };
    },
    [isLiveMode, publicStats, state.sessions, state.registrations]
  );

  // ============================================================
  // WRITE ACTIONS
  // ============================================================
  const toggleFollowHost = useCallback(
    async (hostId: string) => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          openAuthModal("호스트 오픈 알림을 받으려면 로그인해 주세요.");
          return;
        }
        const already = (state.follows[authUserId] ?? []).includes(hostId);
        if (already) {
          const { error } = await supabase
            .from("follows")
            .delete()
            .eq("user_id", authUserId)
            .eq("host_id", hostId);
          if (error) {
            showToast(error.message, "error");
            return;
          }
          showToast("오픈 알림 팔로우를 해제했습니다.", "dark");
        } else {
          const { error } = await supabase
            .from("follows")
            .insert({ user_id: authUserId, host_id: hostId });
          if (error) {
            showToast(error.message, "error");
            return;
          }
          showToast("팔로우 완료! 새 세션 오픈 시 바로 알려드려요.", "volt");
        }
        await refreshData();
        return;
      }

      setState((prev) => {
        const currentList = prev.follows[prev.currentUserId] ?? [];
        const isFollowing = currentList.includes(hostId);
        const nextList = isFollowing
          ? currentList.filter((id) => id !== hostId)
          : [...currentList, hostId];
        return {
          ...prev,
          follows: { ...prev.follows, [prev.currentUserId]: nextList },
        };
      });
    },
    [isLiveMode, authUserId, openAuthModal, state.follows, refreshData, showToast]
  );

  const applyToSession = useCallback(
    async (input: ApplySessionInput) => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          openAuthModal("세션 신청을 완료하려면 5초 로그인해 주세요.");
          return { ok: false, message: "로그인이 필요합니다." };
        }
        const { data, error } = await supabase.rpc("apply_to_session", {
          p_session_id: input.sessionId,
          p_selected_option: input.selectedOption,
          p_custom_answer: input.customAnswer ?? "",
          p_emergency_contact: input.emergencyContact,
          p_ref_type: input.refType,
          p_payment_method: input.paymentMethod ?? "none",
          p_invite_code: input.inviteCode ?? "",
        });
        if (error) {
          showToast(error.message, "error");
          return { ok: false, message: error.message };
        }
        const res = data as {
          ok: boolean;
          status?: string;
          registration_id?: string;
          message: string;
        };
        if (
          res.ok &&
          res.registration_id &&
          (input.paymentMethod === "bank_transfer" || Boolean(input.depositorName?.trim()))
        ) {
          await supabase.rpc("finalize_v2_bank_transfer", {
            p_registration_id: res.registration_id,
            p_depositor_name: input.depositorName?.trim() ?? "",
          });
        }
        if (res.ok && (res.status === "confirmed" || res.status === "pending_payment")) {
          void fetch("/api/notifications/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              eventType:
                res.status === "confirmed"
                  ? "registration_confirmed"
                  : "registration_pending",
              registrationId: res.registration_id,
              sessionId: input.sessionId,
            }),
          }).catch(() => {});
        }
        await refreshData();
        showToast(res.message, res.ok ? (res.status === "confirmed" ? "volt" : "dark") : "error");
        return { ok: res.ok, message: res.message };
      }

      const session = state.sessions.find((s) => s.id === input.sessionId);
      if (!session) return { ok: false, message: "세션을 찾을 수 없습니다." };
      const newReg: RegistrationItem = {
        id: `reg-${Date.now()}`,
        sessionId: session.id,
        userId: currentUser.id,
        applicantName: currentUser.displayName,
        applicantInitials: currentUser.avatarInitials,
        applicantAttendanceRate: currentUser.attendanceRate,
        applicantNoshowCount: currentUser.totalNoshow,
        status: "confirmed",
        selectedOption: input.selectedOption,
        customAnswer: input.customAnswer,
        emergencyContact: input.emergencyContact || currentUser.emergencyContact,
        waiverAgreedAt: new Date().toISOString(),
        refType: input.refType,
        checkinCode: generateCheckinCode(),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, registrations: [newReg, ...prev.registrations] }));
      showToast("신청이 완료되었습니다!", "volt");
      return { ok: true, registration: newReg, message: "신청 완료" };
    },
    [isLiveMode, authUserId, openAuthModal, refreshData, state.sessions, currentUser, showToast]
  );

  const cancelMyRegistration = useCallback(
    async (registrationId: string) => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) return;
        const targetReg = state.registrations.find((r) => r.id === registrationId);
        const { data, error } = await supabase.rpc("cancel_my_registration", {
          p_registration_id: registrationId,
        });
        if (error) {
          showToast(error.message, "error");
          return;
        }
        const res = data as {
          ok: boolean;
          message?: string;
          promoted_registration_id?: string | null;
          promoted_name?: string | null;
          promoted_status?: string | null;
        };
        if (!res.ok) {
          showToast(res.message || "취소할 수 없습니다.", "error");
          return;
        }

        if (res.promoted_registration_id) {
          void fetch("/api/notifications/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              eventType:
                res.promoted_status === "confirmed"
                  ? "status_approved"
                  : "registration_pending",
              registrationId: res.promoted_registration_id,
              sessionId: targetReg?.sessionId,
            }),
          }).catch(() => {});
        }

        // Trigger automatic PG refund if paid via TossPayments
        let refunded = false;
        let refundFailedMsg: string | null = null;
        if (targetReg?.paymentKey && targetReg.refundStatus !== "refunded") {
          const cancelRes = await fetch("/api/payments/cancel", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              registrationId,
              reason: "참가자 본인 세션 신청 취소",
            }),
          }).catch(() => null);
          const cancelJson = cancelRes
            ? ((await cancelRes.json().catch(() => ({}))) as {
                ok?: boolean;
                refunded?: boolean;
                message?: string;
              })
            : {};
          if (!cancelRes?.ok || cancelJson.ok === false) {
            refundFailedMsg = cancelJson.message || "고객센터/호스트 문의 필요";
            console.error(
              "[Back to Raw] PG auto-refund failed (cancelMyRegistration):",
              refundFailedMsg
            );
          } else {
            refunded = Boolean(cancelJson.refunded);
          }
        }

        await refreshData();
        if (refundFailedMsg) {
          showToast(
            `처리는 완료되었으나 PG 자동 환불에 실패했습니다. (${refundFailedMsg})`,
            "error"
          );
          return;
        }
        showToast(
          res.promoted_name
            ? res.promoted_status === "pending_payment"
              ? `취소${refunded ? " 및 환불" : ""} 완료 · 대기자 1순위(${res.promoted_name})님이 결제·승인 대기로 승격되었습니다.`
              : `취소${refunded ? " 및 환불" : ""} 완료 · 대기자 1순위(${res.promoted_name})님이 자동 확정 승격되었습니다!`
            : refunded
              ? "세션 신청 취소 및 결제 100% 환불이 완료되었습니다."
              : "세션 신청이 취소되었습니다.",
          "dark"
        );
        return;
      }

      setState((prev) => ({
        ...prev,
        registrations: prev.registrations.map((r) =>
          r.id === registrationId ? { ...r, status: "cancelled" as RegistrationStatus } : r
        ),
      }));
    },
    [isLiveMode, authUserId, state.registrations, refreshData, showToast]
  );

  const updateRegistrationStatus = useCallback(
    async (registrationId: string, nextStatus: RegistrationStatus) => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) return;
        const targetReg = state.registrations.find((r) => r.id === registrationId);
        const targetSession = targetReg
          ? state.sessions.find((s) => s.id === targetReg.sessionId)
          : undefined;

        const { data, error } = await supabase.rpc(
          "host_update_registration_status",
          {
            p_registration_id: registrationId,
            p_next_status: nextStatus,
          }
        );
        if (error) {
          showToast(error.message, "error");
          return;
        }
        const res = data as {
          ok: boolean;
          promoted_registration_id?: string | null;
          promoted_name?: string | null;
          promoted_status?: string | null;
          message?: string;
        };
        if (!res.ok) {
          showToast(res.message || "상태 변경에 실패했습니다.", "error");
          return;
        }

        if (res.promoted_registration_id) {
          void fetch("/api/notifications/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              eventType:
                res.promoted_status === "confirmed"
                  ? "status_approved"
                  : "registration_pending",
              registrationId: res.promoted_registration_id,
              sessionId: targetReg?.sessionId,
            }),
          }).catch(() => {});
        }

        // Auto-refund PG payment on host cancellation OR 100% deposit return on attendance check-in
        let pgRefunded = false;
        let pgRefundFailedMsg: string | null = null;
        const shouldAutoRefundDeposit =
          nextStatus === "attended" && targetSession?.pricingType === "deposit";
        const shouldAutoRefundCancel = nextStatus === "cancelled";

        if (
          targetReg?.paymentKey &&
          targetReg.refundStatus !== "refunded" &&
          (shouldAutoRefundDeposit || shouldAutoRefundCancel)
        ) {
          const cancelRes = await fetch("/api/payments/cancel", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              registrationId,
              reason: shouldAutoRefundDeposit
                ? "현장 출석 완료 · 노쇼 방지 보증금 100% 자동 환급"
                : "호스트 취소 및 전액 환불 처리",
            }),
          }).catch(() => null);
          const cancelJson = cancelRes
            ? ((await cancelRes.json().catch(() => ({}))) as {
                ok?: boolean;
                refunded?: boolean;
                message?: string;
              })
            : {};
          if (!cancelRes?.ok || cancelJson.ok === false) {
            pgRefundFailedMsg = cancelJson.message || "고객센터/호스트 문의 필요";
            console.error(
              "[Back to Raw] PG auto-refund failed (updateRegistrationStatus):",
              pgRefundFailedMsg
            );
          } else {
            pgRefunded = Boolean(cancelJson.refunded);
          }
        }

        if (nextStatus === "confirmed" || nextStatus === "cancelled") {
          void fetch("/api/notifications/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              eventType:
                nextStatus === "confirmed" ? "status_approved" : "status_cancelled",
              registrationId,
            }),
          }).catch(() => {});
        }

        await refreshData();
        if (pgRefundFailedMsg) {
          showToast(
            `처리는 완료되었으나 PG 자동 환불에 실패했습니다. (${pgRefundFailedMsg})`,
            "error"
          );
          return;
        }
        const toastMap: Record<RegistrationStatus, string> = {
          confirmed: "입금/참여가 1클릭 확정되었습니다! 오픈채팅 링크가 해제됩니다.",
          attended: pgRefunded
            ? "현장 출석 체크 완료! 노쇼 방지 보증금 100% 자동 환급이 처리되었습니다."
            : "현장 출석 체크 완료! 참가자 출석률에 자동 반영됐습니다.",
          noshow: "노쇼 처리되었습니다. 참가자 신뢰도 지표에 반영됩니다.",
          waitlisted: "대기자로 이동했습니다.",
          pending_payment: "승인/입금 대기 상태로 변경했습니다.",
          cancelled: res.promoted_name
            ? res.promoted_status === "pending_payment"
              ? `취소${pgRefunded ? "·환불" : ""} 완료 · 대기자 ${res.promoted_name}님이 결제·승인 대기로 승격되었습니다.`
              : `취소${pgRefunded ? "·환불" : ""} 완료 · 대기자 ${res.promoted_name}님이 자동 확정 승격되었습니다!`
            : pgRefunded
              ? "신청 취소 및 결제 100% 환불이 완료되었습니다."
              : "신청을 취소 처리했습니다.",
        };
        showToast(
          toastMap[nextStatus],
          nextStatus === "confirmed" || nextStatus === "attended" ? "volt" : "dark"
        );
        return;
      }

      setState((prev) => ({
        ...prev,
        registrations: prev.registrations.map((r) =>
          r.id === registrationId ? { ...r, status: nextStatus } : r
        ),
      }));
    },
    [isLiveMode, authUserId, state.registrations, state.sessions, refreshData, showToast]
  );

  const createSession = useCallback(
    async (input: CreateSessionInput): Promise<SessionItem | null> => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          openAuthModal("세션을 개설하려면 먼저 로그인해 주세요.");
          return null;
        }

        let hostId = myHostProfile?.id;
        const overrideName = input.hostOverride?.name?.trim() || "";
        const overrideHandle = input.hostOverride?.handle
          ? normalizeHostHandle(input.hostOverride.handle)
          : "";

        if (overrideHandle) {
          if (overrideHandle.length < 3) {
            showToast("호스트 핸들은 영문 소문자·숫자·밑줄(_) 3자 이상 입력해 주세요.", "error");
            return null;
          }
          if (RESERVED_HOST_HANDLES.has(overrideHandle)) {
            showToast(`'@${overrideHandle}'은(는) 시스템 예약어로 사용할 수 없습니다.`, "error");
            return null;
          }
        }

        if (!hostId) {
          const asciiBase =
            currentUser.displayName
              .toLowerCase()
              .replace(/[^a-z0-9]/g, "")
              .slice(0, 12) || "raw";
          const handle =
            overrideHandle || `${asciiBase}_${Math.floor(1000 + Math.random() * 8999)}`;
          const hostDisplayName = overrideName || currentUser.displayName;
          const { data: newHost, error: hostErr } = await supabase
            .from("hosts")
            .insert({
              owner_id: authUserId,
              handle,
              name: hostDisplayName,
              host_type: "influencer",
              tagline: "Back to Raw 웰니스 호스트",
              bio: currentUser.bio || "함께 움직이고, 숨 쉬고, 회복하는 웰니스 세션을 운영합니다.",
              avatar_initials: extractHostInitials(hostDisplayName),
              accent_color: "#131517",
              cover_url: input.posterUrl,
              instagram_handle: "",
              primary_sports: [input.sportCategory],
              is_verified: false,
              is_founding_host: true,
              bank_info: input.bankAccountNotice,
              default_payout_account: input.bankAccountNotice?.trim() || "",
              default_openchat_url: input.openchatUrl?.trim() || "",
              default_payment_link: input.paymentLink?.trim() ?? "",
            })
            .select("*")
            .single();

          if (hostErr || !newHost) {
            const msg = hostErr?.message?.toLowerCase().includes("unique")
              ? `이미 사용 중인 핸들(@${handle})입니다. 다른 영문 핸들을 입력해 주세요.`
              : `호스트 생성 오류: ${hostErr?.message ?? "알 수 없는 오류"}`;
            showToast(msg, "error");
            return null;
          }
          hostId = newHost.id;
        } else if (myHostProfile) {
          const hostAutoPatch: Record<string, string> = {};
          if (overrideName && overrideName !== myHostProfile.name) {
            hostAutoPatch.name = overrideName;
            hostAutoPatch.avatar_initials = extractHostInitials(overrideName);
          }
          if (overrideHandle && overrideHandle !== myHostProfile.handle) {
            hostAutoPatch.handle = overrideHandle;
          }
          if (input.bankAccountNotice?.trim() && !myHostProfile.bankInfo) {
            hostAutoPatch.bank_info = input.bankAccountNotice.trim();
            if (!myHostProfile.defaultPayoutAccount) {
              hostAutoPatch.default_payout_account = input.bankAccountNotice.trim();
            }
          }
          if (input.openchatUrl?.trim() && !myHostProfile.defaultOpenchatUrl) {
            hostAutoPatch.default_openchat_url = input.openchatUrl.trim();
          }
          if (input.paymentLink?.trim() && !myHostProfile.defaultPaymentLink) {
            hostAutoPatch.default_payment_link = input.paymentLink.trim();
          }
          if (Object.keys(hostAutoPatch).length > 0) {
            const { error: patchErr } = await supabase
              .from("hosts")
              .update(hostAutoPatch)
              .eq("id", myHostProfile.id);
            if (patchErr) {
              const msg = patchErr.message.toLowerCase().includes("unique")
                ? `이미 사용 중인 핸들(@${overrideHandle})입니다. 다른 영문 핸들을 입력해 주세요.`
                : `호스트 정보 저장 오류: ${patchErr.message}`;
              showToast(msg, "error");
              return null;
            }
          }
        }

        const slug = slugifyTitle(input.title);
        const shortCode = generateShortCode();
        const cleanedPreOptions = (input.preQuestionOptions ?? [])
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 6);
        const autoAlimtalkPayload =
          input.autoAlimtalkSettings ?? DEFAULT_AUTO_ALIMTALK_SETTINGS;

        const { data: sessRow, error: sessErr } = await supabase
          .from("sessions")
          .insert({
            host_id: hostId,
            slug,
            short_code: shortCode,
            title: input.title,
            subtitle: input.subtitle,
            description: input.description,
            poster_url: input.posterUrl,
            sport_category: input.sportCategory,
            session_type: input.sessionType,
            pillar: input.pillar,
            schedule_type: input.scheduleType,
            visibility: input.visibility ?? "public",
            approval_required: Boolean(input.approvalRequired),
            require_waiver: input.requireWaiver ?? true,
            is_public_explore: input.isPublicExplore ?? true,
            payment_link: input.paymentLink?.trim() ?? "",
            is_sponsored: Boolean(input.isSponsored),
            recurrence_label: input.recurrenceLabel ?? "",
            has_invite_code: false,
            cancel_deadline_hours: input.cancelDeadlineHours ?? 24,
            next_occurrence_at: input.startsAt,
            pricing_type: input.pricingType,
            fee_payer: "guest",
            price_krw:
              input.pricingType === "free" || input.pricingType === "sponsor"
                ? 0
                : input.priceKrw,
            bank_account_notice: input.bankAccountNotice,
            refund_policy: input.refundPolicy,
            region: input.region,
            location_name: input.locationName,
            lat: input.lat ?? null,
            lng: input.lng ?? null,
            starts_at: input.startsAt,
            duration_min: input.durationMin,
            capacity: input.capacity,
            allow_waitlist: input.allowWaitlist,
            waiver_text: input.waiverText,
            sport_meta: input.sportMeta,
            ticket_tiers: input.ticketTiers ?? [],
            class_details: input.classDetails ?? {},
            custom_question_label: input.customQuestionLabel ?? "",
            pre_question_options: cleanedPreOptions,
            auto_alimtalk_settings: autoAlimtalkPayload,
            host_announcement: "",
            status: "open",
          })
          .select("*")
          .single();

        if (sessErr || !sessRow) {
          showToast(`세션 생성 오류: ${sessErr?.message ?? "알 수 없는 오류"}`, "error");
          return null;
        }

        const partialWarnings: string[] = [];

        const privUpsertPayload: {
          session_id: string;
          openchat_url: string;
          exact_meeting_note: string;
          invite_code?: string;
        } =
          (input.visibility ?? "public") === "members_only"
            ? {
                session_id: sessRow.id,
                openchat_url: input.openchatUrl,
                exact_meeting_note: input.exactMeetingNote,
              }
            : {
                session_id: sessRow.id,
                openchat_url: input.openchatUrl,
                exact_meeting_note: input.exactMeetingNote,
                invite_code: "",
              };

        const { error: privErr } = await supabase
          .from("session_private_info")
          .upsert(privUpsertPayload);
        if (privErr) {
          console.error(
            "[Back to Raw] session_private_info upsert error:",
            privErr.message,
            privErr
          );
          partialWarnings.push("오픈채팅·상세 집결 안내");
        }

        // If regular schedule, insert multi-week occurrences
        if (
          input.scheduleType === "regular" &&
          input.occurrences &&
          input.occurrences.length > 0
        ) {
          const occRows = input.occurrences.map((occ, idx) => ({
            session_id: sessRow.id,
            week_number: idx + 1,
            title: occ.title.trim() || `${idx + 1}주차 세션`,
            starts_at: occ.startsAt,
            location_note: occ.locationNote?.trim() || input.locationName,
            status: "scheduled",
          }));
          const { error: occErr } = await supabase
            .from("session_occurrences")
            .insert(occRows);
          if (occErr) {
            console.error(
              "[Back to Raw] session_occurrences insert error:",
              occErr.message,
              occErr
            );
            partialWarnings.push("회차별 일정");
          }
        }

        let createdInviteCode = "";
        if ((input.visibility ?? "public") === "members_only") {
          const { data: privRow } = await supabase
            .from("session_private_info")
            .select("invite_code")
            .eq("session_id", sessRow.id)
            .maybeSingle();
          createdInviteCode = (privRow?.invite_code as string | null)?.trim() ?? "";
        }

        await refreshData();
        if (partialWarnings.length > 0) {
          showToast(
            `세션은 개설되었으나 일부 정보(${partialWarnings.join(", ")}) 저장에 실패했습니다. 운영 콘솔에서 확인해 주세요.`,
            "error"
          );
        } else {
          showToast("세션이 발행되었습니다.", "volt");
        }
        return mapSessionRow(
          sessRow,
          new Map([
            [
              sessRow.id,
              {
                openchat_url: input.openchatUrl,
                exact_meeting_note: input.exactMeetingNote,
                invite_code: createdInviteCode,
              },
            ],
          ])
        );
      }

      return null;
    },
    [isLiveMode, authUserId, openAuthModal, myHostProfile, currentUser, refreshData, showToast]
  );

  const updateSession = useCallback(
    async (
      sessionId: string,
      input: CreateSessionInput
    ): Promise<{ ok: boolean; session?: SessionItem; message: string }> => {
      const existing = state.sessions.find((s) => s.id === sessionId);

      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          openAuthModal("세션을 수정하려면 먼저 로그인해 주세요.");
          return { ok: false, message: "로그인이 필요합니다." };
        }

        const existingOccs = state.occurrences.filter((o) => o.sessionId === sessionId);
        const shouldSyncNextOcc =
          input.scheduleType !== "regular" || existingOccs.length === 0;

        const updatePayload: Record<string, unknown> = {
          title: input.title,
          subtitle: input.subtitle,
          description: input.description,
          poster_url: input.posterUrl,
          sport_category: input.sportCategory,
          session_type: input.sessionType,
          pillar: input.pillar,
          schedule_type: input.scheduleType,
          visibility: input.visibility ?? "public",
          approval_required: Boolean(input.approvalRequired),
          require_waiver: input.requireWaiver ?? true,
          is_public_explore: input.isPublicExplore ?? true,
          payment_link: input.paymentLink?.trim() ?? "",
          recurrence_label: input.recurrenceLabel ?? "",
          cancel_deadline_hours: input.cancelDeadlineHours ?? 24,
          pricing_type: input.pricingType,
          fee_payer: "guest",
          price_krw:
            input.pricingType === "free" || input.pricingType === "sponsor"
              ? 0
              : input.priceKrw,
          bank_account_notice: input.bankAccountNotice,
          refund_policy: input.refundPolicy,
          region: input.region,
          location_name: input.locationName,
          lat: input.lat ?? null,
          lng: input.lng ?? null,
          starts_at: input.startsAt,
          duration_min: input.durationMin,
          capacity: input.capacity,
          allow_waitlist: input.allowWaitlist,
          waiver_text: input.waiverText,
          sport_meta: input.sportMeta,
          ticket_tiers: input.ticketTiers ?? [],
          class_details: input.classDetails ?? {},
          custom_question_label: input.customQuestionLabel ?? "",
          pre_question_options: (input.preQuestionOptions ?? [])
            .map((item) => item.trim())
            .filter(Boolean)
            .slice(0, 6),
          updated_at: new Date().toISOString(),
        };
        if (shouldSyncNextOcc) {
          updatePayload.next_occurrence_at = input.startsAt;
        }

        const { data: sessRow, error: sessErr } = await supabase
          .from("sessions")
          .update(updatePayload)
          .eq("id", sessionId)
          .select("*")
          .single();

        if (sessErr || !sessRow) {
          const msg = `세션 수정 오류: ${sessErr?.message ?? "권한이 없거나 세션을 찾을 수 없습니다."}`;
          showToast(msg, "error");
          return { ok: false, message: msg };
        }

        let privWarning = false;
        const ownerOfSession = Boolean(
          myHostProfile && existing && existing.hostId === myHostProfile.id
        );
        if (ownerOfSession) {
          const { error: privErr } = await supabase
            .from("session_private_info")
            .upsert({
              session_id: sessionId,
              openchat_url: input.openchatUrl,
              exact_meeting_note: input.exactMeetingNote,
            });
          if (privErr) {
            console.error(
              "[Back to Raw] session_private_info upsert error (updateSession):",
              privErr.message,
              privErr
            );
            privWarning = true;
          }
        }

        await refreshData();
        const mapped = mapSessionRow(
          sessRow,
          new Map([
            [
              sessRow.id,
              {
                openchat_url: ownerOfSession
                  ? input.openchatUrl
                  : existing?.openchatUrl ?? "",
                exact_meeting_note: ownerOfSession
                  ? input.exactMeetingNote
                  : existing?.exactMeetingNote ?? "",
                invite_code: existing?.memberInviteCode ?? "",
              },
            ],
          ])
        );
        if (privWarning) {
          const msg =
            "세션 기본 정보는 수정되었으나 오픈채팅·상세 집결 안내 저장에 실패했습니다. 다시 시도해 주세요.";
          showToast(msg, "error");
          return { ok: true, session: mapped, message: msg };
        }
        const msg = "세션 정보가 수정되었습니다.";
        showToast(msg, "volt");
        return { ok: true, session: mapped, message: msg };
      }

      if (!existing) {
        const msg = "수정할 세션을 찾을 수 없습니다.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      const updated: SessionItem = {
        ...existing,
        title: input.title,
        subtitle: input.subtitle,
        description: input.description,
        posterUrl: input.posterUrl,
        sportCategory: input.sportCategory,
        sessionType: input.sessionType,
        pillar: input.pillar,
        scheduleType: input.scheduleType,
        visibility: input.visibility ?? "public",
        approvalRequired: Boolean(input.approvalRequired),
        requireWaiver: input.requireWaiver ?? true,
        isPublicExplore: input.isPublicExplore ?? true,
        paymentLink: input.paymentLink?.trim() ?? "",
        recurrenceLabel: input.recurrenceLabel ?? "",
        cancelDeadlineHours: input.cancelDeadlineHours ?? 24,
        pricingType: input.pricingType,
        feePayer: "guest",
        priceKrw:
          input.pricingType === "free" || input.pricingType === "sponsor"
            ? 0
            : input.priceKrw,
        bankAccountNotice: input.bankAccountNotice,
        refundPolicy: input.refundPolicy,
        region: input.region,
        locationName: input.locationName,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        startsAt: input.startsAt,
        durationMin: input.durationMin,
        capacity: input.capacity,
        allowWaitlist: input.allowWaitlist,
        waiverText: input.waiverText,
        sportMeta: input.sportMeta,
        ticketTiers: input.ticketTiers ?? [],
        classDetails: input.classDetails ?? {},
        customQuestionLabel: input.customQuestionLabel ?? "",
        preQuestionOptions: (input.preQuestionOptions ?? [])
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 6),
        openchatUrl: input.openchatUrl,
        exactMeetingNote: input.exactMeetingNote,
      };
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) => (s.id === sessionId ? updated : s)),
      }));
      const msg = "세션 정보가 수정되었습니다.";
      showToast(msg, "volt");
      return { ok: true, session: updated, message: msg };
    },
    [
      state.sessions,
      state.occurrences,
      isLiveMode,
      authUserId,
      openAuthModal,
      myHostProfile,
      refreshData,
      showToast,
    ]
  );

  const cloneSession = useCallback(
    async (sessionId: string): Promise<SessionItem | null> => {
      const origin = state.sessions.find((s) => s.id === sessionId);
      if (!origin) return null;
      const nextDate = new Date(origin.startsAt);
      nextDate.setDate(nextDate.getDate() + 7);
      const nowMs = Date.now();
      while (nextDate.getTime() <= nowMs) {
        nextDate.setDate(nextDate.getDate() + 7);
      }

      const created = await createSession({
        title: origin.title,
        subtitle: origin.subtitle,
        description: origin.description,
        posterUrl: origin.posterUrl,
        sportCategory: origin.sportCategory,
        sessionType: origin.sessionType,
        pillar: origin.pillar,
        scheduleType: origin.scheduleType,
        visibility: origin.visibility,
        approvalRequired: origin.approvalRequired,
        requireWaiver: origin.requireWaiver ?? true,
        isPublicExplore: origin.isPublicExplore ?? true,
        paymentLink: origin.paymentLink ?? "",
        isSponsored: origin.isSponsored,
        recurrenceLabel: origin.recurrenceLabel,
        cancelDeadlineHours: origin.cancelDeadlineHours,
        pricingType: origin.pricingType,
        feePayer: "guest",
        priceKrw: origin.priceKrw,
        bankAccountNotice: origin.bankAccountNotice,
        refundPolicy: origin.refundPolicy,
        region: origin.region,
        locationName: origin.locationName,
        lat: origin.lat ?? null,
        lng: origin.lng ?? null,
        startsAt: nextDate.toISOString(),
        durationMin: origin.durationMin,
        capacity: origin.capacity,
        allowWaitlist: origin.allowWaitlist,
        waiverText: origin.waiverText,
        sportMeta: origin.sportMeta,
        ticketTiers: origin.ticketTiers ?? [],
        classDetails: origin.classDetails ?? {},
        customQuestionLabel: origin.customQuestionLabel,
        preQuestionOptions: origin.preQuestionOptions ?? [],
        autoAlimtalkSettings: origin.autoAlimtalkSettings ?? DEFAULT_AUTO_ALIMTALK_SETTINGS,
        openchatUrl: origin.openchatUrl,
        exactMeetingNote: origin.exactMeetingNote,
      });
      if (created) {
        const m = nextDate.getMonth() + 1;
        const d = nextDate.getDate();
        showToast(
          `다음 주(${m}/${d}) 동일 요일·시간으로 새 세션이 발행되었습니다!`,
          "volt"
        );
      }
      return created;
    },
    [state.sessions, createSession, showToast]
  );

  const deleteSession = useCallback(
    async (sessionId: string): Promise<{ ok: boolean; message: string }> => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          openAuthModal("세션을 삭제하려면 먼저 로그인해 주세요.");
          return { ok: false, message: "로그인이 필요합니다." };
        }
        const { data, error } = await supabase.rpc("delete_my_session", {
          p_session_id: sessionId,
        });
        if (error) {
          showToast(`세션 삭제 실패: ${error.message}`, "error");
          return { ok: false, message: error.message };
        }
        const res = data as { ok: boolean; message?: string } | null;
        if (!res?.ok) {
          const msg = res?.message || "세션을 삭제할 수 없습니다.";
          showToast(msg, "error");
          return { ok: false, message: msg };
        }
        await refreshData();
        const msg = res.message || "세션이 영구 삭제되었습니다.";
        showToast(msg, "dark");
        return { ok: true, message: msg };
      }

      const target = state.sessions.find((s) => s.id === sessionId);
      if (!target) {
        const msg = "삭제할 세션을 찾을 수 없습니다.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      if (!myHostProfile || target.hostId !== myHostProfile.id) {
        const msg = "본인이 개설한 세션만 삭제할 수 있습니다.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      const activeOthers = state.registrations.filter(
        (r) =>
          r.sessionId === sessionId &&
          r.userId !== currentUser.id &&
          r.status !== "cancelled" &&
          r.status !== "noshow"
      );
      if (activeOthers.length > 0) {
        const msg = `현재 ${activeOthers.length}명의 참여자가 등록되어 있어 바로 삭제할 수 없습니다. 참여자를 먼저 취소 처리한 뒤 다시 시도해 주세요.`;
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((s) => s.id !== sessionId),
        registrations: prev.registrations.filter((r) => r.sessionId !== sessionId),
        occurrences: prev.occurrences.filter((o) => o.sessionId !== sessionId),
        occurrenceCheckins: prev.occurrenceCheckins.filter(
          (c) => c.sessionId !== sessionId
        ),
        cohosts: prev.cohosts.filter((c) => c.sessionId !== sessionId),
      }));
      const msg = "세션이 영구 삭제되었습니다.";
      showToast(msg, "dark");
      return { ok: true, message: msg };
    },
    [
      isLiveMode,
      authUserId,
      openAuthModal,
      refreshData,
      showToast,
      state.sessions,
      state.registrations,
      myHostProfile,
      currentUser.id,
    ]
  );

  const updateSessionAnnouncement = useCallback(
    async (sessionId: string, announcement: string) => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase) return;
        const { error } = await supabase
          .from("sessions")
          .update({ host_announcement: announcement })
          .eq("id", sessionId);
        if (error) {
          showToast(error.message, "error");
          return;
        }
        await refreshData();
        showToast("참가자 전체 공지가 실시간 저장되었습니다.", "volt");
      }
    },
    [isLiveMode, refreshData, showToast]
  );

  const updateSessionAutoAlimtalkSettings = useCallback(
    async (sessionId: string, settings: AutoAlimtalkSettings): Promise<boolean> => {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId ? { ...s, autoAlimtalkSettings: settings } : s
        ),
      }));
      if (!isLiveMode) {
        showToast("자동 알림톡 발송 설정이 저장되었습니다.", "dark");
        return true;
      }
      const supabase = createClient();
      if (!supabase) return false;
      const { error } = await supabase
        .from("sessions")
        .update({ auto_alimtalk_settings: settings })
        .eq("id", sessionId);
      if (error) {
        showToast(`자동 알림톡 설정 저장 실패: ${error.message}`, "error");
        await refreshData();
        return false;
      }
      showToast("자동 알림톡 발송 설정이 저장되었습니다.", "dark");
      return true;
    },
    [isLiveMode, refreshData, showToast]
  );

  const createHostProfile = useCallback(
    async (
      input: CreateHostProfileInput
    ): Promise<{ ok: boolean; host?: HostProfile; message: string }> => {
      const cleanName = input.name.trim();
      const cleanHandle = normalizeHostHandle(input.handle);
      const cleanTagline = input.tagline.trim();
      const cleanBio = input.bio.trim();
      const cleanInsta = input.instagramHandle.trim().replace(/^@+/, "");
      const cleanBank = input.bankInfo.trim();
      const sports: SportCategory[] =
        input.primarySports.length > 0 ? input.primarySports : ["running"];
      const initials = extractHostInitials(cleanName);
      const coverUrl = input.coverUrl.trim() || "/posters/run-club.jpg";

      if (cleanName.length < 2) {
        const msg = "호스트 · 크루명을 2자 이상 입력해 주세요.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      if (cleanHandle.length < 3) {
        const msg = "전용 핸들은 영문 소문자·숫자·밑줄(_) 조합으로 3자 이상 입력해 주세요.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      if (RESERVED_HOST_HANDLES.has(cleanHandle)) {
        const msg = `'@${cleanHandle}'은(는) 시스템 예약어로 사용할 수 없습니다.`;
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      if (cleanTagline.length < 2) {
        const msg = "한 줄 슬로건을 입력해 주세요.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          openAuthModal("호스트 캘린더를 개설하려면 먼저 5초 로그인해 주세요.");
          return { ok: false, message: "로그인이 필요합니다." };
        }
        if (myHostProfile) {
          const msg = "이미 등록된 호스트 프로필이 있습니다.";
          showToast(msg, "dark");
          return { ok: true, host: myHostProfile, message: msg };
        }

        const { data: newHostRow, error: hostErr } = await supabase
          .from("hosts")
          .insert({
            owner_id: authUserId,
            handle: cleanHandle,
            name: cleanName,
            host_type: input.hostType,
            tagline: cleanTagline,
            bio: cleanBio || "함께 움직이며 살아있는 에너지를 만드는 Back to Raw 호스트입니다.",
            avatar_initials: initials,
            accent_color: "#111315",
            cover_url: coverUrl,
            instagram_handle: cleanInsta,
            primary_sports: sports,
            is_verified: false,
            is_founding_host: true,
            bank_info: cleanBank,
            default_payment_link: input.defaultPaymentLink?.trim() ?? "",
            home_region: input.homeRegion?.trim() ?? "",
            regular_schedule: input.regularSchedule?.trim() ?? "",
            pace_range: input.paceRange?.trim() ?? "",
            is_recruiting_members: input.isRecruitingMembers ?? true,
            member_join_question: input.memberJoinQuestion?.trim() ?? "",
            coach_credentials: (input.coachCredentials ?? [])
              .map((c) => c.trim())
              .filter(Boolean),
          })
          .select("*")
          .single();

        if (hostErr || !newHostRow) {
          const msg = hostErr?.message?.toLowerCase().includes("unique")
            ? `이미 사용 중인 핸들(@${cleanHandle})입니다. 다른 영문 핸들을 선택해 주세요.`
            : `호스트 등록 중 오류가 발생했습니다: ${hostErr?.message ?? "알 수 없는 오류"}`;
          showToast(msg, "error");
          return { ok: false, message: msg };
        }

        let crewChatWarn = false;
        if (input.crewChatUrl?.trim()) {
          const { error: hostPrivErr } = await supabase.from("host_private_info").upsert({
            host_id: newHostRow.id,
            crew_chat_url: input.crewChatUrl.trim(),
            updated_at: new Date().toISOString(),
          });
          if (hostPrivErr) {
            console.error(
              "[Back to Raw] host_private_info upsert error (createHostProfile):",
              hostPrivErr.message,
              hostPrivErr
            );
            crewChatWarn = true;
          }
        }

        const mapped = mapHostRow(newHostRow);
        await refreshData();
        const successMsg = crewChatWarn
          ? `/@${cleanHandle} 호스트 등록은 완료되었으나 크루 오픈채팅 링크 저장에 실패했습니다. 프로필 설정에서 다시 저장해 주세요.`
          : `축하합니다! /@${cleanHandle} 호스트 캘린더가 개설되었습니다. 이제 첫 세션을 열어보세요!`;
        showToast(successMsg, crewChatWarn ? "error" : "volt");
        return { ok: true, host: mapped, message: successMsg };
      }

      // Demo fallback
      if (
        state.hosts.some((h) => h.handle.toLowerCase() === cleanHandle)
      ) {
        const msg = `이미 사용 중인 핸들(@${cleanHandle})입니다.`;
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      const demoHost: HostProfile = {
        id: `host-${Date.now()}`,
        ownerId: currentUser.id,
        handle: cleanHandle,
        name: cleanName,
        hostType: input.hostType,
        tagline: cleanTagline,
        bio: cleanBio || "함께 움직이며 살아있는 에너지를 만드는 Back to Raw 호스트입니다.",
        avatarInitials: initials,
        accentColor: "#111315",
        coverUrl,
        instagramHandle: cleanInsta,
        primarySports: sports,
        isVerified: false,
        isFoundingHost: true,
        followerCount: 0,
        totalSessionsHosted: 0,
        avgAttendanceRate: 100,
        bankInfo: cleanBank,
        homeRegion: input.homeRegion?.trim() ?? "",
        regularSchedule: input.regularSchedule?.trim() ?? "",
        paceRange: input.paceRange?.trim() ?? "",
        isRecruitingMembers: input.isRecruitingMembers ?? true,
        memberJoinQuestion: input.memberJoinQuestion?.trim() ?? "",
        memberCount: 0,
        coachCredentials: (input.coachCredentials ?? [])
          .map((c) => c.trim())
          .filter(Boolean),
      };
      setState((prev) => ({
        ...prev,
        hosts: [demoHost, ...prev.hosts],
        crewChatUrls: input.crewChatUrl?.trim()
          ? { ...prev.crewChatUrls, [demoHost.id]: input.crewChatUrl.trim() }
          : prev.crewChatUrls,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, ownedHostId: demoHost.id } : u
        ),
      }));
      const successMsg = `축하합니다! /@${cleanHandle} 호스트 캘린더가 개설되었습니다.`;
      showToast(successMsg, "volt");
      return { ok: true, host: demoHost, message: successMsg };
    },
    [
      isLiveMode,
      authUserId,
      myHostProfile,
      openAuthModal,
      refreshData,
      showToast,
      state.hosts,
      currentUser.id,
    ]
  );

  const updateHostProfile = useCallback(
    async (
      patch: Partial<HostProfile> & { crewChatUrl?: string }
    ): Promise<{ ok: boolean; message: string }> => {
      if (!myHostProfile) {
        return { ok: false, message: "호스트 프로필이 없습니다." };
      }
      const nextHandle =
        patch.handle !== undefined
          ? normalizeHostHandle(patch.handle)
          : myHostProfile.handle;
      if (nextHandle.length < 3) {
        const msg = "전용 핸들은 영문 소문자·숫자·밑줄(_) 조합으로 3자 이상 입력해 주세요.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      if (RESERVED_HOST_HANDLES.has(nextHandle)) {
        const msg = `'@${nextHandle}'은(는) 시스템 예약어로 사용할 수 없습니다.`;
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      const nextName =
        patch.name !== undefined ? patch.name.trim() || myHostProfile.name : myHostProfile.name;
      const nextInitials =
        patch.avatarInitials !== undefined
          ? patch.avatarInitials
          : patch.name !== undefined
            ? extractHostInitials(nextName)
            : undefined;
      const nextInsta =
        patch.instagramHandle !== undefined
          ? patch.instagramHandle.trim().replace(/^@+/, "")
          : undefined;

      if (!isLiveMode) {
        setState((prev) => ({
          ...prev,
          hosts: prev.hosts.map((h) =>
            h.id === myHostProfile.id
              ? {
                  ...h,
                  ...patch,
                  name: nextName,
                  handle: nextHandle,
                  avatarInitials: nextInitials ?? h.avatarInitials,
                  instagramHandle: nextInsta ?? h.instagramHandle,
                }
              : h
          ),
          crewChatUrls:
            patch.crewChatUrl !== undefined
              ? { ...prev.crewChatUrls, [myHostProfile.id]: patch.crewChatUrl.trim() }
              : prev.crewChatUrls,
        }));
        const msg = "호스트 링크인바이오 프로필이 저장되었습니다.";
        showToast(msg, "volt");
        return { ok: true, message: msg };
      }

      const supabase = createClient();
      if (!supabase) {
        return { ok: false, message: "Supabase 클라이언트를 초기화할 수 없습니다." };
      }
      const dbPatch: Record<string, unknown> = {};
      if (patch.name !== undefined) dbPatch.name = nextName;
      if (patch.handle !== undefined) dbPatch.handle = nextHandle;
      if (patch.hostType !== undefined) dbPatch.host_type = patch.hostType;
      if (patch.tagline !== undefined) dbPatch.tagline = patch.tagline.trim();
      if (patch.bio !== undefined) dbPatch.bio = patch.bio.trim();
      if (nextInsta !== undefined) dbPatch.instagram_handle = nextInsta;
      if (patch.bankInfo !== undefined) dbPatch.bank_info = patch.bankInfo.trim();
      if (patch.defaultPayoutAccount !== undefined) {
        const trimmedPayout = patch.defaultPayoutAccount.trim();
        dbPatch.default_payout_account = trimmedPayout;
        if (patch.bankInfo === undefined) {
          dbPatch.bank_info = trimmedPayout;
        }
      }
      if (patch.defaultOpenchatUrl !== undefined) {
        dbPatch.default_openchat_url = patch.defaultOpenchatUrl.trim();
      }
      if (patch.avatarUrl !== undefined) {
        dbPatch.avatar_url = patch.avatarUrl.trim();
      }
      if (patch.defaultCohosts !== undefined) {
        dbPatch.default_cohosts = patch.defaultCohosts;
      }
      if (patch.defaultPaymentLink !== undefined) {
        dbPatch.default_payment_link = patch.defaultPaymentLink.trim();
      }
      if (patch.primarySports !== undefined) dbPatch.primary_sports = patch.primarySports;
      if (patch.coverUrl !== undefined) dbPatch.cover_url = patch.coverUrl;
      if (nextInitials !== undefined) dbPatch.avatar_initials = nextInitials;
      if (patch.homeRegion !== undefined) dbPatch.home_region = patch.homeRegion.trim();
      if (patch.regularSchedule !== undefined)
        dbPatch.regular_schedule = patch.regularSchedule.trim();
      if (patch.paceRange !== undefined) dbPatch.pace_range = patch.paceRange.trim();
      if (patch.isRecruitingMembers !== undefined)
        dbPatch.is_recruiting_members = patch.isRecruitingMembers;
      if (patch.memberJoinQuestion !== undefined)
        dbPatch.member_join_question = patch.memberJoinQuestion.trim();
      if (patch.coachCredentials !== undefined)
        dbPatch.coach_credentials = patch.coachCredentials
          .map((c) => c.trim())
          .filter(Boolean);

      const { error } = await supabase
        .from("hosts")
        .update(dbPatch)
        .eq("id", myHostProfile.id);

      if (error) {
        const msg = error.message.toLowerCase().includes("unique")
          ? "이미 사용 중인 핸들입니다. 다른 영문 핸들을 입력해 주세요."
          : error.message;
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      if (patch.crewChatUrl !== undefined) {
        const { error: hostPrivErr } = await supabase.from("host_private_info").upsert({
          host_id: myHostProfile.id,
          crew_chat_url: patch.crewChatUrl.trim(),
          updated_at: new Date().toISOString(),
        });
        if (hostPrivErr) {
          console.error(
            "[Back to Raw] host_private_info upsert error (updateHostProfile):",
            hostPrivErr.message,
            hostPrivErr
          );
          const msg = `프로필은 저장되었으나 크루 오픈채팅 링크 저장에 실패했습니다: ${hostPrivErr.message}`;
          showToast(msg, "error");
          await refreshData();
          return { ok: false, message: msg };
        }
      }

      await refreshData();
      const msg = "호스트 링크인바이오 프로필이 저장되었습니다.";
      showToast(msg, "volt");
      return { ok: true, message: msg };
    },
    [myHostProfile, isLiveMode, refreshData, showToast]
  );

  // ============================================================
  // CREW OS v1: MEMBERSHIP, REVIEW, LEAVE & MONTHLY ATTENDANCE STATS
  // ============================================================
  const applyToCrew = useCallback(
    async (
      hostId: string,
      joinAnswer = "",
      emergencyContact = ""
    ): Promise<{ ok: boolean; message: string }> => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          openAuthModal("크루 정회원 가입을 신청하려면 5초 로그인해 주세요.");
          return { ok: false, message: "로그인이 필요합니다." };
        }
        const { data, error } = await supabase.rpc("apply_to_crew", {
          p_host_id: hostId,
          p_join_answer: joinAnswer.trim(),
          p_emergency_contact: emergencyContact.trim(),
        });
        if (error || !data?.ok) {
          const msg = error?.message || data?.message || "크루 가입 신청에 실패했습니다.";
          showToast(msg, "error");
          return { ok: false, message: msg };
        }
        await refreshData();
        const msg =
          data.message || "크루 가입 신청이 접수되었습니다. 크루장 승인 후 정회원이 됩니다.";
        showToast(msg, "volt");
        return { ok: true, message: msg };
      }

      // Demo fallback
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const exists = prev.crewMembers.find(
          (m) => m.hostId === hostId && m.userId === currentUser.id
        );
        if (exists) {
          return {
            ...prev,
            crewMembers: prev.crewMembers.map((m) =>
              m.id === exists.id
                ? {
                    ...m,
                    status: "pending",
                    joinAnswer: joinAnswer.trim(),
                    emergencyContact: emergencyContact.trim() || currentUser.emergencyContact,
                    updatedAt: nowIso,
                  }
                : m
            ),
          };
        }
        const newMember: CrewMember = {
          id: `cm-${Date.now()}`,
          hostId,
          userId: currentUser.id,
          memberName: currentUser.displayName,
          memberInitials: currentUser.avatarInitials,
          status: "pending",
          role: "member",
          cohortLabel: "",
          joinAnswer: joinAnswer.trim(),
          emergencyContact: emergencyContact.trim() || currentUser.emergencyContact,
          adminMemo: "",
          joinedAt: null,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        return { ...prev, crewMembers: [newMember, ...prev.crewMembers] };
      });
      const msg = "크루 가입 신청이 접수되었습니다.";
      showToast(msg, "volt");
      return { ok: true, message: msg };
    },
    [isLiveMode, authUserId, openAuthModal, refreshData, showToast, currentUser]
  );

  const reviewCrewMember = useCallback(
    async (
      memberId: string,
      patch: ReviewCrewMemberPatch
    ): Promise<{ ok: boolean; message: string }> => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          return { ok: false, message: "로그인이 필요합니다." };
        }

        if (patch.status === "active" && patch.sessionId) {
          const { data, error } = await supabase.rpc(
            "approve_crew_member_for_session",
            {
              p_member_id: memberId,
              p_session_id: patch.sessionId,
            }
          );
          if (error || !data?.ok) {
            const msg =
              error?.message ||
              data?.message ||
              "정회원 승인 및 세션 등록에 실패했습니다.";
            showToast(msg, "error");
            return { ok: false, message: msg };
          }
          const regId = data.registration_id as string | null | undefined;
          const regStatus = data.registration_status as string | null | undefined;
          if (
            regId &&
            (regStatus === "confirmed" || regStatus === "pending_payment")
          ) {
            void fetch("/api/notifications/send", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                eventType:
                  regStatus === "confirmed"
                    ? "registration_confirmed"
                    : "registration_pending",
                registrationId: regId,
                sessionId: patch.sessionId,
              }),
            }).catch(() => {});
          }
          await refreshData();
          const msg =
            data.message || "정회원 승인 및 세션 참여가 확정되었습니다.";
          showToast(msg, "volt");
          return { ok: true, message: msg };
        }

        const { data, error } = await supabase.rpc("review_crew_member", {
          p_member_id: memberId,
          p_status: patch.status,
          p_role: patch.role ?? null,
          p_cohort_label: patch.cohortLabel ?? null,
          p_admin_memo: patch.adminMemo ?? null,
        });
        if (error || !data?.ok) {
          const msg = error?.message || data?.message || "멤버 정보 갱신에 실패했습니다.";
          showToast(msg, "error");
          return { ok: false, message: msg };
        }
        await refreshData();
        const msg = data.message || "크루 멤버 정보가 저장되었습니다.";
        showToast(msg, patch.status === "active" ? "volt" : "dark");
        return { ok: true, message: msg };
      }

      // Demo fallback
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const target = prev.crewMembers.find((m) => m.id === memberId);
        if (!target) return prev;
        const nextMembers = prev.crewMembers.map((m) =>
          m.id === memberId
            ? {
                ...m,
                status: patch.status,
                role: patch.role ?? m.role,
                cohortLabel: patch.cohortLabel ?? m.cohortLabel,
                adminMemo: patch.adminMemo ?? m.adminMemo,
                joinedAt: patch.status === "active" && !m.joinedAt ? nowIso : m.joinedAt,
                updatedAt: nowIso,
              }
            : m
        );
        const activeCount = nextMembers.filter(
          (m) => m.hostId === target.hostId && m.status === "active"
        ).length;

        let nextRegistrations = prev.registrations;
        if (patch.status === "active" && patch.sessionId) {
          const sess = prev.sessions.find((s) => s.id === patch.sessionId);
          const alreadyRegistered = prev.registrations.some(
            (r) =>
              r.sessionId === patch.sessionId &&
              r.userId === target.userId &&
              r.status !== "cancelled"
          );
          if (sess && !alreadyRegistered) {
            const isPaid =
              (sess.pricingType === "paid" || sess.pricingType === "deposit") &&
              sess.priceKrw > 0;
            const regStatus: RegistrationStatus = isPaid
              ? "pending_payment"
              : "confirmed";
            const newReg: RegistrationItem = {
              id: `reg-crew-${Date.now()}`,
              sessionId: sess.id,
              userId: target.userId,
              applicantName: target.memberName,
              applicantInitials: target.memberInitials,
              applicantAttendanceRate: 100,
              applicantNoshowCount: 0,
              status: regStatus,
              selectedOption: "일반 참여",
              emergencyContact: target.emergencyContact || "미입력",
              waiverAgreedAt: nowIso,
              refType: "direct",
              checkinCode: generateCheckinCode(),
              feeRatePct: 0,
              platformFeeKrw: 0,
              paymentMethod: isPaid ? "bank_transfer" : "none",
              createdAt: nowIso,
            };
            nextRegistrations = [newReg, ...prev.registrations];
          }
        }

        return {
          ...prev,
          crewMembers: nextMembers,
          registrations: nextRegistrations,
          hosts: prev.hosts.map((h) =>
            h.id === target.hostId ? { ...h, memberCount: activeCount } : h
          ),
        };
      });
      const msg =
        patch.status === "active" && patch.sessionId
          ? "정회원 승인 및 세션 참여가 확정되었습니다."
          : "크루 멤버 정보가 저장되었습니다.";
      showToast(msg, patch.status === "active" ? "volt" : "dark");
      return { ok: true, message: msg };
    },
    [isLiveMode, authUserId, refreshData, showToast]
  );

  const leaveCrew = useCallback(
    async (hostId: string): Promise<{ ok: boolean; message: string }> => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          return { ok: false, message: "로그인이 필요합니다." };
        }
        const { data, error } = await supabase.rpc("leave_crew", {
          p_host_id: hostId,
        });
        if (error || !data?.ok) {
          const msg = error?.message || data?.message || "크루 탈퇴 처리에 실패했습니다.";
          showToast(msg, "error");
          return { ok: false, message: msg };
        }
        await refreshData();
        const msg = data.message || "크루에서 탈퇴했습니다.";
        showToast(msg, "dark");
        return { ok: true, message: msg };
      }

      setState((prev) => {
        const nextMembers = prev.crewMembers.map((m) =>
          m.hostId === hostId && m.userId === currentUser.id
            ? { ...m, status: "inactive" as CrewMemberStatus, updatedAt: new Date().toISOString() }
            : m
        );
        const activeCount = nextMembers.filter(
          (m) => m.hostId === hostId && m.status === "active"
        ).length;
        return {
          ...prev,
          crewMembers: nextMembers,
          hosts: prev.hosts.map((h) =>
            h.id === hostId ? { ...h, memberCount: activeCount } : h
          ),
        };
      });
      const msg = "크루에서 탈퇴했습니다.";
      showToast(msg, "dark");
      return { ok: true, message: msg };
    },
    [isLiveMode, authUserId, refreshData, showToast, currentUser.id]
  );

  const getCrewMemberStats = useCallback(
    (hostId: string, userId: string): CrewMemberAttendanceStats => {
      const currentYm = getKstYearMonth(new Date().toISOString());
      const hostSessionMap = new Map<string, SessionItem>();
      for (const s of state.sessions) {
        if (s.hostId === hostId) hostSessionMap.set(s.id, s);
      }
      if (hostSessionMap.size === 0) {
        return {
          thisMonthAttended: 0,
          totalAttended: 0,
          totalNoshow: 0,
          lastAttendedAt: null,
        };
      }

      const occMap = new Map<string, SessionOccurrenceItem>();
      for (const o of state.occurrences) {
        if (hostSessionMap.has(o.sessionId)) occMap.set(o.id, o);
      }

      let thisMonthAttended = 0;
      let totalAttended = 0;
      let totalNoshow = 0;
      let lastAttendedAt: string | null = null;

      const recordAttended = (iso: string) => {
        totalAttended += 1;
        if (getKstYearMonth(iso) === currentYm) {
          thisMonthAttended += 1;
        }
        if (!lastAttendedAt || iso > lastAttendedAt) {
          lastAttendedAt = iso;
        }
      };

      for (const reg of state.registrations) {
        if (reg.userId !== userId) continue;
        const sess = hostSessionMap.get(reg.sessionId);
        if (!sess) continue;
        if (reg.status === "attended") {
          recordAttended(sess.startsAt);
        } else if (reg.status === "noshow") {
          totalNoshow += 1;
        }
      }

      for (const chk of state.occurrenceCheckins) {
        if (chk.userId !== userId) continue;
        const sess = hostSessionMap.get(chk.sessionId);
        if (!sess) continue;
        if (chk.status === "present") {
          const occ = occMap.get(chk.occurrenceId);
          recordAttended(occ?.startsAt ?? sess.startsAt);
        } else if (chk.status === "noshow") {
          totalNoshow += 1;
        }
      }

      return {
        thisMonthAttended,
        totalAttended,
        totalNoshow,
        lastAttendedAt,
      };
    },
    [state.sessions, state.occurrences, state.registrations, state.occurrenceCheckins]
  );

  const saveCoachNote = useCallback(
    async (
      registrationId: string,
      coachNote: string,
      coachVideoUrl = ""
    ): Promise<{ ok: boolean; message: string }> => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          return { ok: false, message: "로그인이 필요합니다." };
        }
        const { data, error } = await supabase.rpc("save_coach_note", {
          p_registration_id: registrationId,
          p_coach_note: coachNote.trim(),
          p_coach_video_url: coachVideoUrl.trim(),
        });
        if (error || !data?.ok) {
          const msg = error?.message || data?.message || "코칭 노트 저장에 실패했습니다.";
          showToast(msg, "error");
          return { ok: false, message: msg };
        }
        await refreshData();
        const msg =
          data.message || "1:1 코칭 노트가 저장되어 수강생의 내 일정 화면에 반영되었습니다.";
        showToast(msg, "volt");
        return { ok: true, message: msg };
      }

      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        registrations: prev.registrations.map((r) =>
          r.id === registrationId
            ? {
                ...r,
                coachNote: coachNote.trim(),
                coachVideoUrl: coachVideoUrl.trim(),
                coachNoteUpdatedAt: nowIso,
              }
            : r
        ),
      }));
      const msg = "1:1 코칭 노트가 저장되었습니다.";
      showToast(msg, "volt");
      return { ok: true, message: msg };
    },
    [isLiveMode, authUserId, refreshData, showToast]
  );

  const addReview = useCallback(
    async (sessionId: string, hostId: string, rating: number, content: string) => {
      if (!content.trim()) return;
      if (!isLiveMode) {
        const verified = state.registrations.some(
          (r) =>
            r.userId === currentUser.id &&
            r.status === "attended" &&
            r.sessionId === sessionId
        );
        const newRev: ReviewItem = {
          id: `rev-${Date.now()}`,
          sessionId,
          hostId,
          userId: currentUser.id,
          authorName: currentUser.displayName,
          rating,
          content: content.trim(),
          isVerifiedAttendance: verified,
          createdAt: new Date().toISOString(),
        };
        setState((prev) => ({ ...prev, reviews: [newRev, ...prev.reviews] }));
        showToast(
          verified ? "참여 인증 후기가 등록되었습니다!" : "소중한 후기가 등록되었습니다!",
          "volt"
        );
        return;
      }

      const supabase = createClient();
      if (!supabase || !authUserId) {
        openAuthModal("후기를 남기려면 먼저 로그인해 주세요.");
        return;
      }
      const { data, error } = await supabase.rpc("submit_session_review", {
        p_session_id: sessionId,
        p_host_id: hostId,
        p_rating: rating,
        p_content: content.trim(),
      });
      if (error || !data?.ok) {
        showToast(
          error?.message || data?.message || "후기 등록에 실패했습니다.",
          "error"
        );
        return;
      }
      await refreshData();
      showToast(
        data.message || "소중한 후기가 호스트 프로필에 등록되었습니다!",
        "volt"
      );
    },
    [
      isLiveMode,
      authUserId,
      openAuthModal,
      currentUser,
      refreshData,
      showToast,
      state.registrations,
    ]
  );

  // ============================================================
  // NEW v2.1 RPCs: OCCURRENCES, MATRIX CHECK-IN, CO-HOSTS, FLASH
  // ============================================================
  const addOccurrence = useCallback(
    async (
      sessionId: string,
      title: string,
      startsAt: string,
      locationNote = ""
    ): Promise<boolean> => {
      const supabase = createClient();
      if (!supabase || !authUserId) return false;
      const { data, error } = await supabase.rpc("add_session_occurrence", {
        p_session_id: sessionId,
        p_title: title,
        p_starts_at: startsAt,
        p_location_note: locationNote,
      });
      if (error || !data?.ok) {
        showToast(error?.message || data?.message || "회차 추가 실패", "error");
        return false;
      }
      await refreshData();
      showToast(`${data.week_number}주차 일정이 추가되었습니다!`, "volt");
      return true;
    },
    [authUserId, refreshData, showToast]
  );

  const toggleOccurrenceCheckin = useCallback(
    async (
      occurrenceId: string,
      registrationId: string,
      status: OccurrenceCheckinStatus | "clear"
    ): Promise<boolean> => {
      const supabase = createClient();
      if (!supabase || !authUserId) return false;
      const { data, error } = await supabase.rpc("toggle_occurrence_checkin", {
        p_occurrence_id: occurrenceId,
        p_registration_id: registrationId,
        p_status: status,
      });
      if (error || !data?.ok) {
        showToast(error?.message || data?.message || "출석 체크 실패", "error");
        return false;
      }
      await refreshData();
      const label =
        status === "present"
          ? "출석(✓) 기록 완료"
          : status === "absent"
            ? "사전 결석 기록 (노쇼 패널티 없음)"
            : status === "noshow"
              ? "무단 노쇼(✕) 기록"
              : "출석 체크 초기화";
      showToast(label, status === "present" ? "volt" : "dark");
      return true;
    },
    [authUserId, refreshData, showToast]
  );

  const createCohostInvite = useCallback(
    async (
      sessionId: string,
      role: CohostRole,
      invitedLabel: string
    ): Promise<{ ok: boolean; inviteToken?: string; message?: string }> => {
      const supabase = createClient();
      if (!supabase || !authUserId) {
        return { ok: false, message: "로그인이 필요합니다." };
      }
      const { data, error } = await supabase.rpc("create_cohost_invite", {
        p_session_id: sessionId,
        p_role: role,
        p_invited_label: invitedLabel,
      });
      if (error || !data?.ok) {
        const msg = error?.message || data?.message || "초대 링크 생성 실패";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      await refreshData();
      showToast("공동 운영진 1회용 초대 링크가 생성되었습니다!", "volt");
      return { ok: true, inviteToken: data.invite_token };
    },
    [authUserId, refreshData, showToast]
  );

  const revokeCohost = useCallback(
    async (cohostId: string): Promise<boolean> => {
      const supabase = createClient();
      if (!supabase || !authUserId) return false;
      const { data, error } = await supabase.rpc("revoke_cohost", {
        p_cohost_id: cohostId,
      });
      if (error || !data?.ok) {
        showToast(error?.message || data?.message || "권한 해제 실패", "error");
        return false;
      }
      await refreshData();
      showToast("공동 운영진 권한이 해제되었습니다.", "dark");
      return true;
    },
    [authUserId, refreshData, showToast]
  );

  const createFlashEvent = useCallback(
    async (
      input: CreateFlashEventInput
    ): Promise<{ ok: boolean; slug?: string; sessionId?: string; message?: string }> => {
      const supabase = createClient();
      if (!supabase || !authUserId) {
        openAuthModal("번개 모임을 개설하려면 로그인해 주세요.");
        return { ok: false, message: "로그인이 필요합니다." };
      }
      const { data, error } = await supabase.rpc("create_flash_event", {
        p_parent_session_id: input.parentSessionId,
        p_title: input.title,
        p_subtitle: input.subtitle ?? "",
        p_description: input.description ?? "",
        p_location_name: input.locationName,
        p_starts_at: input.startsAt,
        p_duration_min: input.durationMin,
        p_capacity: input.capacity,
        p_visibility: input.visibility,
        p_openchat_url: input.openchatUrl ?? "",
      });
      if (error || !data?.ok) {
        const msg = error?.message || data?.message || "번개 개설 실패";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      await refreshData();
      showToast("⚡ 번개 모임이 즉시 개설되었습니다!", "volt");
      return { ok: true, slug: data.slug, sessionId: data.session_id };
    },
    [authUserId, openAuthModal, refreshData, showToast]
  );

  const saveHostPayoutAccount = useCallback(
    async (input: {
      bankName: string;
      accountNumber: string;
      accountHolder: string;
      taxType: HostPayoutTaxType;
      payoutMemo?: string;
    }): Promise<{ ok: boolean; message: string }> => {
      if (!myHostProfile) {
        const msg = "먼저 호스트 프로필을 등록해 주세요.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
      const bankName = input.bankName.trim();
      const accountNumber = input.accountNumber.trim();
      const accountHolder = input.accountHolder.trim();
      const payoutMemo = input.payoutMemo?.trim() ?? "";

      if (!bankName || !accountNumber || !accountHolder) {
        const msg = "은행명, 계좌번호, 예금주를 모두 입력해 주세요.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      const nowIso = new Date().toISOString();
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          openAuthModal("정산 계좌를 저장하려면 로그인해 주세요.");
          return { ok: false, message: "로그인이 필요합니다." };
        }
        const { error } = await supabase.from("host_payout_accounts").upsert({
          host_id: myHostProfile.id,
          bank_name: bankName,
          account_number: accountNumber,
          account_holder: accountHolder,
          tax_type: input.taxType,
          payout_memo: payoutMemo,
          updated_at: nowIso,
        });
        if (error) {
          console.error("[Back to Raw] host_payout_accounts upsert error:", error.message, error);
          const msg = `정산 계좌 저장 실패: ${error.message}`;
          showToast(msg, "error");
          return { ok: false, message: msg };
        }
        await refreshData();
        const msg = "정산 계좌가 호스트 전용 보안 테이블에 안전하게 저장되었습니다.";
        showToast(msg, "volt");
        return { ok: true, message: msg };
      }

      setState((prev) => ({
        ...prev,
        hostPayoutAccount: {
          hostId: myHostProfile.id,
          bankName,
          accountNumber,
          accountHolder,
          taxType: input.taxType,
          payoutMemo,
          updatedAt: nowIso,
        },
      }));
      const msg = "정산 계좌가 저장되었습니다.";
      showToast(msg, "volt");
      return { ok: true, message: msg };
    },
    [myHostProfile, isLiveMode, authUserId, openAuthModal, refreshData, showToast]
  );

  const sendSessionReminder = useCallback(
    async (
      sessionId: string
    ): Promise<{ ok: boolean; message: string; sentCount?: number; skippedNoKey?: number }> => {
      if (!isLiveMode) {
        const msg = "데모 모드에서는 리마인더 발송을 시뮬레이션합니다.";
        showToast(msg, "dark");
        return { ok: true, message: msg, sentCount: 0, skippedNoKey: 0 };
      }
      try {
        const res = await fetch("/api/notifications/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventType: "dday_reminder", sessionId }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          message?: string;
          sentCount?: number;
          skippedNoKey?: number;
        };
        if (!res.ok || !json.ok) {
          const msg = json.message || "D-Day 리마인더 발송에 실패했습니다.";
          showToast(msg, "error");
          return { ok: false, message: msg };
        }
        const msg = json.message || "D-Day 리마인더를 발송했습니다.";
        showToast(msg, (json.sentCount ?? 0) > 0 ? "volt" : "dark");
        return {
          ok: true,
          message: msg,
          sentCount: json.sentCount,
          skippedNoKey: json.skippedNoKey,
        };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "리마인더 발송 중 네트워크 오류가 발생했습니다.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }
    },
    [isLiveMode, showToast]
  );

  const resetDemoData = useCallback(() => {
    if (isLiveMode) {
      void refreshData();
      showToast("최신 서버 데이터를 다시 불러왔습니다.", "dark");
      return;
    }
    window.localStorage.removeItem(STORAGE_KEY);
    setState(defaultDemoState);
  }, [isLiveMode, refreshData, showToast]);

  return (
    <AppContext.Provider
      value={{
        hydrated,
        loadingLive,
        isLiveMode,
        isAuthenticated,
        authModalOpen,
        authModalReason,
        authModalNextPath,
        openAuthModal,
        closeAuthModal,
        currentUser,
        users: state.users,
        hosts: state.hosts,
        sessions: state.sessions,
        occurrences: state.occurrences,
        occurrenceCheckins: state.occurrenceCheckins,
        cohosts: state.cohosts,
        registrations: state.registrations,
        reviews: state.reviews,
        followedHostIds,
        crewMembers: state.crewMembers,
        crewChatUrls: state.crewChatUrls,
        hostPayoutAccount: state.hostPayoutAccount,
        sessionPhotos: state.sessionPhotos,
        myHostProfile,
        coHostedSessions,
        toast,
        showToast,
        switchUser,
        quickSignIn,
        signInWithPassword,
        signUpWithPassword,
        signInWithMagicLink,
        resendSignupEmail,
        requestPasswordReset,
        updatePassword,
        signInWithOAuth,
        updateMyProfile,
        signOut,
        uploadPoster,
        uploadHostAvatar,
        uploadSessionPhoto,
        deleteSessionPhoto,
        getPhotosBySessionId,
        fetchSessionAttendees,
        refreshData,
        toggleFollowHost,
        getHostById,
        getHostByHandle,
        getSessionBySlug,
        getSessionById,
        getOccurrencesBySessionId,
        getCheckinsBySessionId,
        getCohostsBySessionId,
        getFlashEventsByParentId,
        isSessionOwner,
        canManageSession,
        canStaffSession,
        getWaitlistPosition,
        getSessionCounts,
        applyToSession,
        cancelMyRegistration,
        updateRegistrationStatus,
        createHostProfile,
        createSession,
        updateSession,
        cloneSession,
        deleteSession,
        updateSessionAnnouncement,
        updateSessionAutoAlimtalkSettings,
        updateHostProfile,
        applyToCrew,
        reviewCrewMember,
        leaveCrew,
        getCrewMemberStats,
        saveCoachNote,
        saveHostPayoutAccount,
        sendSessionReminder,
        addReview,
        addOccurrence,
        toggleOccurrenceCheckin,
        createCohostInvite,
        revokeCohost,
        createFlashEvent,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
