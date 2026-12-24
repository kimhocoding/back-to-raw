"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Camera,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  LogOut,
  Plus,
  Settings,
  Ticket,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  formatPriceLabel,
  formatSessionDate,
  getEffectiveSessionStart,
  getStatusLabel,
  isValidHttpsUrl,
  normalizeKrPhone,
} from "@/lib/format";
import { RegistrationItem, SessionItem } from "@/lib/types";
import { CheckinPassModal } from "@/components/CheckinPassModal";

function MySpaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const {
    hydrated,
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
    reviewCrewMember,
    cloneSession,
    deleteSession,
    signOut,
    openAuthModal,
    showToast,
  } = useApp();

  const myOwnedSessions = useMemo(() => {
    if (!myHostProfile) return [];
    return sessions
      .filter((s) => s.hostId === myHostProfile.id)
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  }, [myHostProfile, sessions]);

  const hasHostAccess = Boolean(
    myHostProfile || myOwnedSessions.length > 0 || coHostedSessions.length > 0
  );

  const [tab, setTab] = useState<"schedule" | "host">(
    tabParam === "host" && hasHostAccess ? "host" : "schedule"
  );
  const [passTarget, setPassTarget] = useState<{
    session: SessionItem;
    registration: RegistrationItem;
  } | null>(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [displayNameInput, setDisplayNameInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");

  const [hostSettingsOpen, setHostSettingsOpen] = useState(false);
  const [hostName, setHostName] = useState("");
  const [hostHandle, setHostHandle] = useState("");
  const [hostTagline, setHostTagline] = useState("");
  const [hostInsta, setHostInsta] = useState("");
  const [hostRegion, setHostRegion] = useState("");
  const [hostBank, setHostBank] = useState("");
  const [hostPayLink, setHostPayLink] = useState("");
  const [savingHost, setSavingHost] = useState(false);

  // 2-step inline delete session & crew review busy state
  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(
    null
  );
  const [busyCrewId, setBusyCrewId] = useState<string | null>(null);

  const myRegistrations = useMemo(() => {
    if (!isAuthenticated) return [];
    return registrations
      .filter((r) => r.userId === currentUser.id && r.status !== "cancelled")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [isAuthenticated, registrations, currentUser.id]);

  const subscribedHosts = useMemo(
    () => hosts.filter((h) => followedHostIds.includes(h.id)),
    [hosts, followedHostIds]
  );

  // P0: Host Crew Members (pending + active) for members_only closed loop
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

  const hasMembersOnlySessions = myOwnedSessions.some(
    (s) => s.visibility === "members_only"
  );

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

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-[1040px] px-4 py-20 text-center text-sm text-[#8E9298]">
        불러오는 중...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="dawn-mist-bg min-h-[70vh] bg-[#FCFCFB]">
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <div className="soft-card rounded-[20px] p-8 space-y-5">
            <h1 className="font-display text-[22px] font-bold text-[#141618]">
              내 공간
            </h1>
            <button
              type="button"
              onClick={() => openAuthModal("", "/my")}
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#FEE500] text-[14px] font-bold text-[#191919] transition-colors hover:bg-[#F5DC00]"
            >
              카카오로 1초 로그인
            </button>
          </div>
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
    setHostBank(myHostProfile.bankInfo);
    setHostPayLink(myHostProfile.defaultPaymentLink || "");
    setHostSettingsOpen(true);
  };

  const handleSaveHostSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hostPayLink.trim() && !isValidHttpsUrl(hostPayLink.trim())) {
      showToast("송금 링크는 https:// URL이어야 합니다.", "error");
      return;
    }
    setSavingHost(true);
    try {
      const res = await updateHostProfile({
        name: hostName,
        handle: hostHandle,
        tagline: hostTagline,
        instagramHandle: hostInsta,
        homeRegion: hostRegion,
        bankInfo: hostBank,
        defaultPaymentLink: hostPayLink.trim(),
      });
      if (res.ok) setHostSettingsOpen(false);
    } finally {
      setSavingHost(false);
    }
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

  const activeTab = tab === "host" && hasHostAccess ? "host" : "schedule";

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8 pb-20 sm:px-6 sm:py-12">
      {/* HEADER */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#141618]/[0.08] pb-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#141618] font-jakarta text-[15px] font-extrabold text-white">
            {currentUser.avatarInitials}
          </span>
          <div>
            <h1 className="font-display text-[22px] font-bold tracking-[-0.03em] text-[#141618]">
              {currentUser.displayName}
            </h1>
            <p className="text-[12.5px] text-[#5E646B] tabular-nums">
              {currentUser.emergencyContact || "연락처 미등록"}
              {myHostProfile && ` · /@${myHostProfile.handle}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openProfileEditor}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#141618]/[0.12] bg-white px-3.5 text-[12px] font-semibold text-[#141618] transition-colors hover:border-[#141618]"
          >
            <Settings className="h-3.5 w-3.5" />
            내 정보
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#141618]/[0.08] bg-white px-3.5 text-[12px] font-semibold text-[#5E646B] transition-colors hover:border-[#141618] hover:text-[#141618]"
          >
            <LogOut className="h-3.5 w-3.5" />
            로그아웃
          </button>
        </div>
      </header>

      {/* PROFILE EDITOR */}
      {editingProfile && (
        <form
          onSubmit={handleSaveMyProfile}
          className="mt-4 grid grid-cols-1 gap-3 rounded-[6px] border border-[#0E0F10] bg-[#F5F4F0] p-4 sm:grid-cols-3"
        >
          <input
            aria-label="이름"
            type="text"
            required
            value={displayNameInput}
            onChange={(e) => setDisplayNameInput(e.target.value)}
            placeholder="이름"
            className="h-9 w-full rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[13px]"
          />
          <input
            aria-label="연락처"
            type="tel"
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="010-1234-5678"
            className="h-9 w-full rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[13px] tabular-nums"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="h-9 flex-1 rounded-[6px] bg-[#0E0F10] text-[12.5px] font-bold text-white hover:bg-[#E8451E]"
            >
              저장
            </button>
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="h-9 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12.5px] font-semibold text-[#5A5D62]"
            >
              취소
            </button>
          </div>
        </form>
      )}

      {/* 2 TABS */}
      <div className="mt-6 flex items-center justify-between border-b border-[#141618]/[0.08]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="my-tab-schedule"
            onClick={() => setTab("schedule")}
            className={`min-h-[42px] border-b-2 px-4 text-[13.5px] font-bold transition-colors ${
              activeTab === "schedule"
                ? "border-[#3B7A5E] text-[#141618]"
                : "border-transparent text-[#5E646B] hover:text-[#141618]"
            }`}
          >
            내 일정 ({myRegistrations.length})
          </button>

          {hasHostAccess && (
            <button
              type="button"
              data-testid="my-tab-host"
              onClick={() => setTab("host")}
              className={`min-h-[42px] border-b-2 px-4 text-[13.5px] font-bold transition-colors ${
                activeTab === "host"
                  ? "border-[#3B7A5E] text-[#141618]"
                  : "border-transparent text-[#5E646B] hover:text-[#141618]"
              }`}
            >
              호스트 관리 ({myOwnedSessions.length + coHostedSessions.length})
            </button>
          )}
        </div>

        <Link
          href="/new"
          className="inline-flex h-9 items-center gap-1 rounded-full bg-[#141618] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#3B7A5E]"
        >
          <Plus className="h-3.5 w-3.5" />
          세션 만들기
        </Link>
      </div>

      {/* TAB 1: MY SCHEDULE */}
      {activeTab === "schedule" && (
        <div className="mt-6 space-y-10">
          <section className="space-y-3">
            <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
              신청한 세션
            </h2>

            {myRegistrations.length === 0 ? (
              <div className="rounded-[10px] border border-[#E6E3DC] bg-white px-6 py-10 text-center">
                <p className="text-[13.5px] font-bold text-[#0E0F10]">
                  신청한 세션이 없습니다.
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <Link
                    href="/explore"
                    className="inline-flex h-9 items-center rounded-[8px] border border-[#D8D4CA] bg-white px-4 text-[12.5px] font-semibold text-[#0E0F10]"
                  >
                    캘린더
                  </Link>
                  <Link
                    href="/new"
                    className="inline-flex h-9 items-center rounded-[8px] bg-[#0B0C0B] px-4 text-[12.5px] font-bold text-white hover:bg-[#E8451E]"
                  >
                    세션 만들기
                  </Link>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#141618]/[0.06] overflow-hidden rounded-[16px] border border-[#141618]/[0.07] bg-white shadow-[0_10px_28px_-14px_rgba(20,22,24,0.06)]">
                {myRegistrations.map((reg) => {
                  const sess = getSessionById(reg.sessionId);
                  if (!sess) return null;
                  const st = getStatusLabel(reg.status, sess);
                  return (
                    <div
                      key={reg.id}
                      className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <Link
                          href={`/s/${encodeURIComponent(sess.slug)}`}
                          className="h-14 w-[74px] shrink-0 overflow-hidden rounded-[4px] border border-[#E6E5E0] bg-[#F5F4F0]"
                        >
                          <img
                            src={sess.posterUrl || "/posters/run-club.jpg"}
                            alt={sess.title}
                            className="h-full w-full object-cover"
                          />
                        </Link>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="rounded-[4px] bg-[#0E0F10] px-2 py-0.5 text-[10.5px] font-bold text-white">
                              {st.label}
                            </span>
                            <span className="font-mono text-[11px] tabular-nums text-[#8E9298]">
                              {reg.checkinCode}
                            </span>
                          </div>
                          <Link
                            href={`/s/${encodeURIComponent(sess.slug)}`}
                            className="mt-1 block truncate font-display text-[15px] font-bold text-[#0E0F10] hover:text-[#E8451E]"
                          >
                            {sess.title}
                          </Link>
                          <p className="truncate text-[12px] text-[#5A5D62] tabular-nums">
                            {formatSessionDate(getEffectiveSessionStart(sess))} ·{" "}
                            {sess.locationName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPassTarget({ session: sess, registration: reg })}
                          className="inline-flex h-9 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-3 text-[12px] font-bold text-white hover:bg-[#E8451E]"
                        >
                          <Ticket className="h-3.5 w-3.5" />
                          패스
                        </button>
                        <Link
                          href={`/s/${encodeURIComponent(sess.slug)}#photos`}
                          className="inline-flex h-9 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          포토
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3 border-t border-[#E6E5E0] pt-8">
            <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
              구독 호스트 ({subscribedHosts.length})
            </h2>
            {subscribedHosts.length === 0 ? (
              <p className="text-[13px] text-[#8E9298]">구독 중인 호스트가 없습니다.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {subscribedHosts.map((h) => (
                  <Link
                    key={h.id}
                    href={`/@${h.handle}`}
                    className="flex items-center gap-3 rounded-[6px] border border-[#E6E5E0] bg-white p-3.5 transition-colors hover:border-[#0E0F10]"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] bg-[#0E0F10] font-grotesk text-[12px] font-bold text-white">
                      {h.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-[14px] font-bold text-[#0E0F10]">
                        {h.name}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[#8E9298]">
                        /@{h.handle}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {!hasHostAccess && (
            <div className="border-t border-[#E6E5E0] pt-5">
              <Link
                href="/new"
                className="inline-flex items-center gap-1 text-[13px] font-bold text-[#5A5D62] hover:text-[#E8451E]"
              >
                호스트로 첫 세션 열기 →
              </Link>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: HOST MANAGEMENT */}
      {activeTab === "host" && hasHostAccess && (
        <div className="mt-6 space-y-10">
          {myHostProfile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E6E3DC] bg-white p-4">
              <div>
                <p className="font-display text-[16px] font-extrabold text-[#0E0F10]">
                  {myHostProfile.name}{" "}
                  <span className="font-mono text-[12.5px] font-medium text-[#5A5D62]">
                    /@{myHostProfile.handle}
                  </span>
                </p>
                <p className="mt-0.5 text-[12px] text-[#5A5D62]">
                  계좌 {myHostProfile.bankInfo || "미설정"} · 송금 링크{" "}
                  {myHostProfile.defaultPaymentLink ? "등록" : "미설정"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/@${myHostProfile.handle}`}
                  className="inline-flex h-9 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                >
                  캘린더 홈
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={openHostSettings}
                  className="inline-flex h-9 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-3 text-[12px] font-bold text-white hover:bg-[#E8451E]"
                >
                  <Settings className="h-3.5 w-3.5" />
                  프로필 · 정산 설정
                </button>
              </div>
            </div>
          )}

          {hostSettingsOpen && myHostProfile && (
            <form
              onSubmit={handleSaveHostSettings}
              className="space-y-4 rounded-[6px] border border-[#0E0F10] bg-white p-5"
            >
              <div className="flex items-center justify-between border-b border-[#E6E5E0] pb-3">
                <h3 className="font-display text-[15.5px] font-extrabold text-[#0E0F10]">
                  호스트 설정
                </h3>
                <button
                  type="button"
                  onClick={() => setHostSettingsOpen(false)}
                  className="text-[12px] font-semibold text-[#5A5D62]"
                >
                  닫기
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  aria-label="호스트명"
                  type="text"
                  required
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  placeholder="호스트명"
                  className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                />
                <input
                  aria-label="핸들"
                  type="text"
                  required
                  value={hostHandle}
                  onChange={(e) => setHostHandle(e.target.value)}
                  placeholder="handle"
                  className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 font-mono text-[13px]"
                />
                <input
                  aria-label="한 줄 소개"
                  type="text"
                  value={hostTagline}
                  onChange={(e) => setHostTagline(e.target.value)}
                  placeholder="한 줄 소개"
                  className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    aria-label="활동 지역"
                    type="text"
                    value={hostRegion}
                    onChange={(e) => setHostRegion(e.target.value)}
                    placeholder="지역"
                    className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                  />
                  <input
                    aria-label="인스타그램"
                    type="text"
                    value={hostInsta}
                    onChange={(e) => setHostInsta(e.target.value)}
                    placeholder="@instagram"
                    className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                  />
                </div>
                <input
                  aria-label="기본 계좌번호"
                  type="text"
                  value={hostBank}
                  onChange={(e) => setHostBank(e.target.value)}
                  placeholder="기본 계좌번호"
                  className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                />
                <input
                  aria-label="기본 송금 링크"
                  type="url"
                  value={hostPayLink}
                  onChange={(e) => setHostPayLink(e.target.value)}
                  placeholder="기본 송금 링크 (https://...)"
                  className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingHost}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 text-[13px] font-bold text-white hover:bg-[#E8451E] disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  {savingHost ? "저장 중" : "저장"}
                </button>
              </div>
            </form>
          )}

          {/* Hosted Sessions List */}
          <section className="space-y-3">
            <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
              내 세션 ({myOwnedSessions.length + coHostedSessions.length})
            </h2>

            <div className="divide-y divide-[#141618]/[0.06] overflow-hidden rounded-[16px] border border-[#141618]/[0.07] bg-white shadow-[0_10px_28px_-14px_rgba(20,22,24,0.06)]">
              {[...myOwnedSessions, ...coHostedSessions].map((sess) => {
                const counts = getSessionCounts(sess.id);
                const isMine = myHostProfile && sess.hostId === myHostProfile.id;
                const confirmingDel = confirmDeleteSessionId === sess.id;

                return (
                  <div
                    key={sess.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-[#5A5D62]">
                        <span>{formatSessionDate(getEffectiveSessionStart(sess))}</span>
                        <span>·</span>
                        <span>
                          확정 {counts.confirmed}/{sess.capacity}
                        </span>
                        {counts.pending > 0 && (
                          <span className="font-bold text-[#E8451E]">
                            대기 {counts.pending}
                          </span>
                        )}
                        {!isMine && (
                          <span className="rounded-[4px] bg-[#F5F4F0] px-1.5 py-0.5 text-[#0E0F10]">
                            공동 호스트
                          </span>
                        )}
                      </div>
                      <Link
                        href={`/manage/${sess.id}`}
                        className="block truncate font-display text-[15.5px] font-extrabold text-[#0E0F10] hover:text-[#E8451E]"
                      >
                        {sess.title}
                      </Link>
                      <p className="truncate text-[12px] text-[#5A5D62]">
                        {sess.locationName} ·{" "}
                        {formatPriceLabel(sess.pricingType, sess.priceKrw)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {confirmingDel ? (
                        <div className="flex items-center gap-1.5 rounded-[6px] border border-[#0E0F10] bg-[#F5F4F0] px-2.5 py-1 text-[12px]">
                          <span className="font-bold text-[#0E0F10]">삭제할까요?</span>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSessionId(null)}
                            className="rounded-[4px] border border-[#DCDAD3] bg-white px-2 py-1 font-semibold text-[#5A5D62]"
                          >
                            취소
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteSession(sess.id);
                              setConfirmDeleteSessionId(null);
                            }}
                            className="rounded-[4px] bg-[#E8451E] px-2 py-1 font-bold text-white"
                          >
                            삭제
                          </button>
                        </div>
                      ) : (
                        <>
                          <Link
                            href={`/manage/${sess.id}`}
                            className="inline-flex h-9 items-center rounded-[6px] bg-[#0E0F10] px-3.5 text-[12px] font-bold text-white hover:bg-[#E8451E]"
                          >
                            운영 룸
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              const url = `${window.location.origin}/s/${encodeURIComponent(
                                sess.slug
                              )}?ref=host`;
                              navigator.clipboard?.writeText(url);
                              showToast("초대 링크 복사 완료", "volt");
                            }}
                            className="inline-flex h-9 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            공유
                          </button>
                          {isMine && (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  const cloned = await cloneSession(sess.id);
                                  if (cloned) router.push(`/manage/${cloned.id}?created=1`);
                                }}
                                className="inline-flex h-9 items-center rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                              >
                                복제
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSessionId(sess.id)}
                                aria-label="세션 삭제"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#E6E5E0] text-[#8E9298] hover:border-[#E8451E] hover:text-[#E8451E]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* P0: 정회원 신청 대기 & 승인 정회원 관리 (Closed Loop) */}
          {(hostCrewMembers.length > 0 || hasMembersOnlySessions) && (
            <section
              data-testid="host-crew-members-section"
              className="space-y-3 border-t border-[#E6E5E0] pt-8"
            >
              <h2 className="inline-flex items-center gap-1.5 font-display text-[17px] font-extrabold text-[#0E0F10]">
                <UserCheck className="h-4 w-4 text-[#5A5D62]" />
                정회원 관리 ({hostCrewMembers.length})
              </h2>

              {hostCrewMembers.length === 0 ? (
                <p className="text-[13px] text-[#8E9298]">신청 대기 중인 정회원이 없습니다.</p>
              ) : (
                <div className="divide-y divide-[#141618]/[0.06] overflow-hidden rounded-[16px] border border-[#141618]/[0.07] bg-white shadow-[0_10px_28px_-14px_rgba(20,22,24,0.06)]">
                  {hostCrewMembers.map((m) => {
                    const isBusy = busyCrewId === m.id;
                    return (
                      <div
                        key={m.id}
                        className="flex flex-col justify-between gap-2.5 px-4 py-3 text-[13px] sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] bg-[#0E0F10] font-grotesk text-[10px] font-bold text-white">
                              {m.memberInitials}
                            </span>
                            <span className="font-bold text-[#0E0F10]">{m.memberName}</span>
                            <span
                              className={`rounded-[4px] px-2 py-0.5 text-[11px] font-bold ${
                                m.status === "pending"
                                  ? "bg-[#E8451E]/12 text-[#B93212]"
                                  : "bg-[#F5F4F0] text-[#0E0F10]"
                              }`}
                            >
                              {m.status === "pending" ? "승인 대기" : "정회원"}
                            </span>
                          </div>
                          {m.joinAnswer && (
                            <p className="text-[12px] text-[#5A5D62] break-keep">
                              {m.joinAnswer}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {m.status === "pending" ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleReviewCrew(m.id, "active")}
                                className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-3 text-[12px] font-bold text-white hover:bg-[#E8451E] disabled:opacity-50"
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
                                onClick={() => void handleReviewCrew(m.id, "rejected")}
                                className="inline-flex h-8 items-center rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 text-[12px] font-semibold text-[#5A5D62] hover:border-[#E8451E] hover:text-[#E8451E]"
                              >
                                거절
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleReviewCrew(m.id, "inactive")}
                              className="inline-flex h-8 items-center rounded-[6px] border border-[#E6E5E0] px-2.5 text-[11.5px] text-[#8E9298] hover:border-[#E8451E] hover:text-[#E8451E]"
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
            </section>
          )}

          {/* Regular Member CRM */}
          <section className="space-y-3 border-t border-[#E6E5E0] pt-8">
            <h2 className="inline-flex items-center gap-1.5 font-display text-[17px] font-extrabold text-[#0E0F10]">
              <Users className="h-4 w-4 text-[#5A5D62]" />
              단골 멤버 ({regularMembersCrm.length})
            </h2>

            {regularMembersCrm.length === 0 ? (
              <p className="text-[13px] text-[#8E9298]">아직 참여 기록이 없습니다.</p>
            ) : (
              <div className="divide-y divide-[#141618]/[0.06] overflow-hidden rounded-[16px] border border-[#141618]/[0.07] bg-white shadow-[0_10px_28px_-14px_rgba(20,22,24,0.06)]">
                {regularMembersCrm.slice(0, 30).map((m) => {
                  const rate =
                    m.attended + m.noshow === 0
                      ? 100
                      : Math.round((m.attended / (m.attended + m.noshow)) * 100);
                  return (
                    <div
                      key={m.userId}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#0E0F10] font-grotesk text-[10px] font-bold text-white">
                          {m.initials}
                        </span>
                        <span className="truncate font-bold text-[#0E0F10]">{m.name}</span>
                        {m.total >= 2 && (
                          <span className="rounded-[4px] bg-[#F5F4F0] px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#E8451E]">
                            단골
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 shrink-0 font-mono text-[12px] tabular-nums text-[#5A5D62]">
                        <span>{m.total}회</span>
                        <span>출석 {m.attended}</span>
                        <span className="font-bold text-[#0E0F10]">{rate}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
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
  );
}

export default function MySpacePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1040px] px-4 py-20 text-center text-sm text-[#8E9298]">
          불러오는 중...
        </div>
      }
    >
      <MySpaceContent />
    </Suspense>
  );
}
