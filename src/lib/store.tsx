"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  AttributionRef,
  HostProfile,
  RegistrationItem,
  RegistrationStatus,
  ReviewItem,
  SessionItem,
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

const STORAGE_KEY = "back_to_raw_os_state_v2";

interface PersistedState {
  currentUserId: string;
  users: UserProfile[];
  hosts: HostProfile[];
  sessions: SessionItem[];
  registrations: RegistrationItem[];
  reviews: ReviewItem[];
  follows: Record<string, string[]>; // userId -> hostIds[]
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

interface AppContextValue {
  hydrated: boolean;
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
  toggleFollowHost: (hostId: string) => void;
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
  applyToSession: (input: ApplySessionInput) => {
    ok: boolean;
    registration?: RegistrationItem;
    message: string;
  };
  cancelMyRegistration: (registrationId: string) => void;
  updateRegistrationStatus: (
    registrationId: string,
    nextStatus: RegistrationStatus
  ) => void;
  createSession: (input: CreateSessionInput) => SessionItem | null;
  cloneSession: (sessionId: string) => SessionItem | null;
  updateSessionAnnouncement: (sessionId: string, announcement: string) => void;
  updateHostProfile: (patch: Partial<HostProfile>) => void;
  addReview: (sessionId: string, hostId: string, rating: number, content: string) => void;
  resetDemoData: () => void;
}

const defaultState: PersistedState = {
  currentUserId: SEED_USERS[0].id,
  users: SEED_USERS,
  hosts: SEED_HOSTS,
  sessions: SEED_SESSIONS,
  registrations: SEED_REGISTRATIONS,
  reviews: SEED_REVIEWS,
  follows: SEED_FOLLOWS,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(defaultState);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated]);

  const showToast = useCallback(
    (text: string, tone: ToastMessage["tone"] = "dark") => {
      const id = String(Date.now());
      setToast({ id, text, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3200);
    },
    []
  );

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];

  const myHostProfile = state.hosts.find((h) => h.ownerId === currentUser.id);
  const followedHostIds = state.follows[currentUser.id] ?? [];

  const switchUser = useCallback(
    (userId: string) => {
      setState((prev) => ({ ...prev, currentUserId: userId }));
      const target = state.users.find((u) => u.id === userId);
      if (target) {
        showToast(
          `${target.displayName} 계정으로 전환되었습니다${target.ownedHostId ? " (호스트)" : " (참가자)"}`,
          "volt"
        );
      }
    },
    [state.users, showToast]
  );

  const quickSignIn = useCallback(
    (name: string, email: string, emergencyContact: string) => {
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
    [state.users, showToast]
  );

  const toggleFollowHost = useCallback(
    (hostId: string) => {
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
    [state.follows, state.currentUserId, showToast]
  );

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
      const regs = state.registrations.filter((r) => r.sessionId === sessionId);
      const confirmed = regs.filter(
        (r) => r.status === "confirmed" || r.status === "attended"
      ).length;
      const pending = regs.filter((r) => r.status === "pending_payment").length;
      const waitlisted = regs.filter((r) => r.status === "waitlisted").length;
      const attended = regs.filter((r) => r.status === "attended").length;
      const noshow = regs.filter((r) => r.status === "noshow").length;
      const capacity = session?.capacity ?? 0;
      const spotsLeft = Math.max(0, capacity - confirmed - pending);
      return { confirmed, pending, waitlisted, attended, noshow, spotsLeft };
    },
    [state.sessions, state.registrations]
  );

  const applyToSession = useCallback(
    (input: ApplySessionInput) => {
      const session = state.sessions.find((s) => s.id === input.sessionId);
      if (!session) {
        return { ok: false, message: "세션을 찾을 수 없습니다." };
      }

      const existing = state.registrations.find(
        (r) =>
          r.sessionId === input.sessionId &&
          r.userId === currentUser.id &&
          r.status !== "cancelled"
      );
      if (existing) {
        return { ok: false, message: "이미 신청한 세션입니다." };
      }

      const counts = getSessionCounts(session.id);
      const isFull = counts.spotsLeft <= 0;

      if (isFull && !session.allowWaitlist) {
        return { ok: false, message: "정원이 마감되었습니다." };
      }

      let nextStatus: RegistrationStatus = "confirmed";
      if (isFull) {
        nextStatus = "waitlisted";
      } else if (session.pricingType === "deposit" || session.pricingType === "paid") {
        nextStatus = "pending_payment";
      }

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
    [state.sessions, state.registrations, currentUser, getSessionCounts, showToast]
  );

  const promoteNextWaitlisted = (
    regs: RegistrationItem[],
    sessionId: string
  ): { regs: RegistrationItem[]; promotedName: string | null } => {
    const waitlisted = regs
      .filter((r) => r.sessionId === sessionId && r.status === "waitlisted")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    if (waitlisted.length === 0) {
      return { regs, promotedName: null };
    }

    const first = waitlisted[0];
    const nextRegs = regs.map((r) =>
      r.id === first.id ? { ...r, status: "confirmed" as RegistrationStatus } : r
    );
    return { regs: nextRegs, promotedName: first.applicantName };
  };

  const cancelMyRegistration = useCallback(
    (registrationId: string) => {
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
    [showToast]
  );

  const updateRegistrationStatus = useCallback(
    (registrationId: string, nextStatus: RegistrationStatus) => {
      let promotedName: string | null = null;
      setState((prev) => {
        const target = prev.registrations.find((r) => r.id === registrationId);
        if (!target) return prev;

        const wasOccupyingSpot =
          target.status === "confirmed" || target.status === "pending_payment";

        let nextRegs = prev.registrations.map((r) => {
          if (r.id !== registrationId) return r;
          let rate = r.applicantAttendanceRate;
          let noshows = r.applicantNoshowCount;
          if (nextStatus === "noshow" && r.status !== "noshow") {
            noshows += 1;
            rate = Math.max(50, rate - 8);
          }
          if (nextStatus === "attended" && r.status === "noshow") {
            noshows = Math.max(0, noshows - 1);
            rate = Math.min(100, rate + 8);
          }
          return {
            ...r,
            status: nextStatus,
            applicantAttendanceRate: rate,
            applicantNoshowCount: noshows,
          };
        });

        if (nextStatus === "cancelled" && wasOccupyingSpot) {
          const promoted = promoteNextWaitlisted(nextRegs, target.sessionId);
          nextRegs = promoted.regs;
          promotedName = promoted.promotedName;
        }

        const nextUsers = prev.users.map((u) => {
          if (u.id !== target.userId) return u;
          let attended = u.totalAttended;
          let noshow = u.totalNoshow;
          if (nextStatus === "attended" && target.status !== "attended") attended += 1;
          if (nextStatus === "noshow" && target.status !== "noshow") noshow += 1;
          const total = attended + noshow;
          const attendanceRate = total === 0 ? 100 : Math.round((attended / total) * 100);
          return { ...u, totalAttended: attended, totalNoshow: noshow, attendanceRate };
        });

        return { ...prev, registrations: nextRegs, users: nextUsers };
      });

      const toastMap: Record<RegistrationStatus, string> = {
        confirmed: "입금/참여가 1클릭 확정되었습니다! 오픈채팅 링크가 해제됩니다.",
        attended: "현장 출석 체크 완료!",
        noshow: "노쇼 처리되었습니다. 참가자 신뢰도 지표에 반영됩니다.",
        waitlisted: "대기자로 이동했습니다.",
        pending_payment: "입금 대기 상태로 변경했습니다.",
        cancelled: promotedName
          ? `취소 완료 · 대기자 ${promotedName}님이 자동 승격되었습니다!`
          : "신청을 취소 처리했습니다.",
      };
      showToast(
        toastMap[nextStatus],
        nextStatus === "confirmed" || nextStatus === "attended" ? "volt" : "dark"
      );
    },
    [showToast]
  );

  const createSession = useCallback(
    (input: CreateSessionInput) => {
      let hostId = myHostProfile?.id;
      let createdHost: HostProfile | null = null;

      if (!hostId) {
        const handle = `raw_${currentUser.displayName.toLowerCase().replace(/[^a-z0-9]/g, "") || "host"}_${Math.floor(10 + Math.random() * 89)}`;
        createdHost = {
          id: `host-${Date.now()}`,
          ownerId: currentUser.id,
          handle,
          name: `${currentUser.displayName} CREW`,
          hostType: "influencer",
          tagline: "Back to Raw 신규 액티브 호스트",
          bio: currentUser.bio || "함께 땀 흘리고 성장하는 세션을 운영합니다.",
          avatarInitials: currentUser.avatarInitials,
          accentColor: "#CCFF00",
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
        priceKrw: input.pricingType === "free" || input.pricingType === "sponsor" ? 0 : input.priceKrw,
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
        hosts: createdHost
          ? [createdHost, ...prev.hosts]
          : prev.hosts.map((h) =>
              h.id === hostId
                ? { ...h, totalSessionsHosted: h.totalSessionsHosted + 1 }
                : h
            ),
        users: createdHost
          ? prev.users.map((u) =>
              u.id === currentUser.id ? { ...u, ownedHostId: createdHost!.id } : u
            )
          : prev.users,
        sessions: [newSession, ...prev.sessions],
      }));

      showToast("세션이 즉시 오픈되었습니다! 링크인바이오 홈에 자동 반영됐어요.", "volt");
      return newSession;
    },
    [myHostProfile, currentUser, showToast]
  );

  const cloneSession = useCallback(
    (sessionId: string) => {
      const origin = state.sessions.find((s) => s.id === sessionId);
      if (!origin) return null;
      const nextDate = new Date(origin.startsAt);
      nextDate.setDate(nextDate.getDate() + 7);
      const cloned: SessionItem = {
        ...origin,
        id: `sess-${Date.now()}`,
        slug: slugifyTitle(origin.title),
        startsAt: nextDate.toISOString(),
        hostAnnouncement: "",
        status: "open",
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        sessions: [cloned, ...prev.sessions],
        hosts: prev.hosts.map((h) =>
          h.id === origin.hostId
            ? { ...h, totalSessionsHosted: h.totalSessionsHosted + 1 }
            : h
        ),
      }));
      showToast("다음 주 일정(+7일)으로 정기 세션이 1클릭 복제되었습니다!", "volt");
      return cloned;
    },
    [state.sessions, showToast]
  );

  const updateSessionAnnouncement = useCallback(
    (sessionId: string, announcement: string) => {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId ? { ...s, hostAnnouncement: announcement } : s
        ),
      }));
      showToast("참가자 전체 공지가 업데이트되었습니다.", "volt");
    },
    [showToast]
  );

  const updateHostProfile = useCallback(
    (patch: Partial<HostProfile>) => {
      if (!myHostProfile) return;
      setState((prev) => ({
        ...prev,
        hosts: prev.hosts.map((h) =>
          h.id === myHostProfile.id ? { ...h, ...patch } : h
        ),
      }));
      showToast("호스트 링크인바이오 프로필이 저장되었습니다.", "volt");
    },
    [myHostProfile, showToast]
  );

  const addReview = useCallback(
    (sessionId: string, hostId: string, rating: number, content: string) => {
      if (!content.trim()) return;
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
    [currentUser, showToast]
  );

  const resetDemoData = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState(defaultState);
    showToast("초기 데모 데이터로 리셋되었습니다.", "dark");
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        hydrated,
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
