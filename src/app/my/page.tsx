"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  ExternalLink,
  LogOut,
  Plus,
  Settings,
  Ticket,
  Trash2,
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
    followedHostIds,
    coHostedSessions,
    getSessionById,
    getHostById,
    getSessionCounts,
    updateMyProfile,
    updateHostProfile,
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

  // Quick personal profile editor
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayNameInput, setDisplayNameInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");

  // Host profile & default bank/payment link settings
  const [hostSettingsOpen, setHostSettingsOpen] = useState(false);
  const [hostName, setHostName] = useState("");
  const [hostHandle, setHostHandle] = useState("");
  const [hostTagline, setHostTagline] = useState("");
  const [hostInsta, setHostInsta] = useState("");
  const [hostRegion, setHostRegion] = useState("");
  const [hostBank, setHostBank] = useState("");
  const [hostPayLink, setHostPayLink] = useState("");
  const [savingHost, setSavingHost] = useState(false);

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

  // Regular Member Attendance CRM across all of my hosted sessions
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
        내 공간을 불러오는 중...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 space-y-4">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#E8451E]">
            MY SPACE
          </p>
          <h1 className="font-display text-[22px] font-extrabold text-[#0E0F10]">
            내 일정과 호스트 공간을 한곳에서
          </h1>
          <p className="text-[13.5px] text-[#5A5D62] break-keep">
            신청한 세션 체크인 패스, 공유 포토첩, 구독 호스트와 내가 여는 세션을 바로 관리하세요.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal("카카오 1초 로그인으로 내 공간을 열어보세요.", "/my")}
            className="inline-flex h-11 w-full items-center justify-center rounded-[6px] bg-[#FEE500] text-[14px] font-bold text-[#191919] hover:bg-[#F5DC00]"
          >
            카카오로 1초 시작하기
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
    setHostBank(myHostProfile.bankInfo);
    setHostPayLink(myHostProfile.defaultPaymentLink || "");
    setHostSettingsOpen(true);
  };

  const handleSaveHostSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hostPayLink.trim() && !isValidHttpsUrl(hostPayLink.trim())) {
      showToast("기본 송금 링크는 https:// 로 시작하는 정확한 URL이어야 합니다.", "error");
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

  const activeTab = tab === "host" && hasHostAccess ? "host" : "schedule";

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8 pb-20 sm:px-6 sm:py-12">
      {/* TOP USER HEADER */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#0E0F10] pb-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] bg-[#0E0F10] font-display text-[15px] font-extrabold text-white">
            {currentUser.avatarInitials}
          </span>
          <div>
            <h1 className="font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10]">
              {currentUser.displayName}
            </h1>
            <p className="text-[12.5px] text-[#5A5D62] tabular-nums">
              {currentUser.emergencyContact || "연락처 미등록 (알림톡 수신용 등록 권장)"}
              {myHostProfile && ` · /@${myHostProfile.handle}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openProfileEditor}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
          >
            <Settings className="h-3.5 w-3.5" />
            내 정보
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#E6E5E0] bg-white px-3 text-[12px] font-semibold text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
          >
            <LogOut className="h-3.5 w-3.5" />
            로그아웃
          </button>
        </div>
      </header>

      {/* INLINE PROFILE EDITOR */}
      {editingProfile && (
        <form
          onSubmit={handleSaveMyProfile}
          className="mt-4 grid grid-cols-1 gap-3 rounded-[6px] border border-[#0E0F10] bg-[#F5F4F0] p-4 sm:grid-cols-3"
        >
          <div>
            <label className="mb-1 block text-[11.5px] font-bold text-[#0E0F10]">이름</label>
            <input
              type="text"
              required
              value={displayNameInput}
              onChange={(e) => setDisplayNameInput(e.target.value)}
              className="h-9 w-full rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11.5px] font-bold text-[#0E0F10]">
              연락처 (카카오 알림톡 수신)
            </label>
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="010-1234-5678"
              className="h-9 w-full rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[13px] tabular-nums"
            />
          </div>
          <div className="flex items-end gap-2">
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

      {/* CLEAN 2-TAB BAR (Host tab only shown if user has host profile or co-hosted sessions) */}
      <div className="mt-6 flex items-center justify-between border-b border-[#E6E5E0]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="my-tab-schedule"
            onClick={() => setTab("schedule")}
            className={`min-h-[42px] border-b-2 px-4 text-[13.5px] font-bold transition-colors ${
              activeTab === "schedule"
                ? "border-[#0E0F10] text-[#0E0F10]"
                : "border-transparent text-[#5A5D62] hover:text-[#0E0F10]"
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
                  ? "border-[#0E0F10] text-[#0E0F10]"
                  : "border-transparent text-[#5A5D62] hover:text-[#0E0F10]"
              }`}
            >
              호스트 관리 ({myOwnedSessions.length + coHostedSessions.length})
            </button>
          )}
        </div>

        <Link
          href="/new"
          className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-3 text-[12px] font-bold text-white hover:bg-[#E8451E]"
        >
          <Plus className="h-3.5 w-3.5" />
          세션 열기
        </Link>
      </div>

      {/* TAB 1: MY SCHEDULE (TICKETS, PHOTO ALBUM SHORTCUTS, SUBSCRIBED HOSTS) */}
      {activeTab === "schedule" && (
        <div className="mt-6 space-y-10">
          <section className="space-y-3">
            <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
              신청한 세션 &amp; 체크인 패스
            </h2>

            {myRegistrations.length === 0 ? (
              <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-6 py-12 text-center">
                <p className="text-[14px] font-bold text-[#0E0F10]">
                  아직 신청한 웰니스 세션이 없습니다
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Link
                    href="/explore"
                    className="inline-flex h-9 items-center rounded-[6px] border border-[#DCDAD3] bg-white px-4 text-[12.5px] font-semibold text-[#0E0F10]"
                  >
                    전국 캘린더 둘러보기
                  </Link>
                  <Link
                    href="/new"
                    className="inline-flex h-9 items-center rounded-[6px] bg-[#0E0F10] px-4 text-[12.5px] font-bold text-white hover:bg-[#E8451E]"
                  >
                    내 첫 세션 열기
                  </Link>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#E6E5E0] overflow-hidden rounded-[6px] border border-[#E6E5E0] bg-white">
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
                          체크인 패스
                        </button>
                        <Link
                          href={`/s/${encodeURIComponent(sess.slug)}#photos`}
                          className="inline-flex h-9 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          포토첩
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Subscribed Hosts */}
          <section className="space-y-3 border-t border-[#E6E5E0] pt-8">
            <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
              구독 중인 호스트 ({subscribedHosts.length})
            </h2>
            {subscribedHosts.length === 0 ? (
              <p className="text-[13px] text-[#8E9298]">
                마음에 드는 호스트 캘린더(/@handle)를 구독하면 이곳에 모아볼 수 있습니다.
              </p>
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
            <div className="flex flex-col items-start justify-between gap-3 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-display text-[15px] font-extrabold text-[#0E0F10]">
                  직접 웰니스 모임을 운영하고 계신가요?
                </p>
                <p className="mt-0.5 text-[12px] text-[#5A5D62]">
                  첫 세션을 열면 호스트 캘린더(/@handle)와 운영 룸이 자동으로 생성됩니다.
                </p>
              </div>
              <Link
                href="/new"
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-4 text-[12.5px] font-bold text-white hover:bg-[#E8451E]"
              >
                30초 만에 첫 세션 열기
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: HOST MANAGEMENT (MY SESSIONS, REGULAR CRM, DEFAULT BANK/PAYMENT LINK) */}
      {activeTab === "host" && hasHostAccess && (
        <div className="mt-6 space-y-10">
          {/* Host Calendar Header Strip */}
          {myHostProfile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
              <div>
                <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#5A5D62]">
                  HOST CALENDAR HUB
                </p>
                <p className="mt-0.5 font-display text-[16px] font-extrabold text-[#0E0F10]">
                  {myHostProfile.name}{" "}
                  <span className="font-mono text-[12.5px] font-medium text-[#5A5D62]">
                    /@{myHostProfile.handle}
                  </span>
                </p>
                <p className="mt-0.5 text-[12px] text-[#5A5D62]">
                  기본 계좌: {myHostProfile.bankInfo || "미설정"} · 송금 링크:{" "}
                  {myHostProfile.defaultPaymentLink ? "등록됨" : "미설정"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/@${myHostProfile.handle}`}
                  className="inline-flex h-9 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                >
                  내 캘린더 홈
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={openHostSettings}
                  className="inline-flex h-9 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-3 text-[12px] font-bold text-white hover:bg-[#E8451E]"
                >
                  <Settings className="h-3.5 w-3.5" />
                  프로필 · 계좌/송금 설정
                </button>
              </div>
            </div>
          )}

          {/* Host Settings Form */}
          {hostSettingsOpen && myHostProfile && (
            <form
              onSubmit={handleSaveHostSettings}
              className="space-y-4 rounded-[6px] border border-[#0E0F10] bg-white p-5"
            >
              <div className="flex items-center justify-between border-b border-[#E6E5E0] pb-3">
                <h3 className="font-display text-[16px] font-extrabold text-[#0E0F10]">
                  호스트 프로필 &amp; 기본 계좌 · 송금 링크 설정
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
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-[#0E0F10]">
                    호스트 · 커뮤니티명
                  </label>
                  <input
                    type="text"
                    required
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-[#0E0F10]">
                    전용 핸들 (/@handle)
                  </label>
                  <input
                    type="text"
                    required
                    value={hostHandle}
                    onChange={(e) => setHostHandle(e.target.value)}
                    className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 font-mono text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-[#0E0F10]">
                    한 줄 소개
                  </label>
                  <input
                    type="text"
                    value={hostTagline}
                    onChange={(e) => setHostTagline(e.target.value)}
                    className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-[#0E0F10]">
                    활동 지역 / 인스타그램
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={hostRegion}
                      onChange={(e) => setHostRegion(e.target.value)}
                      placeholder="예: 부산·해운대"
                      className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                    />
                    <input
                      type="text"
                      value={hostInsta}
                      onChange={(e) => setHostInsta(e.target.value)}
                      placeholder="@instagram"
                      className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-[#0E0F10]">
                    기본 계좌번호 (세션 개설 시 자동 입력)
                  </label>
                  <input
                    type="text"
                    value={hostBank}
                    onChange={(e) => setHostBank(e.target.value)}
                    placeholder="토스뱅크 1000-0000-0000 (홍길동)"
                    className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-[#0E0F10]">
                    기본 토스 / 카카오페이 송금 링크 (https://)
                  </label>
                  <input
                    type="url"
                    value={hostPayLink}
                    onChange={(e) => setHostPayLink(e.target.value)}
                    placeholder="https://toss.me/..."
                    className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[13px]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={savingHost}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 text-[13px] font-bold text-white hover:bg-[#E8451E] disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  {savingHost ? "저장 중..." : "설정 저장"}
                </button>
              </div>
            </form>
          )}

          {/* Hosted Sessions List */}
          <section className="space-y-3">
            <h2 className="font-display text-[17px] font-extrabold text-[#0E0F10]">
              내 세션 운영 리스트 ({myOwnedSessions.length + coHostedSessions.length})
            </h2>

            <div className="divide-y divide-[#E6E5E0] overflow-hidden rounded-[6px] border border-[#E6E5E0] bg-white">
              {[...myOwnedSessions, ...coHostedSessions].map((sess) => {
                const counts = getSessionCounts(sess.id);
                const isMine = myHostProfile && sess.hostId === myHostProfile.id;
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
                          showToast("초대 링크를 복사했습니다!", "volt");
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
                            onClick={async () => {
                              if (window.confirm("이 세션을 삭제할까요?")) {
                                await deleteSession(sess.id);
                              }
                            }}
                            aria-label="세션 삭제"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#E6E5E0] text-[#8E9298] hover:border-[#E8451E] hover:text-[#E8451E]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Regular Member Attendance CRM */}
          <section className="space-y-3 border-t border-[#E6E5E0] pt-8">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-1.5 font-display text-[17px] font-extrabold text-[#0E0F10]">
                <Users className="h-4 w-4 text-[#5A5D62]" />
                단골 멤버 출석 CRM ({regularMembersCrm.length})
              </h2>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8E9298]">
                MEMBER ATTENDANCE
              </span>
            </div>

            {regularMembersCrm.length === 0 ? (
              <p className="text-[13px] text-[#8E9298]">
                세션 참가자가 쌓이면 누적 참여 횟수와 출석률이 이곳에 자동 집계됩니다.
              </p>
            ) : (
              <div className="divide-y divide-[#E6E5E0] overflow-hidden rounded-[6px] border border-[#E6E5E0] bg-white">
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
                        <span>참여 {m.total}회</span>
                        <span>출석 {m.attended}</span>
                        <span className="font-bold text-[#0E0F10]">출석률 {rate}%</span>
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
          내 공간을 불러오는 중...
        </div>
      }
    >
      <MySpaceContent />
    </Suspense>
  );
}
