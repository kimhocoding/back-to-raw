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
  HostProfile,
  RegistrationItem,
  RegistrationStatus,
  ReviewItem,
  SessionItem,
  SportCategory,
  SportMeta,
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
import { generateCheckinCode, slugifyTitle } from "./format";
import { createClient, isSupabaseConfigured } from "./supabase/client";

const STORAGE_KEY = "back_to_raw_os_state_v2";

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
  registrations: RegistrationItem[];
  reviews: ReviewItem[];
  follows: Record<string, string[]>;
}

export interface CreateSessionInput {
  title: string;
  subtitle: string;
  description: string;
  posterUrl: string;
  sportCategory: SessionItem["sportCategory"];
  sessionType: SessionItem["sessionType"];
  pricingType: SessionItem["pricingType"];
  priceKrw: number;
  bankAccountNotice: string;
  refundPolicy: string;
  region: string;
  locationName: string;
  startsAt: string;
  durationMin: number;
  capacity: number;
  allowWaitlist: boolean;
  waiverText: string;
  sportMeta: SessionItem["sportMeta"];
  customQuestionLabel?: string;
  openchatUrl: string;
  exactMeetingNote: string;
}

interface ApplySessionInput {
  sessionId: string;
  selectedOption: string;
  customAnswer?: string;
  emergencyContact: string;
  refType: AttributionRef;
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
}

interface AppContextValue {
  hydrated: boolean;
  loadingLive: boolean;
  isLiveMode: boolean;
  isAuthenticated: boolean;
  authModalOpen: boolean;
  authModalReason: string;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  currentUser: UserProfile;
  users: UserProfile[];
  hosts: HostProfile[];
  sessions: SessionItem[];
  registrations: RegistrationItem[];
  reviews: ReviewItem[];
  followedHostIds: string[];
  myHostProfile: HostProfile | undefined;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage["tone"]) => void;
  switchUser: (userId: string) => void;
  quickSignIn: (name: string, email: string, emergencyContact: string) => void;
  signInWithPassword: (email: string, password: string) => Promise<AuthResult>;
  signUpWithPassword: (
    name: string,
    email: string,
    password: string,
    emergencyContact: string
  ) => Promise<AuthResult>;
  signInWithMagicLink: (email: string) => Promise<AuthResult>;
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
  refreshData: () => Promise<void>;
  toggleFollowHost: (hostId: string) => Promise<void>;
  getHostById: (hostId: string) => HostProfile | undefined;
  getHostByHandle: (handle: string) => HostProfile | undefined;
  getSessionBySlug: (slug: string) => SessionItem | undefined;
  getSessionById: (id: string) => SessionItem | undefined;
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
  createSession: (input: CreateSessionInput) => Promise<SessionItem | null>;
  cloneSession: (sessionId: string) => Promise<SessionItem | null>;
  updateSessionAnnouncement: (sessionId: string, announcement: string) => Promise<void>;
  updateHostProfile: (patch: Partial<HostProfile>) => Promise<void>;
  addReview: (
    sessionId: string,
    hostId: string,
    rating: number,
    content: string
  ) => Promise<void>;
  resetDemoData: () => void;
}

const defaultDemoState: PersistedState = {
  currentUserId: SEED_USERS[0].id,
  users: SEED_USERS,
  hosts: SEED_HOSTS,
  sessions: SEED_SESSIONS,
  registrations: SEED_REGISTRATIONS,
  reviews: SEED_REVIEWS,
  follows: SEED_FOLLOWS,
};

