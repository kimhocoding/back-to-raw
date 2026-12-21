"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { formatPriceLabel, formatSessionDate } from "@/lib/format";
import {
  PILLAR_CONFIG,
  SCHEDULE_TYPE_CONFIG,
  SPORT_META_CONFIG,
  SessionPillar,
} from "@/lib/types";
import { HostOnboardingForm } from "@/components/HostOnboardingForm";
import { StudioSubNav } from "@/components/StudioSubNav";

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
    deleteSession,
    showToast,
  } = useApp();

  const mySessions = myHostProfile
    ? sessions
        .filter((s) => s.hostId === myHostProfile.id)
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    : [];
  const [studioPillarFilter, setStudioPillarFilter] = useState<"all" | SessionPillar>("all");
  const [openMenuSessionId, setOpenMenuSessionId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const filteredMySessions =
    studioPillarFilter === "all"
      ? mySessions
      : mySessions.filter((s) => s.pillar === studioPillarFilter);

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
    const url = `${window.location.origin}/s/${encodeURIComponent(slug)}?ref=host`;
    navigator.clipboard?.writeText(url);
    showToast("호스트 직결 세션 링크(?ref=host)가 복사되었습니다.", "dark");
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteSession(deleteTarget.id);
      if (res.ok) {
        setDeleteTarget(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  // ============================================================
  // STATE A: LOGGED-OUT SALES-READY HOST LANDING (Swiss Editorial)
  // ============================================================
  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-[1040px] px-4 pt-8 pb-24 sm:pt-12 sm:px-6 md:pb-16">
        <div data-testid="studio-sales-landing" className="space-y-8">
          {/* Swiss Editorial Masthead */}
          <header className="border-b border-[#0E0F10] pb-6">
            <p className="inline-flex items-center gap-2 font-mono text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
              <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
              HOST OS · 누구나 30초 무료 시작
            </p>

            <h1 className="mt-3 font-display text-[32px] sm:text-[42px] font-extrabold leading-[1.12] tracking-[-0.04em] text-[#0E0F10] break-keep">
              호스트 · 크루 평생 월 0원
            </h1>

            <p className="mt-2.5 max-w-2xl text-[15px] sm:text-[16px] leading-relaxed text-[#5A5D62] break-keep">
              링크 하나로 신청·면책·입금·출석까지 끝내세요. 구글폼, 계좌 확인, 엑셀 명단 정리 없이 30초 만에 나만의 커뮤니티 캘린더를 열 수 있습니다.
            </p>
          </header>

          {/* 3-Column Core Value Grid */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] p-5 space-y-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[#0E0F10] text-white">
                <Wallet className="h-4 w-4" />
              </div>
              <h2 className="font-display text-[15.5px] font-extrabold tracking-[-0.02em] text-[#0E0F10]">
                월 0원 · 티켓 100% 정산
              </h2>
              <p className="text-[12.5px] leading-relaxed text-[#5A5D62] break-keep">
                호스트 구독료는 평생 0원. 유료 티켓은 티켓가 100% 정산(수수료 게스트 부담)으로 수익을 온전히 가져가세요.
              </p>
            </div>

            <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] p-5 space-y-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[#0E0F10] text-white">
                <Link2 className="h-4 w-4" />
              </div>
              <h2 className="font-display text-[15.5px] font-extrabold tracking-[-0.02em] text-[#0E0F10]">
                인스타용{" "}
                <code className="rounded-[4px] border border-[#DCDAD3] bg-white px-1.5 py-0.5 font-mono text-[12px] text-[#0E0F10]">
                  /@handle
                </code>{" "}
                캘린더
              </h2>
              <p className="text-[12.5px] leading-relaxed text-[#5A5D62] break-keep">
                나만의 브랜드 주소로 정기 크루·클래스·원데이 이벤트를 한곳에 모으고, 공유 링크 우대 수수료(7%) 혜택까지 받으세요.
              </p>
            </div>

            <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] p-5 space-y-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[#0E0F10] text-white">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <h2 className="font-display text-[15.5px] font-extrabold tracking-[-0.02em] text-[#0E0F10]">
                자동 면책 · 출석 · 노쇼 방어
              </h2>
              <p className="text-[12.5px] leading-relaxed text-[#5A5D62] break-keep">
                안전 면책 자동 수집, 보증금 노쇼 방어, 대기자 자동 승격, 회차별 출석부, 공동 운영진 초대까지 올인원으로 지원합니다.
              </p>
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div className="flex flex-col gap-4 border-t border-[#E6E5E0] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4 text-[12.5px] font-medium text-[#5A5D62]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0E0F10]" />
                신용카드 등록 불필요
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0E0F10]" />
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
              className="inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] px-6 py-3.5 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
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
      <div className="mx-auto max-w-[1160px] px-4 pt-6 pb-24 sm:pt-8 sm:px-6 md:pb-12 space-y-8">
        <HostOnboardingForm mode="create" />

        {coHostedSessions.length > 0 && (
          <section className="space-y-4 border-t border-[#E6E5E0] pt-6">
            <h2 className="font-display text-[19px] font-extrabold tabular-nums text-[#0E0F10]">
              공동 운영진으로 참여 중인 세션 ({coHostedSessions.length})
            </h2>
            <div className="space-y-3">
              {coHostedSessions.map((session) => {
                const counts = getSessionCounts(session.id);
                return (
                  <div
                    key={session.id}
                    className="flex flex-col gap-3 rounded-[8px] border border-[#E6E5E0] bg-white p-4 transition-colors hover:border-[#0E0F10] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <h3 className="font-display text-[15px] font-bold text-[#0E0F10]">
                        {session.title}
                      </h3>
                      <p className="mt-0.5 text-[12px] tabular-nums text-[#5A5D62]">
                        확정 {counts.confirmed}/{session.capacity} ·{" "}
                        {session.locationName}
                      </p>
                    </div>
                    <Link
                      href={`/studio/sessions/${session.id}`}
                      className="inline-flex items-center gap-1.5 self-start rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E] sm:self-auto"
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
    <div className="mx-auto max-w-[1160px] px-4 pt-6 pb-24 sm:px-6 md:pb-12 space-y-7">
      <StudioSubNav active="sessions" />

      {/* Studio Header + KPI Grid */}
      <section className="rounded-[8px] border border-[#E6E5E0] bg-white p-6 sm:p-7">
        <div className="flex flex-col gap-5 border-b border-[#E6E5E0] pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
              <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
              호스트 OS · 평생 월 0원
            </p>
            <h1 className="mt-2 font-display text-[26px] sm:text-[32px] font-extrabold tracking-[-0.035em] text-[#0E0F10]">
              {myHostProfile.name}
            </h1>
            <p className="mt-1 text-[13.5px] text-[#5A5D62]">
              신청 수집 · 면책 동의 · 입금 1클릭 확정 · 출석 체크를 한곳에서 운영하세요.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyBioLink}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-1.5 font-mono text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
              >
                <Copy className="h-3.5 w-3.5 text-[#5A5D62]" />
                backtoraw.kr/@{myHostProfile.handle}
              </button>
              <Link
                href={`/@${myHostProfile.handle}`}
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
              >
                캘린더 보기 <ExternalLink className="h-3 w-3" />
              </Link>
              <Link
                href="/studio/profile"
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
              >
                <Settings className="h-3 w-3" /> 설정
              </Link>
            </div>
          </div>

          <Link
            href="/studio/new"
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-[6px] bg-[#0E0F10] px-5 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-[#E8451E] lg:self-auto"
          >
            <Plus className="h-4 w-4" />
            새 세션 만들기
          </Link>
        </div>

        {/* Slim Horizontal KPI Strip (Zero Gray Box Clutter) */}
        <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-[#E6E5E0] py-4 sm:grid-cols-4">
          <div>
            <p className="text-[11px] font-medium text-[#8E9298]">운영 중인 세션</p>
            <p className="mt-0.5 font-display text-[22px] font-extrabold tabular-nums text-[#0E0F10]">
              {mySessions.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#8E9298]">참여 확정</p>
            <p className="mt-0.5 font-display text-[22px] font-extrabold tabular-nums text-[#0E0F10]">
              {totalConfirmed}명
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#8E9298]">입금·승인 대기</p>
            <p
              className={`mt-0.5 font-display text-[22px] font-extrabold tabular-nums ${
                totalPending > 0 ? "text-[#E8451E]" : "text-[#0E0F10]"
              }`}
            >
              {totalPending}명
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#8E9298]">유입 출처</p>
            <p className="mt-1 font-display text-[15px] font-extrabold tabular-nums text-[#0E0F10]">
              내 링크 {fromHostLink} · 탐색{" "}
              <span className="text-[#E8451E]">+{fromDiscover}</span>
            </p>
          </div>
        </div>
      </section>

      {/* My Sessions */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 border-b border-[#0E0F10] pb-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-display text-[19px] font-extrabold tabular-nums text-[#0E0F10]">
            내 세션 관리 ({filteredMySessions.length})
          </h2>

          <div
            role="tablist"
            aria-label="내 세션 유형 필터"
            className="inline-flex items-center rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-1 gap-1 self-start sm:self-auto"
          >
            {(
              [
                { id: "all", label: "전체" },
                { id: "event", label: "이벤트" },
                { id: "crew", label: "크루" },
                { id: "class", label: "클래스" },
              ] as Array<{ id: "all" | SessionPillar; label: string }>
            ).map((tab) => {
              const count =
                tab.id === "all"
                  ? mySessions.length
                  : mySessions.filter((s) => s.pillar === tab.id).length;
              const active = studioPillarFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStudioPillarFilter(tab.id)}
                  className={`inline-flex items-center gap-1 rounded-[4px] px-3 py-1 text-[12px] transition-colors ${
                    active
                      ? "bg-[#0E0F10] font-bold text-white"
                      : "font-semibold text-[#5A5D62] hover:text-[#0E0F10]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-grotesk text-[10.5px] tabular-nums ${
                      active ? "text-white/75" : "text-[#8E9298]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {mySessions.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/50 p-10 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-[#0E0F10]" />
            <h3 className="mt-3 font-display text-[18px] font-extrabold text-[#0E0F10]">
              /@{myHostProfile.handle} 캘린더가 준비되었습니다.
            </h3>
            <p className="mt-1 text-[13px] text-[#5A5D62]">
              이제 첫 세션을 열어 인스타 프로필이나 크루 단톡방에 공유해 보세요.
            </p>
            <Link
              href="/studio/new"
              className="mt-5 inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              <Plus className="h-4 w-4" /> 첫 세션 열기
            </Link>
          </div>
        ) : filteredMySessions.length === 0 ? (
          <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] p-8 text-center">
            <p className="text-[13.5px] font-bold text-[#0E0F10]">
              선택한 유형의 세션이 아직 없습니다.
            </p>
            <Link
              href="/studio/new"
              className="mt-3 inline-flex items-center gap-1 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12px] font-bold text-white hover:bg-[#E8451E]"
            >
              <Plus className="h-3.5 w-3.5" /> 새 세션 만들기
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#E6E5E0]">
            {filteredMySessions.map((session) => {
              const counts = getSessionCounts(session.id);
              const sport = SPORT_META_CONFIG[session.sportCategory];
              const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
              const schedule =
                SCHEDULE_TYPE_CONFIG[session.scheduleType ?? "short"];
              const isMenuOpen = openMenuSessionId === session.id;

              return (
                <div
                  key={session.id}
                  className="flex flex-col gap-3.5 py-4 first:pt-2 sm:py-5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <img
                      src={session.posterUrl}
                      alt={session.title}
                      className="h-[60px] w-[80px] sm:h-[66px] sm:w-[88px] shrink-0 rounded-[6px] border border-[#E6E5E0] object-cover bg-[#EEEDE8]"
                    />
                    <div className="min-w-0">
                      {/* Light 1-Line Text Meta + Max 1 Alert/Special Badge */}
                      <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#5A5D62]">
                        <span className="font-semibold text-[#0E0F10]">
                          {pillar.label}
                          {session.scheduleType === "regular" ? ` · ${schedule.badge}` : ""}
                        </span>
                        <span className="text-[#DCDAD3]" aria-hidden="true">·</span>
                        <span>{sport.label}</span>
                        <span className="text-[#DCDAD3]" aria-hidden="true">·</span>
                        <span className="font-grotesk font-bold tabular-nums text-[#0E0F10]">
                          {formatPriceLabel(session.pricingType, session.priceKrw)}
                        </span>
                        {counts.pending > 0 ? (
                          <span className="rounded-[4px] border border-[#E8451E]/30 bg-[#E8451E]/[0.08] px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums text-[#E8451E]">
                            대기 {counts.pending}명
                          </span>
                        ) : session.visibility === "members_only" ? (
                          <span className="rounded-[4px] bg-[#0E0F10] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                            정회원 전용
                          </span>
                        ) : null}
                      </div>

                      <h3 className="mt-1 font-display text-[16px] font-extrabold leading-snug text-[#0E0F10] break-keep">
                        {session.title}
                      </h3>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] tabular-nums text-[#5A5D62]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#8E9298]" />{" "}
                          {formatSessionDate(session.startsAt)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[#8E9298]" /> 확정{" "}
                          {counts.confirmed}/{session.capacity} · 출석 {counts.attended}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Clean 2-Button + Overflow Menu Action Bar (Never wraps messily on 390px) */}
                  <div className="flex items-center gap-2 shrink-0 pl-[94px] sm:pl-[102px] lg:pl-0">
                    <button
                      type="button"
                      onClick={() => copySessionLink(session.slug)}
                      className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
                    >
                      <Copy className="h-3.5 w-3.5 text-[#5A5D62]" /> 링크
                    </button>

                    <Link
                      href={`/studio/sessions/${session.id}`}
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                    >
                      관리 <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <div className="relative">
                      <button
                        type="button"
                        aria-label="세션 더보기 메뉴"
                        aria-expanded={isMenuOpen}
                        onClick={() =>
                          setOpenMenuSessionId(isMenuOpen ? null : session.id)
                        }
                        className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-white text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>

                      {isMenuOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-30"
                            onClick={() => setOpenMenuSessionId(null)}
                          />
                          <div className="absolute right-0 z-40 mt-1.5 w-36 overflow-hidden rounded-[6px] border border-[#DCDAD3] bg-white py-1 shadow-[0_12px_28px_-12px_rgba(14,15,16,0.22)]">
                            <Link
                              href={`/studio/new?edit=${session.id}`}
                              data-testid={`studio-edit-session-${session.id}`}
                              onClick={() => setOpenMenuSessionId(null)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:bg-[#F5F4F0]"
                            >
                              <Pencil className="h-3.5 w-3.5 text-[#5A5D62]" /> 세션 수정
                            </Link>
                            <button
                              type="button"
                              data-testid={`studio-delete-session-${session.id}`}
                              onClick={() => {
                                setOpenMenuSessionId(null);
                                setDeleteTarget({ id: session.id, title: session.title });
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] font-semibold text-[#5A5D62] transition-colors hover:bg-[#E8451E]/[0.08] hover:text-[#E8451E]"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> 세션 삭제
                            </button>
                          </div>
                        </>
                      )}
                    </div>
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
          <div className="border-b border-[#E6E5E0] pb-2.5">
            <h2 className="font-display text-[19px] font-extrabold tabular-nums text-[#0E0F10]">
              함께 운영하는 세션 · 공동 운영진 ({coHostedSessions.length})
            </h2>
          </div>
          <div className="space-y-3">
            {coHostedSessions.map((session) => {
              const counts = getSessionCounts(session.id);
              const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
              const schedule =
                SCHEDULE_TYPE_CONFIG[session.scheduleType ?? "short"];
              return (
                <div
                  key={session.id}
                  className="flex flex-col gap-4 rounded-[8px] border border-[#E6E5E0] bg-white p-4 sm:p-5 transition-colors hover:border-[#0E0F10] lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <img
                      src={session.posterUrl}
                      alt={session.title}
                      className="h-[66px] w-[88px] shrink-0 rounded-[6px] border border-[#E6E5E0] object-cover bg-[#EEEDE8]"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2 py-0.5 text-[11px] font-semibold text-[#0E0F10]">
                          {pillar.label}
                        </span>
                        <span className="rounded-[4px] border border-[#E6E5E0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#5A5D62]">
                          {schedule.badge}
                        </span>
                        <span className="rounded-[4px] border border-[#0E0F10] bg-[#0E0F10] px-2 py-0.5 text-[11px] font-semibold text-white">
                          공동 운영진
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-[16px] font-extrabold text-[#0E0F10] break-keep">
                        {session.title}
                      </h3>
                      <p className="mt-0.5 text-[12px] tabular-nums text-[#5A5D62]">
                        확정 {counts.confirmed}/{session.capacity} ·{" "}
                        {session.locationName}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/studio/sessions/${session.id}`}
                    className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E] lg:self-auto"
                  >
                    운영 콘솔 열기 <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2-Step Session Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="studio-delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >
          <div
            className="w-full max-w-[420px] rounded-[8px] border border-[#0E0F10] bg-white p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E6E5E0] pb-4">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#E8451E]">
                  <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
                  PERMANENT DELETE
                </p>
                <h2
                  id="studio-delete-modal-title"
                  className="mt-1.5 font-display text-[18px] font-extrabold tracking-[-0.02em] text-[#0E0F10] break-keep"
                >
                  &ldquo;{deleteTarget.title}&rdquo;을(를) 영구 삭제할까요?
                </h2>
              </div>
              <button
                type="button"
                aria-label="닫기"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#E6E5E0] text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10] disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3.5 text-[12.5px] leading-relaxed text-[#5A5D62] break-keep">
              삭제 후에는 세션 정보·회차 일정·초대 링크를 복구할 수 없습니다. 활성 참여자나 결제 완료 건이 있는 세션은 안전을 위해 삭제가 차단됩니다.
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-2 text-[12.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="button"
                data-testid="studio-confirm-delete-btn"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#E8451E] px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-[#0E0F10] disabled:opacity-50"
              >
                {deleting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                {deleting ? "삭제 중..." : "영구 삭제"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
