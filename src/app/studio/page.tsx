"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  CopyPlus,
  ExternalLink,
  Link2,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { formatPriceLabel, formatSessionDate } from "@/lib/format";
import {
  PILLAR_CONFIG,
  SCHEDULE_TYPE_CONFIG,
  SPORT_META_CONFIG,
} from "@/lib/types";
import { HostOnboardingForm } from "@/components/HostOnboardingForm";

export default function HostStudioPage() {
  const {
    isLiveMode,
    isAuthenticated,
    openAuthModal,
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
  const totalPending = myRegs.filter(
    (r) => r.status === "pending_payment"
  ).length;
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

  // ============================================================
  // STATE A: LOGGED-OUT SALES-READY HOST LANDING (1-Screen)
  // ============================================================
  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-[960px] px-4 pt-8 sm:pt-12 sm:px-6">
        <div
          data-testid="studio-sales-landing"
          className="rounded-[28px] border border-black/[0.07] bg-white p-6 sm:p-10 shadow-[0_14px_40px_-20px_rgba(17,19,21,0.14)]"
        >
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-3 py-1 text-[11px] font-bold text-[#C8FF00]">
              <Sparkles className="h-3 w-3" />
              Back to Raw 호스트 OS · 누구나 30초 무료 시작
            </span>

            <h1 className="mt-4 font-display text-[28px] sm:text-[38px] font-extrabold leading-[1.16] tracking-[-0.035em] text-[#111315]">
              호스트 · 크루 <span className="volt-highlight">평생 월 0원</span>
            </h1>

            <p className="mt-2.5 text-[15px] sm:text-[16px] leading-relaxed text-[#5C6066]">
              링크 하나로 신청·면책·입금·출석까지 끝내세요. 구글폼, 계좌 확인, 엑셀 명단 정리 없이 30초 만에 나만의 커뮤니티 캘린더를 열 수 있습니다.
            </p>
          </div>

          <div className="mt-7 grid gap-3.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-black/[0.06] bg-[#F8F8F5] p-5 space-y-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111315] text-[#C8FF00]">
                <Wallet className="h-4 w-4" />
              </div>
              <h2 className="font-display text-[15px] font-extrabold text-[#111315]">
                월 0원 · 티켓 100% 정산
              </h2>
              <p className="text-[12.5px] leading-relaxed text-[#5C6066]">
                호스트 구독료는 평생 0원. 유료 티켓은 호스트 전액 정산(게스트 부담) 또는 표시가 포함(호스트 부담)을 자유롭게 선택하세요.
              </p>
            </div>

            <div className="rounded-2xl border border-black/[0.06] bg-[#F8F8F5] p-5 space-y-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111315] text-[#C8FF00]">
                <Link2 className="h-4 w-4" />
              </div>
              <h2 className="font-display text-[15px] font-extrabold text-[#111315]">
                인스타용{" "}
                <code className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono text-[12px] text-[#111315]">
                  /@handle
                </code>{" "}
                캘린더
              </h2>
              <p className="text-[12.5px] leading-relaxed text-[#5C6066]">
                나만의 브랜드 주소로 정기 크루·클래스·원데이 이벤트를 한곳에 모으고, 공유 링크 우대 수수료(5%) 혜택까지 받으세요.
              </p>
            </div>

            <div className="rounded-2xl border border-black/[0.06] bg-[#F8F8F5] p-5 space-y-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111315] text-[#C8FF00]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <h2 className="font-display text-[15px] font-extrabold text-[#111315]">
                자동 면책 · 출석 · 노쇼 방어
              </h2>
              <p className="text-[12.5px] leading-relaxed text-[#5C6066]">
                안전 면책 자동 수집, 보증금 노쇼 방어, 대기자 자동 승격, 회차별 출석부, 공동 운영진 초대까지 올인원으로 지원합니다.
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 border-t border-black/[0.06] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-[12px] font-medium text-[#5C6066]">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                신용카드 등록 불필요
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                기존 명단 CSV 1초 이관
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                openAuthModal(
                  "5초 로그인 후 바로 30초 호스트 캘린더를 등록할 수 있습니다."
                )
              }
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#111315] px-6 py-3.5 text-[14px] font-extrabold text-[#C8FF00] shadow-md transition hover:brightness-110"
            >
              5초 로그인하고 30초 호스트 등록
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // STATE B: AUTHENTICATED BUT NO HOST PROFILE -> 30s ONBOARDING
  // ============================================================
  if (!myHostProfile) {
    return (
      <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:pt-8 sm:px-6 space-y-6">
        <HostOnboardingForm mode="create" />

        {coHostedSessions.length > 0 && (
          <section className="space-y-4 border-t border-black/[0.06] pt-6">
            <h2 className="font-display text-[19px] font-extrabold text-[#111315]">
              공동 운영진으로 참여 중인 세션 ({coHostedSessions.length})
            </h2>
            <div className="space-y-3">
              {coHostedSessions.map((session) => {
                const counts = getSessionCounts(session.id);
                return (
                  <div
                    key={session.id}
                    className="flex flex-col gap-3 rounded-[20px] border border-black/[0.06] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <h3 className="font-display text-[15px] font-bold text-[#111315]">
                        {session.title}
                      </h3>
                      <p className="mt-0.5 text-[12px] text-[#5C6066]">
                        확정 {counts.confirmed}/{session.capacity} ·{" "}
                        {session.locationName}
                      </p>
                    </div>
                    <Link
                      href={`/studio/sessions/${session.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-[12px] font-bold text-[#C8FF00]"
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

  // ============================================================
  // STATE C: FULL HOST STUDIO DASHBOARD
  // ============================================================
  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-8 sm:px-6 space-y-8">
      {/* Studio Header */}
      <section className="rounded-[24px] border border-black/[0.07] bg-white p-6 sm:p-8 shadow-[0_2px_10px_rgba(17,19,21,0.03)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-2.5 py-0.5 text-[11px] font-bold text-[#C8FF00]">
              호스트 OS · 평생 월 0원
            </span>
            <h1 className="mt-2 font-display text-[26px] sm:text-[30px] font-extrabold tracking-[-0.03em] text-[#111315]">
              {myHostProfile.name}
            </h1>
            <p className="mt-1 text-[14px] text-[#5C6066]">
              신청 수집 · 면책 동의 · 입금 1클릭 확정 · 출석 체크를 한곳에서 운영하세요.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyBioLink}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3.5 py-1.5 font-mono text-[12px] font-medium text-[#111315] hover:bg-black/[0.1]"
              >
                <Copy className="h-3.5 w-3.5 text-[#5C6066]" />
                back-to-raw.vercel.app/@{myHostProfile.handle}
              </button>
              <Link
                href={`/@${myHostProfile.handle}`}
                className="inline-flex items-center gap-1 rounded-full border border-black/[0.09] px-3 py-1.5 text-[12px] font-semibold text-[#3F4349] hover:border-[#111315] hover:text-[#111315]"
              >
                캘린더 보기 <ExternalLink className="h-3 w-3" />
              </Link>
              <Link
                href="/studio/profile"
                className="inline-flex items-center gap-1 rounded-full border border-black/[0.09] px-3 py-1.5 text-[12px] font-semibold text-[#3F4349] hover:border-[#111315] hover:text-[#111315]"
              >
                <Settings className="h-3 w-3" /> 설정
              </Link>
            </div>
          </div>

          <Link
            href="/studio/new"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#111315] px-5 py-3 text-[14px] font-extrabold text-[#C8FF00] shadow-sm transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            새 세션 만들기
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl bg-[#F8F8F5] p-4">
            <p className="text-[12px] text-[#5C6066]">운영 중인 세션</p>
            <p className="mt-1 font-display text-[24px] font-extrabold text-[#111315]">
              {mySessions.length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F8F5] p-4">
            <p className="text-[12px] text-[#5C6066]">참여 확정</p>
            <p className="mt-1 font-display text-[24px] font-extrabold text-[#111315]">
              {totalConfirmed}명
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50/80 p-4">
            <p className="text-[12px] text-amber-800">입금 확인 대기</p>
            <p className="mt-1 font-display text-[24px] font-extrabold text-amber-900">
              {totalPending}명
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F8F5] p-4">
            <p className="inline-flex items-center gap-1 text-[12px] text-[#5C6066]">
              <TrendingUp className="h-3.5 w-3.5" /> 유입 출처
            </p>
            <p className="mt-1 font-display text-[16px] font-extrabold text-[#111315]">
              내 링크 {fromHostLink} · 탐색{" "}
              <span className="text-emerald-700">+{fromDiscover}</span>
            </p>
          </div>
        </div>
      </section>

      {/* My Sessions */}
      <section className="space-y-4">
        <h2 className="font-display text-[19px] font-extrabold text-[#111315]">
          내 세션 관리 ({mySessions.length})
        </h2>

        {mySessions.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-black/15 bg-white p-10 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-[#111315]" />
            <h3 className="mt-3 font-display text-[18px] font-extrabold text-[#111315]">
              /@{myHostProfile.handle} 캘린더가 준비되었습니다!
            </h3>
            <p className="mt-1 text-[13px] text-[#5C6066]">
              이제 첫 세션을 열어 인스타 프로필이나 크루 단톡방에 공유해 보세요.
            </p>
            <Link
              href="/studio/new"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-5 py-2.5 text-[13px] font-extrabold text-[#C8FF00]"
            >
              <Plus className="h-4 w-4" /> 첫 세션 열기
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {mySessions.map((session) => {
              const counts = getSessionCounts(session.id);
              const sport = SPORT_META_CONFIG[session.sportCategory];
              const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
              const schedule =
                SCHEDULE_TYPE_CONFIG[session.scheduleType ?? "short"];

              return (
                <div
                  key={session.id}
                  className="flex flex-col gap-4 rounded-[20px] border border-black/[0.06] bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-black/[0.14] transition"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={session.posterUrl}
                      alt={session.title}
                      className="h-[66px] w-[88px] shrink-0 rounded-xl border border-black/[0.05] object-cover bg-[#F3F4F6]"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${pillar.pillClass}`}
                        >
                          {pillar.label}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${schedule.badgeClass}`}
                        >
                          {schedule.badge}
                        </span>
                        <span className="rounded-lg bg-black/[0.05] px-2 py-0.5 text-[11px] font-medium text-[#474B52]">
                          {sport.label}
                        </span>
                        <span className="rounded-lg bg-black/[0.05] px-2 py-0.5 text-[11px] font-medium text-[#474B52]">
                          {formatPriceLabel(
                            session.pricingType,
                            session.priceKrw
                          )}
                        </span>
                        {counts.pending > 0 && (
                          <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            대기·확인 {counts.pending}명
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1.5 font-display text-[16px] font-extrabold text-[#111315]">
                        {session.title}
                      </h3>

                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[12px] text-[#5C6066]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#8B9098]" />{" "}
                          {formatSessionDate(session.startsAt)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[#8B9098]" /> 확정{" "}
                          {counts.confirmed}/{session.capacity} · 대기{" "}
                          {counts.waitlisted} · 출석 {counts.attended}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copySessionLink(session.slug)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3.5 py-2 text-[12px] font-semibold text-[#111315] hover:bg-black/[0.1]"
                    >
                      <Copy className="h-3.5 w-3.5" /> 링크
                    </button>
                    <button
                      type="button"
                      onClick={() => cloneSession(session.id)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3.5 py-2 text-[12px] font-semibold text-[#111315] hover:bg-black/[0.1]"
                    >
                      <CopyPlus className="h-3.5 w-3.5" /> +7일 복제
                    </button>
                    <Link
                      href={`/studio/sessions/${session.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-[12px] font-bold text-[#C8FF00] hover:brightness-110"
                    >
                      콘솔 관리
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Co-Hosted Sessions Section */}
      {coHostedSessions.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-[19px] font-extrabold text-[#111315]">
            함께 운영하는 세션 · 공동 운영진 ({coHostedSessions.length})
          </h2>
          <div className="space-y-3">
            {coHostedSessions.map((session) => {
              const counts = getSessionCounts(session.id);
              const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
              const schedule =
                SCHEDULE_TYPE_CONFIG[session.scheduleType ?? "short"];
              return (
                <div
                  key={session.id}
                  className="flex flex-col gap-4 rounded-[20px] border border-black/[0.06] bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={session.posterUrl}
                      alt={session.title}
                      className="h-[66px] w-[88px] shrink-0 rounded-xl border border-black/[0.05] object-cover"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${pillar.pillClass}`}
                        >
                          {pillar.label}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${schedule.badgeClass}`}
                        >
                          {schedule.badge}
                        </span>
                        <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                          공동 운영진
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-[16px] font-extrabold text-[#111315]">
                        {session.title}
                      </h3>
                      <p className="mt-0.5 text-[12px] text-[#5C6066]">
                        확정 {counts.confirmed}/{session.capacity} ·{" "}
                        {session.locationName}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/studio/sessions/${session.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-[12px] font-bold text-[#C8FF00] hover:brightness-110"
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
