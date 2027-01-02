"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  CopyPlus,
  ExternalLink,
  Link2,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Settings,
  Ticket,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  formatPriceLabel,
  formatSessionDate,
  formatSessionDateLong,
  getEffectiveSessionStart,
  getSessionSharePath,
  getStatusLabel,
  isPastSingleSession,
  isValidHttpsUrl,
  normalizeKrPhone,
} from "@/lib/format";
import { RegistrationItem, SessionItem } from "@/lib/types";
import { CheckinPassModal } from "@/components/CheckinPassModal";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";

interface AdminPlanInquiry {
  id: string;
  user_id: string | null;
  plan_tier: "plus" | "pro" | "premium" | string;
  host_name: string;
  contact_info: string;
  memo: string | null;
  created_at: string;
}

function formatInquiryTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${mm}.${dd} ${hh}:${min}`;
}

function formatPlanTierLabel(tier: string): string {
  const t = tier.toLowerCase();
  if (t === "plus") return "Plus 패스";
  if (t === "pro") return "Pro 패스";
  if (t === "premium") return "Premium 패스";
  return tier;
}

type HostSessionFilter = "upcoming" | "past" | "all";
type MemberSubTab = "crm" | "crew";

const inputCls =
  "h-10 w-full min-w-0 rounded-[11px] border border-[#121F18]/[0.10] bg-[#F7F9F7] px-3 text-[13px] font-medium text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20";

function getDdayBadge(iso: string, nowMs: number): string | null {
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date(nowMs);
  const startToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  ).getTime();
  const startTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  ).getTime();
  const diffDays = Math.round((startTarget - startToday) / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return "D-Day";
  if (diffDays >= 1 && diffDays <= 7) return `D-${diffDays}`;
  return null;
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function MySpaceContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const {
    hydrated,
    isLiveMode,
    isAuthenticated,
    currentUser,
    myHostProfile,
    hosts,
    sessions,
    registrations,
    crewMembers,
    followedHostIds,
    coHostedSessions,
    getSessionById,
    getHostById,
    getSessionCounts,
    updateMyProfile,
    updateHostProfile,
    uploadHostAvatar,
    reviewCrewMember,
    deleteSession,
    signOut,
    openAuthModal,
    showToast,
  } = useApp();

  const [nowMs] = useState(() => Date.now());

  const myOwnedSessions = useMemo(() => {
    if (!myHostProfile) return [];
    return sessions
      .filter((s) => s.hostId === myHostProfile.id)
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  }, [myHostProfile, sessions]);

  const allHostedSessions = useMemo(
    () => [...myOwnedSessions, ...coHostedSessions],
    [myOwnedSessions, coHostedSessions]
  );

  const hasHostAccess = Boolean(myHostProfile || allHostedSessions.length > 0);

  const [tab, setTab] = useState<"schedule" | "host">(
    tabParam === "host" ? "host" : "schedule"
  );
  const [hostSessionFilterOverride, setHostSessionFilterOverride] =
    useState<HostSessionFilter | null>(null);
  const [memberSubTabOverride, setMemberSubTabOverride] =
    useState<MemberSubTab | null>(null);

  const [passTarget, setPassTarget] = useState<{
    session: SessionItem;
    registration: RegistrationItem;
  } | null>(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [displayNameInput, setDisplayNameInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");

  const hostAvatarInputRef = useRef<HTMLInputElement>(null);
  const [hostSettingsOpen, setHostSettingsOpen] = useState(false);
  const [hostName, setHostName] = useState("");
  const [hostHandle, setHostHandle] = useState("");
  const [hostTagline, setHostTagline] = useState("");
  const [hostInsta, setHostInsta] = useState("");
  const [hostRegion, setHostRegion] = useState("");
  const [hostAvatarUrl, setHostAvatarUrl] = useState("");
  const [hostDefaultPayout, setHostDefaultPayout] = useState("");
  const [hostDefaultOpenchat, setHostDefaultOpenchat] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingHost, setSavingHost] = useState(false);

  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(
    null
  );
  const [busyCrewId, setBusyCrewId] = useState<string | null>(null);

  const [isAdminUser, setIsAdminUser] = useState(false);
  const [adminPlanInquiries, setAdminPlanInquiries] = useState<AdminPlanInquiry[]>(
    []
  );
  const [adminLoading, setAdminLoading] = useState(false);

  const fetchAdminInquiries = useCallback(async () => {
    setAdminLoading(true);
    try {
      const res = await fetch("/api/admin/inquiries", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        isAdmin?: boolean;
        planInquiries?: AdminPlanInquiry[];
      } | null;
      if (json?.isAdmin) {
        setIsAdminUser(true);
        setAdminPlanInquiries(
          Array.isArray(json.planInquiries) ? json.planInquiries : []
        );
      } else {
        setIsAdminUser(false);
      }
    } catch {
      // silent fail for non-admin or offline
    } finally {
      setAdminLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !isLiveMode) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/inquiries", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          isAdmin?: boolean;
          planInquiries?: AdminPlanInquiry[];
        } | null;
        if (cancelled) return;
        if (json?.isAdmin) {
          setIsAdminUser(true);
          setAdminPlanInquiries(
            Array.isArray(json.planInquiries) ? json.planInquiries : []
          );
        } else {
          setIsAdminUser(false);
        }
      } catch {
        // silent fail
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isLiveMode]);

  // Guest Registrations split into Upcoming (asc) & Past (desc)
  const myRegistrations = useMemo(() => {
    if (!isAuthenticated) return [];
    return registrations.filter(
      (r) => r.userId === currentUser.id && r.status !== "cancelled"
    );
  }, [isAuthenticated, registrations, currentUser.id]);

  const { upcomingRegistrations, pastRegistrations } = useMemo(() => {
    const upcoming: Array<{ reg: RegistrationItem; sess: SessionItem; startIso: string }> =
      [];
    const past: Array<{ reg: RegistrationItem; sess: SessionItem; startIso: string }> = [];

    for (const reg of myRegistrations) {
      const sess = getSessionById(reg.sessionId);
      if (!sess) continue;
      const startIso = getEffectiveSessionStart(sess, nowMs);
      if (isPastSingleSession(sess, nowMs)) {
        past.push({ reg, sess, startIso });
      } else {
        upcoming.push({ reg, sess, startIso });
      }
    }

    upcoming.sort((a, b) => a.startIso.localeCompare(b.startIso));
    past.sort((a, b) => b.sess.startsAt.localeCompare(a.sess.startsAt));
    return { upcomingRegistrations: upcoming, pastRegistrations: past };
  }, [myRegistrations, getSessionById, nowMs]);

  const subscribedHosts = useMemo(
    () => hosts.filter((h) => followedHostIds.includes(h.id)),
    [hosts, followedHostIds]
  );

  // Host Sessions split into Upcoming & Past
  const { upcomingHosted, pastHosted } = useMemo(() => {
    const upcoming: SessionItem[] = [];
    const past: SessionItem[] = [];
    for (const sess of allHostedSessions) {
      if (isPastSingleSession(sess, nowMs)) {
        past.push(sess);
      } else {
        upcoming.push(sess);
      }
    }
    upcoming.sort((a, b) =>
      getEffectiveSessionStart(a, nowMs).localeCompare(
        getEffectiveSessionStart(b, nowMs)
      )
    );
    past.sort((a, b) => b.startsAt.localeCompare(a.startsAt));
    return { upcomingHosted: upcoming, pastHosted: past };
  }, [allHostedSessions, nowMs]);

  const activeHostFilter: HostSessionFilter =
    hostSessionFilterOverride ??
    (upcomingHosted.length === 0 && pastHosted.length > 0 ? "all" : "upcoming");

  const filteredHostedSessions = useMemo(() => {
    if (activeHostFilter === "upcoming") return upcomingHosted;
    if (activeHostFilter === "past") return pastHosted;
    return [...upcomingHosted, ...pastHosted];
  }, [activeHostFilter, upcomingHosted, pastHosted]);

  // Host Crew Members (pending first, then active)
  const hostCrewMembers = useMemo(() => {
    if (!myHostProfile) return [];
    return crewMembers
      .filter(
        (m) =>
          m.hostId === myHostProfile.id &&
          (m.status === "pending" || m.status === "active")
      )
      .sort((a, b) => {
        if (a.status === "pending" && b.status !== "pending") return -1;
        if (a.status !== "pending" && b.status === "pending") return 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [myHostProfile, crewMembers]);

  const pendingCrewCount = useMemo(
    () => hostCrewMembers.filter((m) => m.status === "pending").length,
    [hostCrewMembers]
  );

  const pendingSessionApprovalsCount = useMemo(
    () =>
      allHostedSessions.reduce(
        (acc, sess) => acc + getSessionCounts(sess.id).pending,
        0
      ),
    [allHostedSessions, getSessionCounts]
  );

  const hasPendingHostActions =
    pendingCrewCount > 0 || pendingSessionApprovalsCount > 0;

  // Regular Member CRM (all non-cancelled registrations across host's owned sessions)
  const regularMembersCrm = useMemo(() => {
    if (!myHostProfile) return [];
    const mySessionIds = new Set(myOwnedSessions.map((s) => s.id));
    const map = new Map<
      string,
      {
        userId: string;
        name: string;
        initials: string;
        total: number;
        attended: number;
        noshow: number;
        lastAt: string;
      }
    >();

    for (const r of registrations) {
      if (!mySessionIds.has(r.sessionId) || r.status === "cancelled") continue;
      const cur = map.get(r.userId) ?? {
        userId: r.userId,
        name: r.applicantName,
        initials: r.applicantInitials,
        total: 0,
        attended: 0,
        noshow: 0,
        lastAt: r.createdAt,
      };
      cur.total += 1;
      if (r.status === "attended") cur.attended += 1;
      if (r.status === "noshow") cur.noshow += 1;
      if (r.createdAt > cur.lastAt) cur.lastAt = r.createdAt;
      map.set(r.userId, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [myHostProfile, myOwnedSessions, registrations]);

  const activeMemberSubTab: MemberSubTab =
    memberSubTabOverride ?? (pendingCrewCount > 0 ? "crew" : "crm");

  const uniqueMemberCount = useMemo(() => {
    const ids = new Set<string>();
    for (const m of regularMembersCrm) ids.add(m.userId);
    for (const m of hostCrewMembers) ids.add(m.userId);
    return ids.size;
  }, [regularMembersCrm, hostCrewMembers]);

  // LOADING STATE
  if (!hydrated) {
    return (
      <div className="flex min-h-[72vh] items-center justify-center bg-[#FAFBF9] px-4 py-20 text-center text-sm text-[#53635A]">
        불러오는 중...
      </div>
    );
  }

  // UNAUTHENTICATED GATE
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[72vh] items-center justify-center bg-[#FAFBF9] px-4 py-16">
        <div
          data-testid="my-unauth-gate"
          className="w-full max-w-md rounded-[24px] border border-[#121F18]/[0.08] bg-white p-8 text-center shadow-[0_18px_42px_-26px_rgba(18,31,24,0.18)]"
        >
          <div className="mx-auto flex justify-center">
            <RawPebbleCharacter variant="default" size={72} interactive />
          </div>
          <h1 className="mt-4 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#121F18]">
            내 공간
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#53635A] break-keep">
            신청한 웰니스 일정과 호스트 세션을 한곳에서 관리하세요.
          </p>
          <button
            type="button"
            data-testid="my-kakao-login-btn"
            onClick={() => openAuthModal("", "/my")}
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#FEE500] text-[14.5px] font-bold text-[#191919] transition-colors hover:bg-[#F5DC00]"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#191919"
                d="M12 3C6.477 3 2 6.463 2 10.735c0 2.748 1.825 5.16 4.572 6.535-.199.742-.723 2.69-.828 3.106-.13.516.189.509.398.37.164-.109 2.607-1.771 3.662-2.487.705.1 1.437.152 2.196.152 5.523 0 10-3.463 10-7.676C22 6.463 17.523 3 12 3z"
              />
            </svg>
            카카오로 1초 로그인
          </button>
        </div>
      </div>
    );
  }

  const openProfileEditor = () => {
    setDisplayNameInput(currentUser.displayName);
    setPhoneInput(currentUser.emergencyContact);
    setEditingProfile(true);
  };

  const handleSaveMyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateMyProfile({
      displayName: displayNameInput.trim(),
      emergencyContact: normalizeKrPhone(phoneInput),
    });
    setEditingProfile(false);
  };

  const openHostSettings = () => {
    if (!myHostProfile) return;
    setHostName(myHostProfile.name);
    setHostHandle(myHostProfile.handle);
    setHostTagline(myHostProfile.tagline);
    setHostInsta(myHostProfile.instagramHandle);
    setHostRegion(myHostProfile.homeRegion);
    setHostAvatarUrl(myHostProfile.avatarUrl ?? "");
    setHostDefaultPayout(
      myHostProfile.defaultPayoutAccount || myHostProfile.bankInfo || ""
    );
    setHostDefaultOpenchat(myHostProfile.defaultOpenchatUrl ?? "");
    setHostSettingsOpen(true);
  };

  const handleHostAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadHostAvatar(file);
      if (url) {
        setHostAvatarUrl(url);
      }
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveHostSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myHostProfile) return;
    if (hostDefaultOpenchat.trim() && !isValidHttpsUrl(hostDefaultOpenchat.trim())) {
      showToast("기본 오픈채팅방 링크는 https:// URL이어야 합니다.", "error");
      return;
    }
    setSavingHost(true);
    try {
      const res = await updateHostProfile({
        name: hostName.trim(),
        handle: hostHandle.trim(),
        tagline: hostTagline.trim(),
        instagramHandle: hostInsta.trim(),
        homeRegion: hostRegion.trim(),
        avatarUrl: hostAvatarUrl.trim(),
        defaultPayoutAccount: hostDefaultPayout.trim(),
        bankInfo: hostDefaultPayout.trim(),
        defaultOpenchatUrl: hostDefaultOpenchat.trim(),
        defaultPaymentLink: "",
      });
      if (res.ok) setHostSettingsOpen(false);
    } finally {
      setSavingHost(false);
    }
  };

  const handleCopyCrewInviteLink = async () => {
    if (!myHostProfile) return;
    const url = `${window.location.origin}/@${myHostProfile.handle}?join=1`;
    const ok = await copyTextSafely(url);
    showToast(
      ok ? "정회원 전용 초대 링크가 복사되었습니다." : "복사에 실패했습니다.",
      ok ? "volt" : "error"
    );
  };

  const handleReviewCrew = async (
    memberId: string,
    nextStatus: "active" | "rejected" | "inactive"
  ) => {
    setBusyCrewId(memberId);
    try {
      await reviewCrewMember(memberId, { status: nextStatus });
    } finally {
      setBusyCrewId(null);
    }
  };

  const handleCopyHostInviteLink = async (sess: SessionItem) => {
    const url = `${window.location.origin.replace(/\/+$/, "")}${getSessionSharePath(sess)}`;
    const ok = await copyTextSafely(url);
    showToast(
      ok ? "초대 링크 복사 완료" : "복사에 실패했습니다.",
      ok ? "dark" : "error"
    );
  };

  const activeTab = tab === "host" && hasHostAccess ? "host" : "schedule";

  return (
    <div className="min-h-screen bg-[#FAFBF9]">
      <div className="mx-auto max-w-[980px] px-4 py-6 pb-24 sm:px-7 sm:py-9 lg:pb-16">
        {/* TOP PROFILE HEADER CARD */}
        <header className="rounded-[22px] border border-[#121F18]/[0.08] bg-white p-4 shadow-[0_12px_32px_-22px_rgba(18,31,24,0.16)] sm:px-6 sm:py-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1B4332] font-jakarta text-[15px] font-extrabold text-[#FAFBF9] sm:h-[52px] sm:w-[52px] sm:text-[17px]">
                {currentUser.avatarInitials}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate font-display text-[18px] font-extrabold tracking-[-0.03em] text-[#121F18] sm:text-[21px]">
                    {currentUser.displayName}
                  </h1>
                  {myHostProfile && (
                    <span className="rounded-full bg-[#EEF4F0] px-2.5 py-0.5 font-grotesk text-[11.5px] font-semibold text-[#1B4332]">
                      /@{myHostProfile.handle}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-[12.5px] tabular-nums text-[#53635A]">
                  <span>{currentUser.emergencyContact || "연락처 미등록"}</span>
                  <span className="mx-1.5 text-[#7C8C83]">·</span>
                  <span>
                    예정 <strong className="font-bold text-[#121F18]">{upcomingRegistrations.length}</strong>
                  </span>
                  <span className="mx-1.5 text-[#7C8C83]">·</span>
                  <span>
                    완료 <strong className="font-bold text-[#121F18]">{pastRegistrations.length}</strong>
                  </span>
                  <span className="mx-1.5 text-[#7C8C83]">·</span>
                  <span>
                    구독 <strong className="font-bold text-[#121F18]">{subscribedHosts.length}</strong>
                  </span>
                  {currentUser.totalAttended >= 1 && (
                    <>
                      <span className="mx-1.5 text-[#7C8C83]">·</span>
                      <span
                        data-testid="my-attendance-rate"
                        className="font-semibold text-[#1B4332]"
                      >
                        출석률 <strong className="font-bold">{currentUser.attendanceRate}%</strong>
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:shrink-0">
              <button
                type="button"
                data-testid="my-edit-profile-btn"
                onClick={openProfileEditor}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.12] bg-white px-4 text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332] sm:flex-none"
              >
                내 정보 수정
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.09] bg-[#FAFBF9] px-4 text-[12.5px] font-semibold text-[#53635A] transition-colors hover:border-[#121F18]/25 hover:text-[#121F18] sm:flex-none"
              >
                <LogOut className="h-3.5 w-3.5" />
                로그아웃
              </button>
            </div>
          </div>
        </header>

        {/* INLINE PROFILE EDITOR */}
        {editingProfile && (
          <form
            onSubmit={handleSaveMyProfile}
            data-testid="my-profile-editor-form"
            className="mt-3 grid grid-cols-1 gap-2.5 rounded-[18px] border border-[#1B4332]/20 bg-white p-4 shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)] sm:grid-cols-3"
          >
            <input
              aria-label="이름"
              type="text"
              required
              value={displayNameInput}
              onChange={(e) => setDisplayNameInput(e.target.value)}
              placeholder="이름"
              className={inputCls}
            />
            <input
              aria-label="연락처"
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="연락처 (010-1234-5678)"
              className={`${inputCls} tabular-nums`}
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="inline-flex h-10 flex-1 items-center justify-center rounded-full bg-[#1B4332] px-4 text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
              >
                저장
              </button>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#121F18]/[0.12] bg-white px-4 text-[13px] font-semibold text-[#53635A] transition-colors hover:border-[#121F18]/30 hover:text-[#121F18]"
              >
                취소
              </button>
            </div>
          </form>
        )}

        {/* SEGMENTED PILL TAB BAR + NEW SESSION CTA */}
        <div className="mt-5 flex flex-col gap-3 sm:mt-6 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="내 공간 탭"
            className={`rounded-full border border-[#121F18]/[0.06] bg-[#EEF2EF] p-1 ${
              hasHostAccess ? "grid grid-cols-2 sm:inline-flex" : "inline-flex self-start"
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "schedule"}
              data-testid="my-tab-schedule"
              onClick={() => setTab("schedule")}
              className={`inline-flex h-[36px] items-center justify-center gap-1.5 rounded-full px-4 text-[13px] transition-all ${
                activeTab === "schedule"
                  ? "bg-[#1B4332] font-bold text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.5)]"
                  : "font-semibold text-[#53635A] hover:text-[#121F18]"
              }`}
            >
              <span>내 일정</span>
              <span className="font-grotesk text-[11.5px] tabular-nums opacity-85">
                {myRegistrations.length}
              </span>
            </button>

            {hasHostAccess && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "host"}
                data-testid="my-tab-host"
                onClick={() => setTab("host")}
                className={`inline-flex h-[36px] items-center justify-center gap-1.5 rounded-full px-4 text-[13px] transition-all ${
                  activeTab === "host"
                    ? "bg-[#1B4332] font-bold text-[#FAFBF9] shadow-[0_8px_18px_-10px_rgba(27,67,50,0.5)]"
                    : "font-semibold text-[#53635A] hover:text-[#121F18]"
                }`}
              >
                <span>호스트 관리</span>
                <span className="font-grotesk text-[11.5px] tabular-nums opacity-85">
                  {allHostedSessions.length}
                </span>
                {hasPendingHostActions && (
                  <span
                    aria-label="승인 대기 있음"
                    data-testid="host-pending-dot"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B84A32]"
                  />
                )}
              </button>
            )}
          </div>

          <Link
            href="/new"
            className="hidden h-[38px] items-center gap-1.5 rounded-full bg-[#1B4332] px-[18px] text-[12.5px] font-bold text-[#FAFBF9] shadow-[0_10px_24px_-14px_rgba(27,67,50,0.55)] transition-colors hover:bg-[#245741] sm:inline-flex"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
            세션 만들기
          </Link>
        </div>

        {/* ============================================================
            TAB 1: 내 일정 (GUEST JOURNEY)
        ============================================================ */}
        {activeTab === "schedule" && (
          <div data-testid="my-schedule-panel" className="mt-6 space-y-8">
            {/* 1. 다가오는 세션 */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[16px] font-extrabold tracking-[-0.02em] text-[#121F18]">
                  다가오는 세션
                </h2>
                <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-[#EEF2EF] px-2 font-grotesk text-[11px] font-bold tabular-nums text-[#53635A]">
                  {upcomingRegistrations.length}
                </span>
              </div>

              {upcomingRegistrations.length === 0 ? (
                <div className="rounded-[20px] border border-[#121F18]/[0.08] bg-white px-6 py-10 text-center shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)]">
                  <div className="mx-auto flex justify-center">
                    <RawPebbleCharacter variant="default" size={64} />
                  </div>
                  <p className="mt-3 text-[14.5px] font-bold text-[#121F18]">
                    다가오는 세션 일정이 없어요
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#7C8C83]">
                    전국 웰니스 캘린더에서 함께 움직일 세션을 찾아보세요.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <Link
                      href="/explore"
                      className="inline-flex h-9 items-center rounded-full border border-[#121F18]/[0.12] bg-white px-4 text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
                    >
                      캘린더 둘러보기
                    </Link>
                    <Link
                      href="/new"
                      className="inline-flex h-9 items-center rounded-full bg-[#1B4332] px-4 text-[12.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                    >
                      세션 만들기
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {upcomingRegistrations.map(({ reg, sess, startIso }, idx) => {
                    const st = getStatusLabel(reg.status, sess);
                    const dday = getDdayBadge(startIso, nowMs);
                    const isNextUp = idx === 0;
                    const isPending = reg.status === "pending_payment";
                    const isConfirmed =
                      reg.status === "confirmed" || reg.status === "attended";

                    return (
                      <div
                        key={reg.id}
                        data-testid="my-upcoming-card"
                        className={`flex flex-col justify-between gap-3.5 rounded-[18px] border p-3.5 shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)] transition-colors sm:flex-row sm:items-center sm:p-4 ${
                          isNextUp
                            ? "border-[#1B4332]/22 bg-gradient-to-br from-white to-[#F7FAF8]"
                            : "border-[#121F18]/[0.08] bg-white"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <Link
                            href={`/s/${encodeURIComponent(sess.slug)}`}
                            className="h-[54px] w-[72px] shrink-0 overflow-hidden rounded-[12px] border border-[#121F18]/[0.07] bg-[#EEF2EF] sm:h-[63px] sm:w-[84px]"
                          >
                            <img
                              src={sess.posterUrl || "/posters/print-move-01.jpg"}
                              alt={sess.title}
                              className="h-full w-full object-cover"
                            />
                          </Link>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                  isPending
                                    ? "bg-[#FDF2EF] text-[#B84A32]"
                                    : isNextUp && isConfirmed
                                      ? "bg-[#1B4332] text-[#FAFBF9]"
                                      : "bg-[#EEF4F0] text-[#1B4332]"
                                }`}
                              >
                                {st.label}
                              </span>
                              {dday && (
                                <span className="rounded-full bg-[#EEF4F0] px-2 py-0.5 font-grotesk text-[10.5px] font-bold tabular-nums text-[#1B4332]">
                                  {dday}
                                </span>
                              )}
                              <span className="font-mono text-[11px] font-medium tabular-nums text-[#7C8C83]">
                                {reg.checkinCode}
                              </span>
                            </div>

                            <Link
                              href={`/s/${encodeURIComponent(sess.slug)}`}
                              className="mt-1 block truncate font-display text-[15px] font-extrabold tracking-[-0.02em] text-[#121F18] transition-colors hover:text-[#1B4332]"
                            >
                              {sess.title}
                            </Link>

                            <p className="mt-0.5 truncate text-[12px] tabular-nums text-[#53635A]">
                              {formatSessionDateLong(startIso)} · {sess.locationName}
                            </p>
                          </div>
                        </div>

                        <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:items-center">
                          <button
                            type="button"
                            data-testid="my-open-pass-btn"
                            onClick={() =>
                              setPassTarget({ session: sess, registration: reg })
                            }
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-4 text-[12.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                          >
                            <Ticket className="h-3.5 w-3.5" />
                            디지털 패스
                          </button>
                          <Link
                            href={`/s/${encodeURIComponent(sess.slug)}#photos`}
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.12] bg-white px-3.5 text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
                          >
                            <Camera className="h-3.5 w-3.5 text-[#53635A]" />
                            포토 앨범
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 2. 지난 세션 (아카이브) */}
            {pastRegistrations.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-[16px] font-extrabold tracking-[-0.02em] text-[#121F18]">
                    지난 세션
                  </h2>
                  <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-[#EEF2EF] px-2 font-grotesk text-[11px] font-bold tabular-nums text-[#53635A]">
                    {pastRegistrations.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {pastRegistrations.map(({ reg, sess, startIso }) => {
                    const st = getStatusLabel(reg.status, sess);
                    return (
                      <div
                        key={reg.id}
                        data-testid="my-past-card"
                        className="flex flex-col justify-between gap-3 rounded-[18px] border border-[#121F18]/[0.07] bg-white/85 p-3.5 opacity-90 transition-opacity hover:opacity-100 sm:flex-row sm:items-center sm:p-4"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <Link
                            href={`/s/${encodeURIComponent(sess.slug)}`}
                            className="h-[54px] w-[72px] shrink-0 overflow-hidden rounded-[12px] border border-[#121F18]/[0.06] bg-[#EEF2EF] sm:h-[60px] sm:w-[80px]"
                          >
                            <img
                              src={sess.posterUrl || "/posters/print-move-01.jpg"}
                              alt={sess.title}
                              className="h-full w-full object-cover"
                            />
                          </Link>

                          <div className="min-w-0">
                            <span className="inline-flex rounded-full bg-[#EEF2EF] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#53635A]">
                              {st.label}
                            </span>
                            <Link
                              href={`/s/${encodeURIComponent(sess.slug)}`}
                              className="mt-1 block truncate font-display text-[15px] font-bold text-[#24332B] transition-colors hover:text-[#1B4332]"
                            >
                              {sess.title}
                            </Link>
                            <p className="mt-0.5 truncate text-[12px] tabular-nums text-[#7C8C83]">
                              {formatSessionDateLong(startIso)} · {sess.locationName}
                            </p>
                          </div>
                        </div>

                        <Link
                          href={`/s/${encodeURIComponent(sess.slug)}#photos`}
                          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.12] bg-white px-4 text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
                        >
                          포토 앨범 보기
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 3. 구독 중인 호스트 */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[16px] font-extrabold tracking-[-0.02em] text-[#121F18]">
                  구독 중인 호스트
                </h2>
                <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-[#EEF2EF] px-2 font-grotesk text-[11px] font-bold tabular-nums text-[#53635A]">
                  {subscribedHosts.length}
                </span>
              </div>

              {subscribedHosts.length === 0 ? (
                <div className="rounded-[18px] border border-[#121F18]/[0.07] bg-white px-5 py-6 text-center text-[13px] text-[#7C8C83]">
                  아직 구독 중인 호스트가 없어요.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {subscribedHosts.map((h) => (
                    <Link
                      key={h.id}
                      href={`/@${h.handle}`}
                      className="group flex items-center justify-between gap-3 rounded-[16px] border border-[#121F18]/[0.08] bg-white px-4 py-3 shadow-[0_10px_28px_-20px_rgba(18,31,24,0.14)] transition-colors hover:border-[#1B4332]/30"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {h.avatarUrl ? (
                          <img
                            src={h.avatarUrl}
                            alt={h.name}
                            className="h-10 w-10 shrink-0 rounded-full border border-[#121F18]/[0.08] object-cover"
                          />
                        ) : (
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1B4332] font-grotesk text-[12px] font-bold text-[#FAFBF9]">
                            {h.avatarInitials}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-display text-[14px] font-bold text-[#121F18] transition-colors group-hover:text-[#1B4332]">
                            {h.name}
                          </p>
                          <p className="truncate font-grotesk text-[11.5px] text-[#7C8C83]">
                            /@{h.handle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#7C8C83] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1B4332]" />
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {!hasHostAccess && (
              <div className="rounded-[18px] border border-[#1B4332]/15 bg-[#EEF4F0]/55 px-5 py-4">
                <Link
                  href="/new"
                  className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#1B4332] transition-opacity hover:opacity-80"
                >
                  호스트로 첫 세션 열기 →
                </Link>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 2: 호스트 관리 (HOST COMMAND CENTER)
        ============================================================ */}
        {activeTab === "host" && hasHostAccess && (
          <div data-testid="my-host-panel" className="mt-6 space-y-8">
            {/* PENDING CREW APPROVAL ALERT BAR */}
            {pendingCrewCount > 0 && (
              <div
                data-testid="my-host-pending-crew-banner"
                className="flex flex-wrap items-center justify-between gap-2.5 rounded-[16px] border border-[#B84A32]/25 bg-[#FDF2EF] px-4 py-3 text-[13px]"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-[#B84A32]"
                    aria-hidden="true"
                  />
                  <p className="font-bold tabular-nums text-[#121F18]">
                    정회원 승인 대기{" "}
                    <span className="text-[#B84A32]">{pendingCrewCount}명</span>이 있어요
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="my-host-pending-crew-jump-btn"
                  onClick={() => {
                    setMemberSubTabOverride("crew");
                    window.requestAnimationFrame(() => {
                      document
                        .querySelector('[data-testid="host-members-section"]')
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    });
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#1B4332] px-3.5 py-1.5 text-[12px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                >
                  바로 확인 →
                </button>
              </div>
            )}

            {/* 1. HOST PROFILE BANNER (NO BANK / PAYMENT LINK TEXT) */}
            {myHostProfile && (
              <div className="space-y-3">
                <div
                  data-testid="host-profile-banner"
                  className="flex flex-col justify-between gap-4 rounded-[20px] border border-[#1B4332]/15 bg-white p-4 shadow-[0_12px_32px_-22px_rgba(18,31,24,0.16)] sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="shrink-0">
                      {myHostProfile.avatarUrl ? (
                        <img
                          src={myHostProfile.avatarUrl}
                          alt={myHostProfile.name}
                          data-testid="host-profile-avatar-img"
                          className="h-12 w-12 rounded-full border border-[#121F18]/[0.10] object-cover"
                        />
                      ) : (
                        <RawPebbleCharacter variant="default" size={44} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-display text-[16px] font-extrabold text-[#121F18]">
                          {myHostProfile.name}
                        </p>
                        <span className="rounded-full bg-[#EEF4F0] px-2.5 py-0.5 font-grotesk text-[11.5px] font-semibold text-[#1B4332]">
                          /@{myHostProfile.handle}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[12.5px] text-[#53635A]">
                        {myHostProfile.homeRegion || "전국"} ·{" "}
                        {myHostProfile.tagline ||
                          "나만의 웰니스 커뮤니티를 운영해 보세요"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <Link
                      href={`/@${myHostProfile.handle}`}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-full border border-[#121F18]/[0.12] bg-white px-4 text-[12.5px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332] sm:flex-none"
                    >
                      내 캘린더 홈
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      data-testid="open-host-settings-btn"
                      onClick={openHostSettings}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-4 text-[12.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] sm:flex-none"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      호스트 프로필 설정
                    </button>
                  </div>
                </div>

                {/* INLINE HOST PROFILE SETTINGS (5 PROFILE FIELDS ONLY) */}
                {hostSettingsOpen && (
                  <form
                    onSubmit={handleSaveHostSettings}
                    data-testid="host-settings-form"
                    className="space-y-4 rounded-[20px] border border-[#1B4332]/20 bg-white p-5 shadow-[0_14px_34px_-22px_rgba(18,31,24,0.18)]"
                  >
                    <div className="flex items-center justify-between border-b border-[#121F18]/[0.07] pb-3">
                      <h3 className="font-display text-[15px] font-extrabold text-[#121F18]">
                        호스트 프로필 설정
                      </h3>
                      <button
                        type="button"
                        onClick={() => setHostSettingsOpen(false)}
                        className="rounded-full p-1 text-[#53635A] transition-colors hover:bg-[#EEF2EF] hover:text-[#121F18]"
                        aria-label="설정 닫기"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Crew Logo / Avatar Upload */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#121F18]/[0.07] bg-[#FAFBF9] px-3.5 py-3">
                      <div className="flex items-center gap-3">
                        {hostAvatarUrl ? (
                          <img
                            src={hostAvatarUrl}
                            alt="크루 로고 미리보기"
                            className="h-12 w-12 shrink-0 rounded-full border border-[#121F18]/[0.10] object-cover"
                          />
                        ) : (
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1B4332] font-grotesk text-[13px] font-bold text-[#FAFBF9]">
                            {myHostProfile.avatarInitials}
                          </span>
                        )}
                        <div>
                          <p className="text-[12.5px] font-bold text-[#121F18]">
                            크루 로고 · 아바타 이미지
                          </p>
                          <p className="text-[11px] text-[#7C8C83]">
                            /@{myHostProfile.handle} · 초대장 호스트 카드에 표시됩니다
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          ref={hostAvatarInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          onChange={handleHostAvatarUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          data-testid="host-avatar-upload-btn"
                          disabled={uploadingAvatar}
                          onClick={() => hostAvatarInputRef.current?.click()}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#1B4332]/25 bg-white px-3 text-[11.5px] font-bold text-[#1B4332] transition-colors hover:bg-[#EEF4F0] disabled:opacity-50"
                        >
                          {uploadingAvatar ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          <span>{hostAvatarUrl ? "로고 변경" : "로고 업로드"}</span>
                        </button>
                        {hostAvatarUrl && (
                          <button
                            type="button"
                            onClick={() => setHostAvatarUrl("")}
                            className="inline-flex h-8 items-center rounded-full border border-[#121F18]/[0.10] bg-white px-2.5 text-[11.5px] font-semibold text-[#7C8C83] hover:text-[#B84A32]"
                          >
                            삭제
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11.5px] font-bold text-[#53635A]">
                          호스트명
                        </label>
                        <input
                          aria-label="호스트명"
                          data-testid="host-setting-name"
                          type="text"
                          required
                          value={hostName}
                          onChange={(e) => setHostName(e.target.value)}
                          placeholder="호스트명"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px] font-bold text-[#53635A]">
                          핸들
                        </label>
                        <input
                          aria-label="핸들"
                          data-testid="host-setting-handle"
                          type="text"
                          required
                          value={hostHandle}
                          onChange={(e) => setHostHandle(e.target.value)}
                          placeholder="handle"
                          className={`${inputCls} font-grotesk`}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11.5px] font-bold text-[#53635A]">
                          한 줄 소개
                        </label>
                        <input
                          aria-label="한 줄 소개"
                          data-testid="host-setting-tagline"
                          type="text"
                          value={hostTagline}
                          onChange={(e) => setHostTagline(e.target.value)}
                          placeholder="한 줄 소개"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px] font-bold text-[#53635A]">
                          활동 지역
                        </label>
                        <input
                          aria-label="활동 지역"
                          data-testid="host-setting-region"
                          type="text"
                          value={hostRegion}
                          onChange={(e) => setHostRegion(e.target.value)}
                          placeholder="활동 지역 (예: 서울 서초)"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px] font-bold text-[#53635A]">
                          인스타그램
                        </label>
                        <input
                          aria-label="인스타그램"
                          data-testid="host-setting-insta"
                          type="text"
                          value={hostInsta}
                          onChange={(e) => setHostInsta(e.target.value)}
                          placeholder="@instagram"
                          className={inputCls}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11.5px] font-bold text-[#53635A]">
                          기본 정산 계좌 (유료·보증금 세션 생성 시 자동 불러오기)
                        </label>
                        <input
                          aria-label="기본 정산 계좌"
                          data-testid="host-setting-payout-account"
                          type="text"
                          value={hostDefaultPayout}
                          onChange={(e) => setHostDefaultPayout(e.target.value)}
                          placeholder="예: 카카오뱅크 3333-00-0000000 김호진"
                          className={inputCls}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11.5px] font-bold text-[#53635A]">
                          기본 오픈채팅방 링크 (새 세션 생성 시 자동 불러오기)
                        </label>
                        <input
                          aria-label="기본 오픈채팅방 링크"
                          data-testid="host-setting-openchat-url"
                          type="url"
                          value={hostDefaultOpenchat}
                          onChange={(e) => setHostDefaultOpenchat(e.target.value)}
                          placeholder="https://open.kakao.com/o/..."
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setHostSettingsOpen(false)}
                        className="inline-flex h-10 items-center justify-center rounded-full border border-[#121F18]/[0.12] bg-white px-4 text-[13px] font-semibold text-[#53635A] transition-colors hover:border-[#121F18]/30 hover:text-[#121F18]"
                      >
                        취소
                      </button>
                      <button
                        type="submit"
                        disabled={savingHost}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-5 text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-50"
                      >
                        {savingHost ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        {savingHost ? "저장 중" : "저장"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* 2. 내가 여는 세션 (예정 / 지난 / 전체 필터 + 4:3 포스터 썸네일) */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-[16px] font-extrabold tracking-[-0.02em] text-[#121F18]">
                    내가 여는 세션
                  </h2>
                  <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-[#EEF2EF] px-2 font-grotesk text-[11px] font-bold tabular-nums text-[#53635A]">
                    {allHostedSessions.length}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {(
                    [
                      {
                        id: "upcoming",
                        label: `다가오는 ${upcomingHosted.length}`,
                      },
                      { id: "past", label: `지난 ${pastHosted.length}` },
                      { id: "all", label: "전체" },
                    ] as Array<{ id: HostSessionFilter; label: string }>
                  ).map((f) => {
                    const active = activeHostFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        data-testid={`host-filter-${f.id}`}
                        onClick={() => setHostSessionFilterOverride(f.id)}
                        className={`h-8 rounded-full px-3 text-[11.5px] tabular-nums transition-colors ${
                          active
                            ? "bg-[#1B4332] font-bold text-[#FAFBF9]"
                            : "border border-[#121F18]/[0.09] bg-white font-semibold text-[#53635A] hover:border-[#1B4332]/35 hover:text-[#121F18]"
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredHostedSessions.length === 0 ? (
                <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white px-6 py-9 text-center">
                  <p className="text-[13.5px] font-semibold text-[#53635A]">
                    {activeHostFilter === "upcoming"
                      ? "예정된 세션이 아직 없어요."
                      : activeHostFilter === "past"
                        ? "지난 세션 기록이 없어요."
                        : "아직 만든 세션이 없어요."}
                  </p>
                  <Link
                    href="/new"
                    className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1B4332] px-4 text-[12.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    새 세션 만들기
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredHostedSessions.map((sess) => {
                    const counts = getSessionCounts(sess.id);
                    const isMine = Boolean(
                      myHostProfile && sess.hostId === myHostProfile.id
                    );
                    const confirmingDel = confirmDeleteSessionId === sess.id;
                    const startIso = getEffectiveSessionStart(sess, nowMs);

                    return (
                      <div
                        key={sess.id}
                        data-testid="my-hosted-session-card"
                        className="flex flex-col justify-between gap-3.5 rounded-[18px] border border-[#121F18]/[0.08] bg-white p-3.5 shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)] sm:flex-row sm:items-center sm:p-4"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <Link
                            href={`/manage/${sess.id}`}
                            className="h-[54px] w-[72px] shrink-0 overflow-hidden rounded-[12px] border border-[#121F18]/[0.07] bg-[#EEF2EF] sm:h-[63px] sm:w-[84px]"
                          >
                            <img
                              src={sess.posterUrl || "/posters/print-move-01.jpg"}
                              alt={sess.title}
                              className="h-full w-full object-cover"
                            />
                          </Link>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full bg-[#EEF4F0] px-2.5 py-0.5 font-grotesk text-[10.5px] font-bold tabular-nums text-[#1B4332]">
                                확정 {counts.confirmed}/{sess.capacity}명
                              </span>
                              {counts.pending > 0 && (
                                <span className="rounded-full bg-[#FDF2EF] px-2.5 py-0.5 text-[10.5px] font-bold tabular-nums text-[#B84A32]">
                                  승인 대기 {counts.pending}
                                </span>
                              )}
                              {sess.visibility === "members_only" ? (
                                <span className="rounded-full bg-[#1B4332] px-2.5 py-0.5 text-[10.5px] font-bold text-[#FAFBF9]">
                                  정회원 전용
                                </span>
                              ) : (
                                <span className="rounded-full bg-[#EEF2EF] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#53635A]">
                                  {sess.isPublicExplore === false
                                    ? "링크 전용"
                                    : "공개 캘린더"}
                                </span>
                              )}
                              {!isMine && (
                                <span className="rounded-full border border-[#121F18]/[0.10] bg-[#FAFBF9] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#53635A]">
                                  공동 호스트
                                </span>
                              )}
                            </div>

                            <Link
                              href={`/manage/${sess.id}`}
                              className="mt-1 block truncate font-display text-[15px] font-extrabold tracking-[-0.02em] text-[#121F18] transition-colors hover:text-[#1B4332]"
                            >
                              {sess.title}
                            </Link>

                            <p className="mt-0.5 truncate text-[12px] tabular-nums text-[#53635A]">
                              {formatSessionDate(startIso)} · {sess.locationName} ·{" "}
                              {formatPriceLabel(sess.pricingType, sess.priceKrw)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                          {confirmingDel ? (
                            <div className="flex items-center gap-1.5 rounded-full border border-[#B84A32]/30 bg-[#FDF2EF] px-3 py-1.5 text-[12px]">
                              <span className="font-bold text-[#B84A32]">
                                삭제할까요?
                              </span>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSessionId(null)}
                                className="rounded-full border border-[#121F18]/[0.12] bg-white px-2.5 py-0.5 font-semibold text-[#53635A] hover:text-[#121F18]"
                              >
                                취소
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteSession(sess.id);
                                  setConfirmDeleteSessionId(null);
                                }}
                                className="rounded-full bg-[#B84A32] px-2.5 py-0.5 font-bold text-white hover:opacity-90"
                              >
                                삭제
                              </button>
                            </div>
                          ) : (
                            <>
                              <Link
                                href={`/manage/${sess.id}`}
                                className="inline-flex h-9 items-center rounded-full bg-[#1B4332] px-4 text-[12px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                              >
                                운영 룸
                              </Link>
                              <button
                                type="button"
                                onClick={() => void handleCopyHostInviteLink(sess)}
                                className="inline-flex h-9 items-center gap-1 rounded-full border border-[#121F18]/[0.12] bg-white px-3 text-[12px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
                              >
                                <Copy className="h-3.5 w-3.5 text-[#53635A]" />
                                링크 복사
                              </button>
                              {isMine && (
                                <Link
                                  href={`/new?copy=${sess.id}`}
                                  data-testid={`my-copy-session-${sess.id}`}
                                  className="inline-flex h-9 items-center gap-1 rounded-full border border-[#121F18]/[0.12] bg-white px-3 text-[12px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
                                >
                                  <CopyPlus className="h-3.5 w-3.5 text-[#53635A]" />
                                  복제
                                </Link>
                              )}
                              {isMine && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSessionId(sess.id)}
                                  aria-label="세션 삭제"
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#121F18]/[0.10] bg-white text-[#7C8C83] transition-colors hover:border-[#B84A32]/40 hover:bg-[#FDF2EF] hover:text-[#B84A32]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 3. 통합 멤버 관리 단일 섹션 (안 A: [참여 기록 | 정회원] 미니 탭) */}
            <section
              data-testid="host-members-section"
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-[16px] font-extrabold tracking-[-0.02em] text-[#121F18]">
                    멤버 관리
                  </h2>
                  <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-[#EEF2EF] px-2 font-grotesk text-[11px] font-bold tabular-nums text-[#53635A]">
                    {uniqueMemberCount}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {myHostProfile && (
                    <button
                      type="button"
                      data-testid="copy-crew-invite-link-btn"
                      onClick={() => void handleCopyCrewInviteLink()}
                      className="inline-flex h-[34px] items-center gap-1.5 rounded-full border border-[#1B4332]/25 bg-white px-3.5 text-[12px] font-bold text-[#1B4332] transition-colors hover:bg-[#EEF4F0]"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>정회원 전용 초대 링크 복사</span>
                    </button>
                  )}

                  {/* 2-Tab Mini Switcher */}
                  <div
                    role="tablist"
                    aria-label="멤버 관리 하위 탭"
                    className="inline-flex items-center rounded-full border border-[#121F18]/[0.06] bg-[#EEF2EF] p-0.5"
                  >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeMemberSubTab === "crm"}
                    data-testid="host-members-tab-crm"
                    onClick={() => setMemberSubTabOverride("crm")}
                    className={`inline-flex h-[30px] items-center gap-1 rounded-full px-3 text-[12px] transition-all ${
                      activeMemberSubTab === "crm"
                        ? "bg-white font-bold text-[#121F18] shadow-xs"
                        : "font-semibold text-[#53635A] hover:text-[#121F18]"
                    }`}
                  >
                    <span>참여 기록 ({regularMembersCrm.length})</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeMemberSubTab === "crew"}
                    data-testid="host-members-tab-crew"
                    onClick={() => setMemberSubTabOverride("crew")}
                    className={`inline-flex h-[30px] items-center gap-1.5 rounded-full px-3 text-[12px] transition-all ${
                      activeMemberSubTab === "crew"
                        ? "bg-white font-bold text-[#121F18] shadow-xs"
                        : "font-semibold text-[#53635A] hover:text-[#121F18]"
                    }`}
                  >
                    <span>정회원 ({hostCrewMembers.length})</span>
                    {pendingCrewCount > 0 && (
                      <span
                        aria-label="정회원 승인 대기"
                        className="h-1.5 w-1.5 rounded-full bg-[#B84A32]"
                      />
                    )}
                  </button>
                </div>
                </div>
              </div>

              {/* SUB-TAB 1: 참여 기록 (CRM) */}
              {activeMemberSubTab === "crm" && (
                <div
                  data-testid="host-crm-members-panel"
                  className="overflow-hidden rounded-[18px] border border-[#121F18]/[0.08] bg-white shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)]"
                >
                  {regularMembersCrm.length === 0 ? (
                    <p className="px-5 py-8 text-center text-[13px] text-[#7C8C83]">
                      아직 세션 참여 기록이 없어요.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#121F18]/[0.06]">
                      {regularMembersCrm.slice(0, 30).map((m) => {
                        const rate =
                          m.attended + m.noshow === 0
                            ? 100
                            : Math.round(
                                (m.attended / (m.attended + m.noshow)) * 100
                              );
                        return (
                          <div
                            key={m.userId}
                            className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 text-[13px]"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1B4332] font-grotesk text-[11px] font-bold text-[#FAFBF9]">
                                {m.initials}
                              </span>
                              <span className="truncate font-bold text-[#121F18]">
                                {m.name}
                              </span>
                              {m.total >= 2 && (
                                <span className="rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[10.5px] font-bold text-[#1B4332]">
                                  단골
                                </span>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-3 font-grotesk text-[12px] tabular-nums text-[#53635A]">
                              <span>{m.total}회 참여</span>
                              <span>출석 {m.attended}</span>
                              <span className="font-bold text-[#1B4332]">{rate}%</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* SUB-TAB 2: 정회원 (CREW MEMBERS) */}
              {activeMemberSubTab === "crew" && (
                <div
                  data-testid="host-crew-members-section"
                  className="overflow-hidden rounded-[18px] border border-[#121F18]/[0.08] bg-white shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)]"
                >
                  {hostCrewMembers.length === 0 ? (
                    <p className="px-5 py-8 text-center text-[13px] text-[#7C8C83]">
                      신청 대기 중이거나 등록된 정회원이 없어요.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#121F18]/[0.06]">
                      {hostCrewMembers.map((m) => {
                        const isBusy = busyCrewId === m.id;
                        return (
                          <div
                            key={m.id}
                            className="flex flex-col justify-between gap-3 px-4 py-3.5 text-[13px] sm:flex-row sm:items-center"
                          >
                            <div className="flex min-w-0 items-start gap-3">
                              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1B4332] font-grotesk text-[11px] font-bold text-[#FAFBF9]">
                                {m.memberInitials}
                              </span>
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-bold text-[#121F18]">
                                    {m.memberName}
                                  </span>
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                      m.status === "pending"
                                        ? "bg-[#FDF2EF] text-[#B84A32]"
                                        : "bg-[#EEF4F0] text-[#1B4332]"
                                    }`}
                                  >
                                    {m.status === "pending" ? "승인 대기" : "정회원"}
                                  </span>
                                </div>
                                {m.joinAnswer && (
                                  <p className="text-[12px] leading-relaxed text-[#53635A] break-keep">
                                    {m.joinAnswer}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              {m.status === "pending" ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleReviewCrew(m.id, "active")}
                                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[#1B4332] px-3.5 text-[12px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-50"
                                  >
                                    {isBusy ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Check className="h-3 w-3" />
                                    )}
                                    승인
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void handleReviewCrew(m.id, "rejected")
                                    }
                                    className="inline-flex h-8 items-center rounded-full border border-[#121F18]/[0.12] bg-white px-3 text-[12px] font-semibold text-[#53635A] transition-colors hover:border-[#B84A32]/40 hover:text-[#B84A32] disabled:opacity-50"
                                  >
                                    거절
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleReviewCrew(m.id, "inactive")
                                  }
                                  className="inline-flex h-8 items-center rounded-full border border-[#121F18]/[0.10] bg-[#FAFBF9] px-3 text-[11.5px] font-semibold text-[#7C8C83] transition-colors hover:border-[#B84A32]/40 hover:text-[#B84A32] disabled:opacity-50"
                                >
                                  해제
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ============================================================
            ADMIN ONLY: 운영자 문의함 (패스 신청 내역)
        ============================================================ */}
        {isAdminUser && (
          <section
            data-testid="admin-inquiries-section"
            className="mt-8 rounded-[22px] border border-[#1B4332]/20 bg-white p-5 shadow-[0_14px_34px_-22px_rgba(18,31,24,0.18)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex rounded-full bg-[#1B4332] px-2.5 py-0.5 font-jakarta text-[10px] font-extrabold uppercase tracking-[0.06em] text-[#FAFBF9]">
                  ADMIN
                </span>
                <h2 className="font-display text-[16px] font-extrabold tracking-[-0.02em] text-[#121F18]">
                  패스 사전 신청 내역
                </h2>
                <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-[#EEF2EF] px-2 font-grotesk text-[11px] font-bold tabular-nums text-[#53635A]">
                  {adminPlanInquiries.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => void fetchAdminInquiries()}
                disabled={adminLoading}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#121F18]/[0.11] bg-[#FAFBF9] px-3 text-[12px] font-semibold text-[#53635A] transition-colors hover:border-[#1B4332]/35 hover:text-[#1B4332] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${adminLoading ? "animate-spin" : ""}`}
                />
                <span>새로고침</span>
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-[16px] border border-[#121F18]/[0.08] bg-[#FAFBF9]">
              {adminPlanInquiries.length === 0 ? (
                <p className="px-4 py-8 text-center text-[13px] text-[#7C8C83]">
                  아직 접수된 패스 신청이 없습니다.
                </p>
              ) : (
                <div className="divide-y divide-[#121F18]/[0.06]">
                  {adminPlanInquiries.map((item) => (
                    <div key={item.id} className="space-y-1.5 bg-white px-4 py-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332]">
                            {formatPlanTierLabel(item.plan_tier)}
                          </span>
                          <span className="text-[13.5px] font-bold text-[#121F18]">
                            {item.host_name}
                          </span>
                          <span className="font-grotesk text-[12px] font-medium text-[#53635A]">
                            {item.contact_info}
                          </span>
                        </div>
                        <span className="font-grotesk text-[11px] tabular-nums text-[#7C8C83]">
                          {formatInquiryTime(item.created_at)}
                        </span>
                      </div>
                      {item.memo && (
                        <p className="whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#53635A] break-keep">
                          {item.memo}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {passTarget && (
          <CheckinPassModal
            session={passTarget.session}
            host={getHostById(passTarget.session.hostId)}
            registration={passTarget.registration}
            onClose={() => setPassTarget(null)}
          />
        )}
      </div>
    </div>
  );
}

export default function MySpacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[72vh] items-center justify-center bg-[#FAFBF9] px-4 py-20 text-center text-sm text-[#53635A]">
          불러오는 중...
        </div>
      }
    >
      <MySpaceContent />
    </Suspense>
  );
}
