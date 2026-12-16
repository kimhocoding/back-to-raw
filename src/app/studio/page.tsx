"use client";

import React from "react";
import Link from "next/link";
import {
  Plus,
  Copy,
  Users,
  Clock,
  Sparkles,
  ExternalLink,
  CopyPlus,
  Settings,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { formatPriceLabel, formatSessionDate } from "@/lib/format";
import { PILLAR_CONFIG, SCHEDULE_TYPE_CONFIG, SPORT_META_CONFIG } from "@/lib/types";

export default function HostStudioPage() {
  const {
    isLiveMode,
    isAuthenticated,
    openAuthModal,
    currentUser,
    myHostProfile,
    coHostedSessions,
    sessions,
    registrations,
    getSessionCounts,
    cloneSession,
    showToast,
  } = useApp();

  const mySessions = myHostProfile
    ? sessions
        .filter((s) => s.hostId === myHostProfile.id)
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    : [];

  const mySessionIds = new Set(mySessions.map((s) => s.id));
  const myRegs = registrations.filter(
    (r) => mySessionIds.has(r.sessionId) && r.status !== "cancelled"
  );

  const totalConfirmed = myRegs.filter(
    (r) => r.status === "confirmed" || r.status === "attended"
  ).length;
  const totalPending = myRegs.filter((r) => r.status === "pending_payment").length;
  const fromHostLink = myRegs.filter((r) => r.refType === "host_link").length;
  const fromDiscover = myRegs.filter((r) => r.refType === "discover").length;

  const copyBioLink = () => {
    if (!myHostProfile) return;
    const url = `${window.location.origin}/@${myHostProfile.handle}`;
    navigator.clipboard?.writeText(url);
    showToast(`인스타 프로필용 캘린더 링크 복사 완료: ${url}`, "dark");
  };

  const copySessionLink = (slug: string) => {
    const url = `${window.location.origin}/s/${slug}?ref=host`;
    navigator.clipboard?.writeText(url);
    showToast("호스트 직결 세션 링크(?ref=host)가 복사되었습니다.", "dark");
  };

  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 sm:px-6 text-center">
        <div className="rounded-[24px] border border-black/[0.06] bg-white p-8 sm:p-10 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
          <span className="inline-flex items-center rounded-full bg-black/[0.05] px-3 py-1 text-[11px] font-semibold text-[#696D73]">
            호스트 OS · 평생 월 0원
          </span>
          <h1 className="mt-4 break-keep text-[24px] font-semibold tracking-tight text-[#131517]">
            나만의 액티브 커뮤니티 스튜디오 시작하기
          </h1>
          <p className="mt-2 break-keep text-[14px] leading-relaxed text-[#696D73]">
            전용 링크인바이오(
            <code className="rounded bg-black/[0.05] px-1.5 py-0.5 text-[12px] text-[#131517]">
              /@handle
            </code>
            ), 30초 세션 개설, 자동 안전 면책, 회차별 출석부, 공동 운영진 초대까지 호스트 월 0원으로 무료 운영하세요.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal("호스트 스튜디오를 시작하려면 5초 로그인해 주세요.")}
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#131517] px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-[#2C2F33]"
          >
            5초 로그인하고 호스트 시작
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 space-y-8">
      {/* Clean Luma Studio Header */}
      <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 sm:p-8 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-[#696D73]">
              호스트 OS · 평생 월 0원
            </span>
            <h1 className="mt-2 text-[26px] sm:text-[30px] font-semibold tracking-[-0.03em] text-[#131517]">
              {myHostProfile ? myHostProfile.name : `${currentUser.displayName} 호스트 스튜디오`}
            </h1>
            <p className="mt-1 text-[14px] text-[#696D73]">
              신청 수집 · 면책 동의 · 입금 1클릭 확정 · 출석 체크를 한곳에서 운영하세요.
            </p>

            {myHostProfile && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={copyBioLink}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3.5 py-1.5 font-mono text-[12px] font-medium text-[#131517] hover:bg-black/[0.1]"
                >
                  <Copy className="h-3.5 w-3.5 text-[#696D73]" />
                  back-to-raw.vercel.app/@{myHostProfile.handle}
                </button>
                <Link
                  href={`/@${myHostProfile.handle}`}
                  className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] px-3 py-1.5 text-[12px] font-medium text-[#474B52] hover:border-black/20 hover:text-[#131517]"
                >
                  캘린더 보기 <ExternalLink className="h-3 w-3" />
                </Link>
                <Link
                  href="/studio/profile"
                  className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] px-3 py-1.5 text-[12px] font-medium text-[#474B52] hover:border-black/20 hover:text-[#131517]"
                >
                  <Settings className="h-3 w-3" /> 설정
                </Link>
              </div>
            )}
          </div>

          <Link
            href="/studio/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#131517] px-5 py-3 text-[14px] font-medium text-white shadow-sm transition hover:bg-[#2C2F33]"
          >
            <Plus className="h-4 w-4" />
            새 세션 만들기
          </Link>
        </div>

        {/* Soft Luma KPI Cards */}
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl bg-[#F7F8F9] p-4">
            <p className="text-[12px] text-[#696D73]">운영 중인 세션</p>
            <p className="mt-1 text-[24px] font-semibold text-[#131517]">
              {mySessions.length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7F8F9] p-4">
            <p className="text-[12px] text-[#696D73]">참여 확정</p>
            <p className="mt-1 text-[24px] font-semibold text-[#131517]">
              {totalConfirmed}명
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50/80 p-4">
            <p className="text-[12px] text-amber-800">입금 확인 대기</p>
            <p className="mt-1 text-[24px] font-semibold text-amber-900">
              {totalPending}명
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7F8F9] p-4">
            <p className="inline-flex items-center gap-1 text-[12px] text-[#696D73]">
              <TrendingUp className="h-3.5 w-3.5" /> 유입 출처
            </p>
            <p className="mt-1 text-[16px] font-semibold text-[#131517]">
              내 링크 {fromHostLink} · 탐색{" "}
              <span className="text-emerald-700">+{fromDiscover}</span>
            </p>
          </div>
        </div>
      </section>

      {!myHostProfile && (
        <div className="rounded-2xl border border-black/[0.06] bg-white p-8 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-[#131517]" />
          <h2 className="mt-3 text-[17px] font-semibold text-[#131517]">
            {isLiveMode && !isAuthenticated
              ? "로그인하고 나만의 월 0원 호스트 스튜디오를 여세요"
              : "첫 세션을 만들면 전용 호스트 캘린더가 자동 생성됩니다"}
          </h2>
          <p className="mt-1 text-[13px] text-[#696D73]">
            {isLiveMode && !isAuthenticated
              ? "5초 만에 계정을 만들고 링크인바이오(/@handle), 신청 수집, 면책 동의, 입금·출석 관리를 무료로 시작하세요."
              : `현재 계정(${currentUser.displayName})으로 첫 세션을 열면 전용 /@handle 링크인바이오가 즉시 만들어집니다.`}
          </p>
          {isLiveMode && !isAuthenticated ? (
            <button
              type="button"
              onClick={() => openAuthModal("호스트 스튜디오를 시작하려면 로그인해 주세요.")}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-5 py-2.5 text-[13px] font-medium text-white"
            >
              5초 로그인 / 시작하기
            </button>
          ) : (
            <Link
              href="/studio/new"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-5 py-2.5 text-[13px] font-medium text-white"
            >
              <Plus className="h-4 w-4" /> 첫 세션 만들기
            </Link>
          )}
        </div>
      )}

      {myHostProfile && (
        <section className="space-y-4">
          <h2 className="text-[19px] font-semibold text-[#131517]">
            내 세션 관리 ({mySessions.length})
          </h2>

          <div className="space-y-3">
            {mySessions.map((session) => {
              const counts = getSessionCounts(session.id);
              const sport = SPORT_META_CONFIG[session.sportCategory];
              const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
              const schedule = SCHEDULE_TYPE_CONFIG[session.scheduleType ?? "short"];

              return (
                <div
                  key={session.id}
                  className="flex flex-col gap-4 rounded-[20px] border border-black/[0.06] bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-black/[0.14] transition"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={session.posterUrl}
                      alt={session.title}
                      className="h-20 w-20 shrink-0 rounded-xl border border-black/[0.05] object-cover bg-[#F3F4F6]"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${pillar.pillClass}`}>
                          {pillar.label}
                        </span>
                        <span className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${schedule.badgeClass}`}>
                          {schedule.badge}
                        </span>
                        <span className="rounded-lg bg-black/[0.05] px-2 py-0.5 text-[11px] font-medium text-[#474B52]">
                          {sport.label}
                        </span>
                        <span className="rounded-lg bg-black/[0.05] px-2 py-0.5 text-[11px] font-medium text-[#474B52]">
                          {formatPriceLabel(session.pricingType, session.priceKrw)}
                        </span>
                        {counts.pending > 0 && (
                          <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            대기·확인 {counts.pending}명
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1.5 text-[16px] font-semibold text-[#131517]">
                        {session.title}
                      </h3>

                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[12px] text-[#696D73]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#959AA1]" />{" "}
                          {formatSessionDate(session.startsAt)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[#959AA1]" /> 확정 {counts.confirmed}/
                          {session.capacity} · 대기 {counts.waitlisted} · 출석 {counts.attended}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copySessionLink(session.slug)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-black/[0.05] px-3 py-2 text-[12px] font-medium text-[#131517] hover:bg-black/[0.09]"
                    >
                      <Copy className="h-3.5 w-3.5" /> 링크
                    </button>
                    <button
                      type="button"
                      onClick={() => cloneSession(session.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-black/[0.05] px-3 py-2 text-[12px] font-medium text-[#131517] hover:bg-black/[0.09]"
                    >
                      <CopyPlus className="h-3.5 w-3.5" /> +7일 복제
                    </button>
                      <Link
                        href={`/studio/sessions/${session.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
                      >
                        콘솔 관리
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Co-Hosted Sessions Section */}
        {coHostedSessions.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-[19px] font-semibold text-[#131517]">
              함께 운영하는 세션 · 공동 운영진 ({coHostedSessions.length})
            </h2>
            <div className="space-y-3">
              {coHostedSessions.map((session) => {
                const counts = getSessionCounts(session.id);
                const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
                const schedule = SCHEDULE_TYPE_CONFIG[session.scheduleType ?? "short"];
                return (
                  <div
                    key={session.id}
                    className="flex flex-col gap-4 rounded-[20px] border border-black/[0.06] bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                  >
                    <div className="flex items-start gap-4">
                      <img
                        src={session.posterUrl}
                        alt={session.title}
                        className="h-18 w-18 shrink-0 rounded-xl border border-black/[0.05] object-cover"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${pillar.pillClass}`}>
                            {pillar.label}
                          </span>
                          <span className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${schedule.badgeClass}`}>
                            {schedule.badge}
                          </span>
                          <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                            공동 운영진
                          </span>
                        </div>
                        <h3 className="mt-1 text-[16px] font-semibold text-[#131517]">
                          {session.title}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-[#696D73]">
                          확정 {counts.confirmed}/{session.capacity} · {session.locationName}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/studio/sessions/${session.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
                    >
                      운영 콘솔 열기 <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }
