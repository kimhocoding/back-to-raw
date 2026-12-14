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
      {/* Studio Architectural Command Header */}
      <section className="overflow-hidden border border-[#0A0A0A] bg-white shadow-[6px_6px_0px_#0A0A0A]">
        <div className="border-b border-[#0A0A0A] bg-[#0A0A0A] p-6 sm:p-7 text-white">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 border border-white/25 px-3 py-1 font-mono text-[10px] font-bold text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF4500]" />
                HOST OPERATING SYSTEM · 월 0원
              </div>
              <h1 className="mt-2.5 text-2xl sm:text-3xl font-black tracking-tight">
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
                    className="inline-flex items-center gap-1.5 border border-white/30 bg-white/10 px-3.5 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-white/20"
                  >
                    <Copy className="h-3.5 w-3.5 text-[#FF4500]" />
                    backtoraw.kr/@{myHostProfile.handle}
                  </button>
                  <Link
                    href={`/@${myHostProfile.handle}`}
                    className="inline-flex items-center gap-1 border border-white/25 px-3 py-1.5 font-mono text-[11px] font-bold text-white/85 hover:bg-white/10"
                  >
                    미리보기 <ExternalLink className="h-3 w-3" />
                  </Link>
                  <Link
                    href="/studio/profile"
                    className="inline-flex items-center gap-1 border border-white/25 px-3 py-1.5 font-mono text-[11px] font-bold text-white/85 hover:bg-white/10"
                  >
                    <Settings className="h-3 w-3" /> 프로필 설정
                  </Link>
                </div>
              )}
            </div>

            <Link
              href="/studio/new"
              className="inline-flex items-center justify-center gap-2 bg-[#FF4500] px-6 py-4 font-mono text-[13px] font-bold text-white transition hover:bg-[#E03D00]"
            >
              <Plus className="h-5 w-5" />
              30초 세션 개설하기
            </Link>
          </div>
        </div>

        {/* 4-Col Architectural KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-[#F6F6F2] font-mono">
          <div className="border-b border-r border-[#0A0A0A] p-4 lg:border-b-0">
            <p className="text-[10px] font-bold text-[#52544F]">OPEN SESSIONS</p>
            <p className="mt-1 text-2xl font-black text-[#0A0A0A]">{mySessions.length}</p>
            <p className="mt-0.5 font-sans text-[11px] text-[#52544F]">운영 중인 세션</p>
          </div>
          <div className="border-b border-[#0A0A0A] p-4 lg:border-b-0 lg:border-r">
            <p className="text-[10px] font-bold text-[#52544F]">CONFIRMED</p>
            <p className="mt-1 text-2xl font-black text-[#0A0A0A]">{totalConfirmed}명</p>
            <p className="mt-0.5 font-sans text-[11px] text-[#52544F]">참여 확정 인원</p>
          </div>
          <div className="border-r border-[#0A0A0A] bg-amber-50 p-4">
            <p className="text-[10px] font-bold text-amber-800">PENDING PAYMENT</p>
            <p className="mt-1 text-2xl font-black text-[#FF4500]">{totalPending}명</p>
            <p className="mt-0.5 font-sans text-[11px] text-amber-900">1클릭 입금 확인 대기</p>
          </div>
          <div className="p-4">
            <p className="inline-flex items-center gap-1 text-[10px] font-bold text-[#52544F]">
              <TrendingUp className="h-3 w-3 text-[#FF4500]" /> ATTRIBUTION
            </p>
            <p className="mt-1 text-base font-black text-[#0A0A0A]">
              내 링크 {fromHostLink} · 앱 신규{" "}
              <span className="text-[#FF4500]">{fromDiscover}</span>
            </p>
            <p className="mt-0.5 font-sans text-[11px] text-[#52544F]">공정 유입 출처 자동 추적</p>
          </div>
        </div>
      </section>

      {!myHostProfile && (
        <div className="border border-[#0A0A0A] bg-white p-8 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#FF4500]" />
          <h2 className="mt-3 text-lg font-black text-[#0A0A0A]">
            첫 세션을 열면 전용 링크인바이오 홈이 자동 생성됩니다!
          </h2>
          <p className="mt-1 text-[13px] text-[#52544F]">
            현재 계정은 참가자 계정({currentUser.displayName})입니다. 바로 세션을 열어 호스트를 시작하거나, 우측 상단 계정 메뉴에서 호스트 계정(김호진)으로 전환해 보세요.
          </p>
          <Link
            href="/studio/new"
            className="mt-5 inline-flex items-center gap-2 bg-[#0A0A0A] px-6 py-3 font-mono text-[12px] font-bold text-white hover:bg-[#FF4500]"
          >
            <Plus className="h-4 w-4" /> 첫 세션 30초 만에 개설하기
          </Link>
        </div>
      )}

      {myHostProfile && (
        <section className="space-y-4">
          <div className="border-b border-[#0A0A0A] pb-2">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
              MANAGE SESSIONS
            </p>
            <h2 className="text-lg font-black text-[#0A0A0A]">
              내 세션 관리 ({mySessions.length})
            </h2>
          </div>

          <div className="space-y-3.5">
            {mySessions.map((session) => {
              const counts = getSessionCounts(session.id);
              const sport = SPORT_META_CONFIG[session.sportCategory];

              return (
                <div
                  key={session.id}
                  className="flex flex-col gap-4 border border-[#0A0A0A] bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between transition hover:shadow-[4px_4px_0px_#0A0A0A]"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={session.posterUrl}
                      alt={session.title}
                      className="h-20 w-24 shrink-0 border border-[#0A0A0A] object-cover bg-[#0A0A0A]"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="bg-[#0A0A0A] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          {sport.tag}
                        </span>
                        <span className="border border-[#0A0A0A]/25 bg-[#F6F6F2] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A]">
                          {formatPriceLabel(session.pricingType, session.priceKrw)}
                        </span>
                        {counts.pending > 0 && (
                          <span className="bg-[#FF4500] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                            입금대기 {counts.pending}명
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1.5 text-[16px] font-black text-[#0A0A0A]">
                        {session.title}
                      </h3>

                      <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#52544F]">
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

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copySessionLink(session.slug)}
                      className="inline-flex items-center gap-1.5 border border-[#0A0A0A] bg-white px-3 py-2 font-mono text-[11px] font-bold text-[#0A0A0A] hover:bg-[#F6F6F2]"
                    >
                      <Copy className="h-3.5 w-3.5" /> 링크
                    </button>
                    <button
                      type="button"
                      onClick={() => cloneSession(session.id)}
                      className="inline-flex items-center gap-1.5 border border-[#0A0A0A] bg-[#F6F6F2] px-3 py-2 font-mono text-[11px] font-bold text-[#0A0A0A] hover:bg-[#ECECE6]"
                    >
                      <CopyPlus className="h-3.5 w-3.5" /> +7일 복제
                    </button>
                    <Link
                      href={`/studio/sessions/${session.id}`}
                      className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] font-bold text-white hover:bg-[#FF4500]"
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