const emptyLiveState: PersistedState = {
  currentUserId: GUEST_USER.id,
  users: [],
  hosts: [],
  sessions: [],
  registrations: [],
  reviews: [],
  follows: {},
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
    accentColor: row.accent_color ?? "#131517",
    coverUrl: row.cover_url ?? "/posters/run-club.jpg",
    instagramHandle: row.instagram_handle ?? "",
    primarySports: (row.primary_sports ?? []) as SportCategory[],
    isVerified: Boolean(row.is_verified),
    isFoundingHost: Boolean(row.is_founding_host),
    bankInfo: row.bank_info ?? "",
    totalSessionsHosted: Number(row.total_sessions_hosted ?? 0),
    avgAttendanceRate: Number(row.avg_attendance_rate ?? 100),
    followerCount: Number(row.follower_count ?? 0),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapSessionRow(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  row: any,
  privateMap: Map<string, { openchat_url: string; exact_meeting_note: string }>
): SessionItem {
  const priv = privateMap.get(row.id);
  return {
    id: row.id,
    hostId: row.host_id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle ?? "",
    description: row.description ?? "",
    posterUrl: row.poster_url ?? "/posters/run-club.jpg",
    sportCategory: row.sport_category,
    sessionType: row.session_type,
    pricingType: row.pricing_type,
    priceKrw: Number(row.price_krw ?? 0),
    bankAccountNotice: row.bank_account_notice ?? "",
    refundPolicy: row.refund_policy ?? "",
    region: row.region,
    locationName: row.location_name,
    startsAt: row.starts_at,
    durationMin: Number(row.duration_min ?? 90),
    capacity: Number(row.capacity ?? 20),
    allowWaitlist: Boolean(row.allow_waitlist),
    waiverText: row.waiver_text ?? "",
    sportMeta: (row.sport_meta ?? {}) as SportMeta,
    customQuestionLabel: row.custom_question_label || undefined,
    openchatUrl: priv?.openchat_url ?? "",
    exactMeetingNote: priv?.exact_meeting_note ?? "",
    hostAnnouncement: row.host_announcement ?? "",
    status: row.status ?? "open",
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
    waiverAgreedAt: row.waiver_agreed_at,
    refType: row.ref_type ?? "discover",
    checkinCode: row.checkin_code,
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

  const openAuthModal = useCallback((reason = "") => {
    setAuthModalReason(reason);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason("");
  }, []);

  // Load ALL live data from Supabase Postgres (public + authenticated RLS data)
  const refreshData = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;

    try {
      const [
        userRes,
        hostsRes,
        sessionsRes,
        reviewsRes,
        statsRes,
      ] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("hosts").select("*").order("follower_count", { ascending: false }),
        supabase.from("sessions").select("*").order("starts_at", { ascending: true }),
        supabase.from("reviews").select("*").order("created_at", { ascending: false }),
        supabase.rpc("get_session_public_stats"),
      ]);

      if (!mountedRef.current) return;

      const authUser = userRes.data?.user ?? null;
      const uid = authUser?.id ?? null;
      setAuthUserId(uid);

      const hosts = (hostsRes.data ?? []).map(mapHostRow);
      const reviews = (reviewsRes.data ?? []).map(mapReviewRow);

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
        { openchat_url: string; exact_meeting_note: string }
      >();
      let registrations: RegistrationItem[] = [];
      let users: UserProfile[] = [];
      let follows: Record<string, string[]> = {};

      if (uid) {
        const [profileRes, regsRes, followsRes, privRes] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
          supabase
            .from("registrations")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase.from("follows").select("host_id").eq("user_id", uid),
          supabase.from("session_private_info").select("*"),
        ]);

        if (!mountedRef.current) return;

        if (privRes.data) {
          privateMap = new Map(
            privRes.data.map((p) => [
              p.session_id,
              {
                openchat_url: p.openchat_url ?? "",
                exact_meeting_note: p.exact_meeting_note ?? "",
              },
            ])
          );
        }

        registrations = (regsRes.data ?? []).map(mapRegistrationRow);
        follows = {
          [uid]: (followsRes.data ?? []).map((f) => f.host_id),
        };

        const ownedHost = hosts.find((h) => h.ownerId === uid);
        if (profileRes.data) {
          users = [mapProfileRow(profileRes.data, ownedHost?.id)];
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
        registrations,
        reviews,
        follows,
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

  // Initialize either Live Supabase Mode or Local Demo Mode
  useEffect(() => {
    mountedRef.current = true;
    if (isLiveMode) {
      void refreshData();
      const supabase = createClient();
      if (supabase) {
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange(() => {
          void refreshData();
        });
        return () => {
          mountedRef.current = false;
          subscription.unsubscribe();
        };
      }
      return () => {
        mountedRef.current = false;
      };
    }

    // Local demo mode fallback when env vars are not yet set
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed && Array.isArray(parsed.sessions) && Array.isArray(parsed.hosts)) {
          setState(parsed);
        }
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
    return () => {
      mountedRef.current = false;
    };
  }, [isLiveMode, refreshData]);

  // Persist local demo state only when NOT in live mode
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

  // ============================================================
  // AUTH ACTIONS (Live Supabase Auth + Demo fallback)
  // ============================================================
  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const supabase = createClient();
      if (!supabase) {
        return { ok: false, message: "Supabase가 설정되지 않았습니다." };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        const msg = error.message.includes("Invalid login credentials")
          ? "이메일 또는 비밀번호가 올바르지 않습니다."
          : error.message.includes("Email not confirmed")
            ? "이메일 인증이 필요합니다. 받은편지함의 인증 링크를 클릭해 주세요."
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
      emergencyContact: string
    ): Promise<AuthResult> => {
      const supabase = createClient();
      if (!supabase) {
        return { ok: false, message: "Supabase가 설정되지 않았습니다." };
      }
      const origin = window.location.origin;
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback`,
          data: {
            display_name: name.trim(),
            emergency_contact: emergencyContact.trim(),
          },
        },
      });
      if (error) {
        const msg = error.message.includes("already registered")
          ? "이미 가입된 이메일입니다. 로그인 탭에서 로그인해 주세요."
          : error.message;
        return { ok: false, message: msg };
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
        message:
          "인증 메일을 보냈습니다! 이메일의 확인 링크를 누르면 바로 로그인됩니다.",
      };
    },
    [refreshData, closeAuthModal, showToast]
  );

  const signInWithMagicLink = useCallback(
    async (email: string): Promise<AuthResult> => {
      const supabase = createClient();
      if (!supabase) {
        return { ok: false, message: "Supabase가 설정되지 않았습니다." };
      }
      const origin = window.location.origin;
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: `${origin}/auth/callback`,
        },
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      return {
        ok: true,
        needsEmailConfirm: true,
        message: "로그인 링크를 이메일로 보냈습니다. 메일함에서 링크를 클릭해 주세요!",
      };
    },
    []
  );

  const signInWithOAuth = useCallback(
    async (provider: "google" | "kakao", nextPath = "/"): Promise<AuthResult> => {
      const supabase = createClient();
      if (!supabase) {
        return { ok: false, message: "Supabase가 설정되지 않았습니다." };
      }
      const origin = window.location.origin;
      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });
      if (error) {
        const providerName = provider === "google" ? "Google" : "카카오";
        if (
          error.message.toLowerCase().includes("not enabled") ||
          error.message.toLowerCase().includes("unsupported provider")
        ) {
          return {
            ok: false,
            message: `${providerName} 간편 로그인은 Supabase 대시보드에서 Provider 활성화 후 바로 작동합니다. 지금은 아래 이메일로 5초 로그인해 보세요!`,
          };
        }
        return { ok: false, message: error.message };
      }
      return { ok: true, message: `${provider} 로그인 페이지로 이동합니다.` };
    },
    []
  );

  const updateMyProfile = useCallback(
    async (patch: {
      displayName?: string;
      emergencyContact?: string;
      bio?: string;
    }) => {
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
      const target = state.users.find((u) => u.id === userId);
      if (target) {
        showToast(
          `${target.displayName} 계정으로 전환되었습니다${
            target.ownedHostId ? " (호스트)" : " (참가자)"
          }`,
          "volt"
        );
      }
    },
    [isLiveMode, state.users, showToast]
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

      const existing = state.users.find((u) => u.email.toLowerCase() === trimmedEmail);
      if (existing) {
        setState((prev) => ({ ...prev, currentUserId: existing.id }));
        showToast(`${existing.displayName}님, 다시 오신 걸 환영합니다!`, "volt");
        return;
      }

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
      showToast(`${trimmedName}님, 5초 간편 가입이 완료되었습니다!`, "volt");
    },
    [isLiveMode, openAuthModal, state.users, showToast]
  );

  // ============================================================
  // STORAGE: UPLOAD CUSTOM POSTER TO SUPABASE STORAGE
  // ============================================================
  const uploadPoster = useCallback(
    async (file: File): Promise<string | null> => {
      if (!isLiveMode) {
        return URL.createObjectURL(file);
      }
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
      const filePath = `${authUserId}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("posters")
        .upload(filePath, file, { upsert: true });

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

  // ============================================================
  // DATA READ HELPERS
  // ============================================================
  const getHostById = useCallback(
    (hostId: string) => state.hosts.find((h) => h.id === hostId),
    [state.hosts]
  );

  const getHostByHandle = useCallback(
    (handle: string) =>
      state.hosts.find((h) => h.handle.toLowerCase() === handle.toLowerCase()),
    [state.hosts]
  );

  const getSessionBySlug = useCallback(
    (slug: string) => state.sessions.find((s) => s.slug === slug),
    [state.sessions]
  );

  const getSessionById = useCallback(
    (id: string) => state.sessions.find((s) => s.id === id),
    [state.sessions]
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
  // WRITE ACTIONS (Live Supabase Postgres + Demo Fallback)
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
        const hosts = prev.hosts.map((h) =>
          h.id === hostId
            ? { ...h, followerCount: Math.max(0, h.followerCount + (isFollowing ? -1 : 1)) }
            : h
        );
        return {
          ...prev,
          hosts,
          follows: { ...prev.follows, [prev.currentUserId]: nextList },
        };
      });
      const already = (state.follows[state.currentUserId] ?? []).includes(hostId);
      showToast(
        already ? "오픈 알림 팔로우를 해제했습니다." : "팔로우 완료! 새 세션 오픈 시 바로 알려드려요.",
        already ? "dark" : "volt"
      );
    },
    [isLiveMode, authUserId, openAuthModal, state.follows, state.currentUserId, refreshData, showToast]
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
        });
        if (error) {
          showToast(error.message, "error");
          return { ok: false, message: error.message };
        }
        const res = data as { ok: boolean; status?: string; message: string };
        await refreshData();
        showToast(res.message, res.ok ? (res.status === "confirmed" ? "volt" : "dark") : "error");
        return { ok: res.ok, message: res.message };
      }

      // Demo mode fallback
      const session = state.sessions.find((s) => s.id === input.sessionId);
      if (!session) return { ok: false, message: "세션을 찾을 수 없습니다." };

      const existing = state.registrations.find(
        (r) =>
          r.sessionId === input.sessionId &&
          r.userId === currentUser.id &&
          r.status !== "cancelled"
      );
      if (existing) return { ok: false, message: "이미 신청한 세션입니다." };

      const counts = getSessionCounts(session.id);
      const isFull = counts.spotsLeft <= 0;
      if (isFull && !session.allowWaitlist) {
        return { ok: false, message: "정원이 마감되었습니다." };
      }

      let nextStatus: RegistrationStatus = "confirmed";
      if (isFull) nextStatus = "waitlisted";
      else if (session.pricingType === "deposit" || session.pricingType === "paid")
        nextStatus = "pending_payment";

      const newReg: RegistrationItem = {
        id: `reg-${Date.now()}`,
        sessionId: session.id,
        userId: currentUser.id,
        applicantName: currentUser.displayName,
        applicantInitials: currentUser.avatarInitials,
        applicantAttendanceRate: currentUser.attendanceRate,
        applicantNoshowCount: currentUser.totalNoshow,
        status: nextStatus,
        selectedOption: input.selectedOption,
        customAnswer: input.customAnswer,
        emergencyContact: input.emergencyContact || currentUser.emergencyContact,
        waiverAgreedAt: new Date().toISOString(),
        refType: input.refType,
        checkinCode: generateCheckinCode(),
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        registrations: [newReg, ...prev.registrations],
      }));

      const msg =
        nextStatus === "confirmed"
          ? "신청 및 참여 확정 완료! 확정자 전용 오픈채팅이 열렸습니다."
          : nextStatus === "pending_payment"
            ? "신청 완료! 안내된 계좌로 송금하시면 호스트가 1클릭 확정해 드립니다."
            : "정원이 마감되어 대기자로 등록되었습니다. 취소 시 자동 승격됩니다.";

      showToast(msg, nextStatus === "confirmed" ? "volt" : "dark");
      return { ok: true, registration: newReg, message: msg };
    },
    [
      isLiveMode,
      authUserId,
      openAuthModal,
      refreshData,
      state.sessions,
      state.registrations,
      currentUser,
      getSessionCounts,
      showToast,
    ]
  );

  const promoteNextWaitlisted = (
    regs: RegistrationItem[],
    sessionId: string
  ): { regs: RegistrationItem[]; promotedName: string | null } => {
    const waitlisted = regs
      .filter((r) => r.sessionId === sessionId && r.status === "waitlisted")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    if (waitlisted.length === 0) return { regs, promotedName: null };

    const first = waitlisted[0];
    const nextRegs = regs.map((r) =>
      r.id === first.id ? { ...r, status: "confirmed" as RegistrationStatus } : r
    );
    return { regs: nextRegs, promotedName: first.applicantName };
  };

  const cancelMyRegistration = useCallback(
    async (registrationId: string) => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) return;
        const { data, error } = await supabase.rpc("cancel_my_registration", {
          p_registration_id: registrationId,
        });
        if (error) {
          showToast(error.message, "error");
          return;
        }
        const res = data as { ok: boolean; promoted_name?: string | null; message?: string };
        await refreshData();
        showToast(
          res.promoted_name
            ? `취소 완료 · 대기자 1순위(${res.promoted_name})님이 자동 승격되었습니다!`
            : "세션 신청이 취소되었습니다.",
          "dark"
        );
        return;
      }

      let promotedName: string | null = null;
      setState((prev) => {
        const target = prev.registrations.find((r) => r.id === registrationId);
        if (!target) return prev;
        const wasOccupyingSpot =
          target.status === "confirmed" || target.status === "pending_payment";
        let nextRegs = prev.registrations.map((r) =>
          r.id === registrationId
            ? { ...r, status: "cancelled" as RegistrationStatus }
            : r
        );
        if (wasOccupyingSpot) {
          const promoted = promoteNextWaitlisted(nextRegs, target.sessionId);
          nextRegs = promoted.regs;
          promotedName = promoted.promotedName;
        }
        return { ...prev, registrations: nextRegs };
      });
      showToast(
        promotedName
          ? `취소 완료 · 대기자 1순위(${promotedName})님이 자동 승격되었습니다!`
          : "세션 신청이 취소되었습니다.",
        "dark"
      );
    },
    [isLiveMode, authUserId, refreshData, showToast]
  );

  const updateRegistrationStatus = useCallback(
    async (registrationId: string, nextStatus: RegistrationStatus) => {
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) return;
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
        const res = data as { ok: boolean; promoted_name?: string | null; message?: string };
        if (!res.ok) {
          showToast(res.message || "상태 변경에 실패했습니다.", "error");
          return;
        }
        await refreshData();
        const toastMap: Record<RegistrationStatus, string> = {
          confirmed: "입금/참여가 1클릭 확정되었습니다! 오픈채팅 링크가 해제됩니다.",
          attended: "현장 출석 체크 완료! 참가자 출석률에 자동 반영됐습니다.",
          noshow: "노쇼 처리되었습니다. 참가자 신뢰도 지표에 반영됩니다.",
          waitlisted: "대기자로 이동했습니다.",
          pending_payment: "입금 대기 상태로 변경했습니다.",
          cancelled: res.promoted_name
            ? `취소 완료 · 대기자 ${res.promoted_name}님이 자동 승격되었습니다!`
            : "신청을 취소 처리했습니다.",
        };
        showToast(
          toastMap[nextStatus],
          nextStatus === "confirmed" || nextStatus === "attended" ? "volt" : "dark"
        );
        return;
      }

      let promotedName: string | null = null;
      setState((prev) => {
        const target = prev.registrations.find((r) => r.id === registrationId);
        if (!target) return prev;
        const wasOccupyingSpot =
          target.status === "confirmed" || target.status === "pending_payment";
        let nextRegs = prev.registrations.map((r) =>
          r.id === registrationId ? { ...r, status: nextStatus } : r
        );
        if (nextStatus === "cancelled" && wasOccupyingSpot) {
          const promoted = promoteNextWaitlisted(nextRegs, target.sessionId);
          nextRegs = promoted.regs;
          promotedName = promoted.promotedName;
        }
        return { ...prev, registrations: nextRegs };
      });
      showToast(
        promotedName
          ? `취소 완료 · 대기자 ${promotedName}님이 자동 승격되었습니다!`
          : "참가자 상태가 변경되었습니다.",
        "volt"
      );
    },
    [isLiveMode, authUserId, refreshData, showToast]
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
        if (!hostId) {
          const asciiBase =
            currentUser.displayName
              .toLowerCase()
              .replace(/[^a-z0-9]/g, "")
              .slice(0, 12) || "raw";
          const handle = `${asciiBase}_${Math.floor(1000 + Math.random() * 8999)}`;
          const { data: newHost, error: hostErr } = await supabase
            .from("hosts")
            .insert({
              owner_id: authUserId,
              handle,
              name: `${currentUser.displayName} CREW`,
              host_type: "influencer",
              tagline: "Back to Raw 액티브 커뮤니티 호스트",
              bio: currentUser.bio || "함께 땀 흘리고 성장하는 세션을 운영합니다.",
              avatar_initials: currentUser.avatarInitials,
              accent_color: "#131517",
              cover_url: input.posterUrl,
              instagram_handle: `@${handle}`,
              primary_sports: [input.sportCategory],
              is_verified: false,
              is_founding_host: true,
              bank_info: input.bankAccountNotice,
            })
            .select("*")
            .single();

          if (hostErr || !newHost) {
            showToast(
              `호스트 생성 오류: ${hostErr?.message ?? "알 수 없는 오류"}`,
              "error"
            );
            return null;
          }
          hostId = newHost.id;
        }

        const slug = slugifyTitle(input.title);
        const { data: sessRow, error: sessErr } = await supabase
          .from("sessions")
          .insert({
            host_id: hostId,
            slug,
            title: input.title,
            subtitle: input.subtitle,
            description: input.description,
            poster_url: input.posterUrl,
            sport_category: input.sportCategory,
            session_type: input.sessionType,
            pricing_type: input.pricingType,
            price_krw:
              input.pricingType === "free" || input.pricingType === "sponsor"
                ? 0
                : input.priceKrw,
            bank_account_notice: input.bankAccountNotice,
            refund_policy: input.refundPolicy,
            region: input.region,
            location_name: input.locationName,
            starts_at: input.startsAt,
            duration_min: input.durationMin,
            capacity: input.capacity,
            allow_waitlist: input.allowWaitlist,
            waiver_text: input.waiverText,
            sport_meta: input.sportMeta,
            custom_question_label: input.customQuestionLabel ?? "",
            host_announcement: "",
            status: "open",
          })
          .select("*")
          .single();

        if (sessErr || !sessRow) {
          showToast(`세션 생성 오류: ${sessErr?.message ?? "알 수 없는 오류"}`, "error");
          return null;
        }

        await supabase.from("session_private_info").upsert({
          session_id: sessRow.id,
          openchat_url: input.openchatUrl,
          exact_meeting_note: input.exactMeetingNote,
        });

        await refreshData();
        showToast(
          "세션이 실서버에 즉시 오픈되었습니다! 링크인바이오 홈에 자동 반영됐어요.",
          "volt"
        );
        return mapSessionRow(
          sessRow,
          new Map([
            [
              sessRow.id,
              {
                openchat_url: input.openchatUrl,
                exact_meeting_note: input.exactMeetingNote,
              },
            ],
          ])
        );
      }

      // Demo fallback
      let hostId = myHostProfile?.id;
      let createdHost: HostProfile | null = null;
      if (!hostId) {
        const handle = `raw_${Math.floor(100 + Math.random() * 899)}`;
        createdHost = {
          id: `host-${Date.now()}`,
          ownerId: currentUser.id,
          handle,
          name: `${currentUser.displayName} CREW`,
          hostType: "influencer",
          tagline: "Back to Raw 신규 액티브 호스트",
          bio: currentUser.bio || "함께 땀 흘리고 성장하는 세션을 운영합니다.",
          avatarInitials: currentUser.avatarInitials,
          accentColor: "#131517",
          coverUrl: input.posterUrl,
          instagramHandle: `@${handle}`,
          primarySports: [input.sportCategory],
          isVerified: false,
          isFoundingHost: true,
          bankInfo: input.bankAccountNotice,
          totalSessionsHosted: 1,
          avgAttendanceRate: 100,
          followerCount: 1,
        };
        hostId = createdHost.id;
      }

      const newSession: SessionItem = {
        id: `sess-${Date.now()}`,
        hostId,
        slug: slugifyTitle(input.title),
        title: input.title,
        subtitle: input.subtitle,
        description: input.description,
        posterUrl: input.posterUrl,
        sportCategory: input.sportCategory,
        sessionType: input.sessionType,
        pricingType: input.pricingType,
        priceKrw:
          input.pricingType === "free" || input.pricingType === "sponsor"
            ? 0
            : input.priceKrw,
        bankAccountNotice: input.bankAccountNotice,
        refundPolicy: input.refundPolicy,
        region: input.region,
        locationName: input.locationName,
        startsAt: input.startsAt,
        durationMin: input.durationMin,
        capacity: input.capacity,
        allowWaitlist: input.allowWaitlist,
        waiverText: input.waiverText,
        sportMeta: input.sportMeta,
        customQuestionLabel: input.customQuestionLabel,
        openchatUrl: input.openchatUrl,
        exactMeetingNote: input.exactMeetingNote,
        hostAnnouncement: "",
        status: "open",
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        hosts: createdHost ? [createdHost, ...prev.hosts] : prev.hosts,
        sessions: [newSession, ...prev.sessions],
      }));
      showToast("세션이 즉시 오픈되었습니다!", "volt");
      return newSession;
    },
    [isLiveMode, authUserId, openAuthModal, myHostProfile, currentUser, refreshData, showToast]
  );

  const cloneSession = useCallback(
    async (sessionId: string): Promise<SessionItem | null> => {
      const origin = state.sessions.find((s) => s.id === sessionId);
      if (!origin) return null;
      const nextDate = new Date(origin.startsAt);
      nextDate.setDate(nextDate.getDate() + 7);

      if (isLiveMode) {
        return createSession({
          title: origin.title,
          subtitle: origin.subtitle,
          description: origin.description,
          posterUrl: origin.posterUrl,
          sportCategory: origin.sportCategory,
          sessionType: origin.sessionType,
          pricingType: origin.pricingType,
          priceKrw: origin.priceKrw,
          bankAccountNotice: origin.bankAccountNotice,
          refundPolicy: origin.refundPolicy,
          region: origin.region,
          locationName: origin.locationName,
          startsAt: nextDate.toISOString(),
          durationMin: origin.durationMin,
          capacity: origin.capacity,
          allowWaitlist: origin.allowWaitlist,
          waiverText: origin.waiverText,
          sportMeta: origin.sportMeta,
          customQuestionLabel: origin.customQuestionLabel,
          openchatUrl: origin.openchatUrl,
          exactMeetingNote: origin.exactMeetingNote,
        });
      }

      const cloned: SessionItem = {
        ...origin,
        id: `sess-${Date.now()}`,
        slug: slugifyTitle(origin.title),
        startsAt: nextDate.toISOString(),
        hostAnnouncement: "",
        status: "open",
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, sessions: [cloned, ...prev.sessions] }));
      showToast("다음 주 일정(+7일)으로 정기 세션이 1클릭 복제되었습니다!", "volt");
      return cloned;
    },
    [state.sessions, isLiveMode, createSession, showToast]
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
        return;
      }

      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId ? { ...s, hostAnnouncement: announcement } : s
        ),
      }));
      showToast("참가자 전체 공지가 업데이트되었습니다.", "volt");
    },
    [isLiveMode, refreshData, showToast]
  );

  const updateHostProfile = useCallback(
    async (patch: Partial<HostProfile>) => {
      if (!myHostProfile) return;
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase) return;
        const dbPatch: Record<string, unknown> = {};
        if (patch.name !== undefined) dbPatch.name = patch.name;
        if (patch.handle !== undefined) dbPatch.handle = patch.handle;
        if (patch.hostType !== undefined) dbPatch.host_type = patch.hostType;
        if (patch.tagline !== undefined) dbPatch.tagline = patch.tagline;
        if (patch.bio !== undefined) dbPatch.bio = patch.bio;
        if (patch.instagramHandle !== undefined)
          dbPatch.instagram_handle = patch.instagramHandle;
        if (patch.bankInfo !== undefined) dbPatch.bank_info = patch.bankInfo;
        if (patch.primarySports !== undefined)
          dbPatch.primary_sports = patch.primarySports;

        const { error } = await supabase
          .from("hosts")
          .update(dbPatch)
          .eq("id", myHostProfile.id);

        if (error) {
          showToast(
            error.message.includes("unique")
              ? "이미 사용 중인 핸들입니다. 다른 영문 핸들을 입력해 주세요."
              : error.message,
            "error"
          );
          return;
        }
        await refreshData();
        showToast("호스트 링크인바이오 프로필이 저장되었습니다.", "volt");
        return;
      }

      setState((prev) => ({
        ...prev,
        hosts: prev.hosts.map((h) =>
          h.id === myHostProfile.id ? { ...h, ...patch } : h
        ),
      }));
      showToast("호스트 링크인바이오 프로필이 저장되었습니다.", "volt");
    },
    [myHostProfile, isLiveMode, refreshData, showToast]
  );

  const addReview = useCallback(
    async (sessionId: string, hostId: string, rating: number, content: string) => {
      if (!content.trim()) return;
      if (isLiveMode) {
        const supabase = createClient();
        if (!supabase || !authUserId) {
          openAuthModal("후기를 남기려면 먼저 로그인해 주세요.");
          return;
        }
        const { error } = await supabase.from("reviews").insert({
          session_id: sessionId,
          host_id: hostId,
          user_id: authUserId,
          author_name: currentUser.displayName,
          rating,
          content: content.trim(),
        });
        if (error) {
          showToast(
            error.message.includes("unique")
              ? "이미 이 세션에 후기를 남기셨습니다."
              : error.message,
            "error"
          );
          return;
        }
        await refreshData();
        showToast("소중한 후기가 호스트 프로필에 등록되었습니다!", "volt");
        return;
      }

      const review: ReviewItem = {
        id: `rev-${Date.now()}`,
        sessionId,
        hostId,
        userId: currentUser.id,
        authorName: currentUser.displayName,
        rating,
        content: content.trim(),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, reviews: [review, ...prev.reviews] }));
      showToast("소중한 후기가 호스트 프로필에 등록되었습니다!", "volt");
    },
    [isLiveMode, authUserId, openAuthModal, currentUser, refreshData, showToast]
  );

  const resetDemoData = useCallback(() => {
    if (isLiveMode) {
      void refreshData();
      showToast("최신 서버 데이터를 다시 불러왔습니다.", "dark");
      return;
    }
    window.localStorage.removeItem(STORAGE_KEY);
    setState(defaultDemoState);
    showToast("초기 데모 데이터로 리셋되었습니다.", "dark");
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
        openAuthModal,
        closeAuthModal,
        currentUser,
        users: state.users,
        hosts: state.hosts,
        sessions: state.sessions,
        registrations: state.registrations,
        reviews: state.reviews,
        followedHostIds,
        myHostProfile,
        toast,
        showToast,
        switchUser,
        quickSignIn,
        signInWithPassword,
        signUpWithPassword,
        signInWithMagicLink,
        signInWithOAuth,
        updateMyProfile,
        signOut,
        uploadPoster,
        refreshData,
        toggleFollowHost,
        getHostById,
        getHostByHandle,
        getSessionBySlug,
        getSessionById,
        getSessionCounts,
        applyToSession,
        cancelMyRegistration,
        updateRegistrationStatus,
        createSession,
        cloneSession,
        updateSessionAnnouncement,
        updateHostProfile,
        addReview,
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
