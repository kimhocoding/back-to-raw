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
import { SPORT_META_CONFIG } from "@/lib/types";

export default function HostStudioPage() {
  const {
    currentUser,
    myHostProfile,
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
    showToast(`인스타 프로필용 링크 복사 완료: ${url}`, "volt");
  };

  const copySessionLink = (slug: string) => {
    const url = `${window.location.origin}/s/${slug}?ref=host`;
    navigator.clipboard?.writeText(url);
    showToast("호스트 직결 세션 링크(?ref=host)가 복사되었습니다!", "volt");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 space-y-6">
      {/* Studio Dark Command Header */}
      <section className="btr-kinetic-grid overflow-hidden rounded-[28px] p-6 sm:p-8 text-white">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-mono text-[11px] font-bold text-[#CCFF00]">
              HOST OPERATING SYSTEM · 월 0원
            </div>
            <h1 className="mt-2.5 text-2xl sm:text-3xl font-bold tracking-tight">
              {myHostProfile ? myHostProfile.name : `${currentUser.displayName} 호스트 스튜디오`}
            </h1>
            <p className="mt-1 text-[13px] text-white/70">
              구글폼·계좌 대조·엑셀·면책 동의서 없이, 링크 1개로 모든 세션을 운영하세요.
            </p>

            {myHostProfile && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={copyBioLink}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 font-mono text-[12px] font-semibold text-white hover:bg-white/20"
                >
                  <Copy className="h-3.5 w-3.5 text-[#CCFF00]" />
                  backtoraw.kr/@{myHostProfile.handle}
                </button>
                <Link
                  href={`/@${myHostProfile.handle}`}
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-[12px] font-semibold text-white/85 hover:bg-white/10"
                >
                  미리보기 <ExternalLink className="h-3 w-3" />
                </Link>
                <Link
                  href="/studio/profile"
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-[12px] font-semibold text-white/85 hover:bg-white/10"
                >
                  <Settings className="h-3 w-3" /> 프로필 설정
                </Link>
              </div>
            )}
          </div>

          <Link
            href="/studio/new"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#CCFF00] px-6 py-4 text-[14px] font-extrabold text-[#0C0D0C] shadow-lg transition hover:bg-[#B8EB00]"
          >
            <Plus className="h-5 w-5" />
            30초 세션 개설하기
          </Link>
        </div>

        {/* KPI Row */}
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
            <p className="font-mono text-[10px] uppercase text-white/60">OPEN SESSIONS</p>
            <p className="mt-1 font-mono text-2xl font-bold">{mySessions.length}</p>
            <p className="mt-0.5 text-[11px] text-white/60">운영 중인 세션</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
            <p className="font-mono text-[10px] uppercase text-white/60">CONFIRMED</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#CCFF00]">
              {totalConfirmed}명
            </p>
            <p className="mt-0.5 text-[11px] text-white/60">참여 확정 인원</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
            <p className="font-mono text-[10px] uppercase text-white/60">PENDING PAYMENT</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#FF8C42]">
              {totalPending}명
            </p>
            <p className="mt-0.5 text-[11px] text-white/60">1클릭 입금 확인 대기</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
            <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-white/60">
              <TrendingUp className="h-3 w-3 text-[#CCFF00]" /> ATTRIBUTION
            </p>
            <p className="mt-1 font-mono text-lg font-bold">
              내 링크 {fromHostLink} · 앱 신규{" "}
              <span className="text-[#CCFF00]">{fromDiscover}</span>
            </p>
            <p className="mt-0.5 text-[11px] text-white/60">
              공정 유입 출처 자동 추적 중
            </p>
          </div>
        </div>
      </section>

      {/* No Host Profile Yet (e.g., Switched to Guest Account) */}
      {!myHostProfile && (
        <div className="rounded-[24px] border border-black/[0.09] bg-white p-8 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#0C0D0C]" />
          <h2 className="mt-3 text-lg font-bold text-[#0C0D0C]">
            첫 세션을 열면 전용 링크인바이오 홈이 자동 생성됩니다!
          </h2>
          <p className="mt-1 text-[13px] text-[#5C5F5A]">
            현재 계정은 참가자 계정({currentUser.displayName})입니다. 바로 세션을 열어 호스트를 시작하거나, 우측 상단 계정 메뉴에서 호스트 계정(김호진)으로 전환해 관리 콘솔을 테스트해 보세요.
          </p>
          <Link
            href="/studio/new"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0C0D0C] px-6 py-3 text-[13px] font-bold text-[#CCFF00]"
          >
            <Plus className="h-4 w-4" /> 첫 세션 30초 만에 개설하기
          </Link>
        </div>
      )}

      {/* Sessions Management List */}
      {myHostProfile && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#5C5F5A]">
                MANAGE SESSIONS
              </p>
              <h2 className="text-lg font-bold text-[#0C0D0C]">
                내 세션 관리 ({mySessions.length})
              </h2>
            </div>
          </div>

          <div className="space-y-3.5">
            {mySessions.map((session) => {
              const counts = getSessionCounts(session.id);
              const sport = SPORT_META_CONFIG[session.sportCategory];

              return (
                <div
                  key={session.id}
                  className="flex flex-col gap-4 rounded-[22px] border border-black/[0.09] bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={session.posterUrl}
                      alt={session.title}
                      className="h-20 w-24 shrink-0 rounded-2xl object-cover bg-[#0C0D0C]"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-[#0C0D0C] px-2 py-0.5 font-mono text-[10px] font-bold text-[#CCFF00]">
                          {sport.tag}
                        </span>
                        <span className="rounded-md bg-[#F4F4F0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0C0D0C]">
                          {formatPriceLabel(session.pricingType, session.priceKrw)}
                        </span>
                        {counts.pending > 0 && (
                          <span className="rounded-md bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                            입금대기 {counts.pending}명
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1.5 text-[16px] font-bold text-[#0C0D0C]">
                        {session.title}
                      </h3>

                      <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#5C5F5A]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {formatSessionDate(session.startsAt)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3" /> 확정 {counts.confirmed}/{session.capacity} · 대기{" "}
                          {counts.waitlisted} · 출석 {counts.attended}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Host Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copySessionLink(session.slug)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-black/12 bg-white px-3 py-2 text-[12px] font-bold text-[#0C0D0C] hover:border-black/30"
                    >
                      <Copy className="h-3.5 w-3.5" /> 링크
                    </button>
                    <button
                      type="button"
                      onClick={() => cloneSession(session.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F4F0] px-3 py-2 text-[12px] font-bold text-[#0C0D0C] hover:bg-[#E7E7DF]"
                      title="다음 주 동일 요일(+7일)로 정기런 복제"
                    >
                      <CopyPlus className="h-3.5 w-3.5" /> +7일 복제
                    </button>
                    <Link
                      href={`/studio/sessions/${session.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C0D0C] px-4 py-2 text-[12px] font-bold text-[#CCFF00] hover:bg-black/85"
                    >
                      참여자 관리 콘솔
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
