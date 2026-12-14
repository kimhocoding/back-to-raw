"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Ticket,
  Calendar,
  MapPin,
  ExternalLink,
  BellRing,
  ArrowRight,
  BadgeCheck,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { formatSessionDate, getStatusLabel } from "@/lib/format";
import { CheckinPassModal } from "@/components/CheckinPassModal";
import { RegistrationItem, SessionItem } from "@/lib/types";

export default function MyActivityPage() {
  const {
    currentUser,
    registrations,
    hosts,
    followedHostIds,
    getSessionById,
    getHostById,
    cancelMyRegistration,
    toggleFollowHost,
  } = useApp();

  const [activePass, setActivePass] = useState<{
    session: SessionItem;
    registration: RegistrationItem;
  } | null>(null);

  const myRegs = registrations
    .filter((r) => r.userId === currentUser.id && r.status !== "cancelled")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const followedHosts = hosts.filter((h) => followedHostIds.includes(h.id));

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 space-y-6">
      {/* User Trust Profile Card */}
      <section className="btr-dark-grid overflow-hidden rounded-[26px] border border-white/[0.11] p-6 text-white">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#CCFF00] bg-[#080808] font-mono text-xl font-black text-[#CCFF00]">
              {currentUser.avatarInitials}
            </span>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00] px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-[#080808]">
                <ShieldCheck className="h-3 w-3" /> RAW TRUST PROFILE
              </span>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight">
                {currentUser.displayName}
              </h1>
              <p className="text-[12px] text-[#A0A49E]">{currentUser.bio}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/[0.08] bg-[#080808]/80 px-4 py-3 text-center">
              <p className="font-mono text-xl font-bold text-[#CCFF00]">
                {currentUser.attendanceRate}%
              </p>
              <p className="text-[10px] text-[#A0A49E]">출석 신뢰도</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#080808]/80 px-4 py-3 text-center">
              <p className="font-mono text-xl font-bold text-white">
                {currentUser.totalAttended}
              </p>
              <p className="text-[10px] text-[#A0A49E]">완료 세션</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#080808]/80 px-4 py-3 text-center">
              <p className="font-mono text-xl font-bold text-white">
                {currentUser.totalNoshow}
              </p>
              <p className="text-[10px] text-[#A0A49E]">노쇼 횟수</p>
            </div>
          </div>
        </div>
      </section>

      {/* My Registered Sessions */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#6C706A]">
              MY PASSES & REGISTRATIONS
            </p>
            <h2 className="text-lg font-bold text-white">
              신청한 세션 ({myRegs.length})
            </h2>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-mono text-[12px] font-bold text-[#CCFF00] hover:underline"
          >
            세션 더 찾기 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {myRegs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-[#111211] p-10 text-center">
            <p className="text-sm font-bold text-white">아직 신청한 세션이 없습니다.</p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-5 py-2.5 text-[13px] font-extrabold text-[#080808]"
            >
              이번 주 세션 탐색하기
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {myRegs.map((reg) => {
              const session = getSessionById(reg.sessionId);
              if (!session) return null;
              const host = getHostById(session.hostId);
              const statusInfo = getStatusLabel(reg.status);
              const isConfirmed =
                reg.status === "confirmed" || reg.status === "attended";

              return (
                <div
                  key={reg.id}
                  className="flex flex-col justify-between overflow-hidden rounded-[22px] border border-white/[0.09] bg-[#111211] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                          statusInfo.tone === "volt"
                            ? "bg-[#CCFF00] text-[#080808]"
                            : statusInfo.tone === "amber"
                              ? "border border-amber-400/35 bg-amber-400/15 text-amber-200"
                              : statusInfo.tone === "dark"
                                ? "border border-[#CCFF00]/40 bg-[#CCFF00]/10 text-[#CCFF00]"
                                : "border border-white/15 bg-white/[0.05] text-[#A0A49E]"
                        }`}
                      >
                        {statusInfo.label}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#CCFF00]">
                        {reg.checkinCode}
                      </span>
                    </div>

                    <Link
                      href={`/s/${session.slug}`}
                      className="mt-2.5 block text-[16px] font-bold leading-snug text-white hover:text-[#CCFF00] transition-colors"
                    >
                      {session.title}
                    </Link>

                    <div className="mt-2.5 space-y-1 text-[12px] text-[#A0A49E]">
                      <p className="flex items-center gap-1.5 font-mono">
                        <Calendar className="h-3.5 w-3.5 text-[#6C706A]" />
                        {formatSessionDate(session.startsAt)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#6C706A]" />
                        {session.locationName}
                      </p>
                      <p className="font-medium text-white/85">
                        옵션: {reg.selectedOption}
                        {host ? ` · ${host.name}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.08] pt-3.5">
                    <button
                      type="button"
                      onClick={() => setActivePass({ session, registration: reg })}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#CCFF00] px-3 py-2 text-[12px] font-extrabold text-[#080808]"
                    >
                      <Ticket className="h-3.5 w-3.5" /> 체크인 패스
                    </button>
                    {isConfirmed && session.openchatUrl && (
                      <a
                        href={session.openchatUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-3 py-2 text-[12px] font-bold text-white hover:bg-white/10"
                      >
                        오픈채팅 <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => cancelMyRegistration(reg.id)}
                      className="rounded-full border border-white/12 px-3 py-2 text-[12px] font-semibold text-[#A0A49E] hover:border-red-400 hover:text-red-400"
                    >
                      취소
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Followed Hosts */}
      <section className="space-y-3.5">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#6C706A]">
            OPEN ALERTS
          </p>
          <h2 className="text-lg font-bold text-white">
            팔로우 중인 호스트 ({followedHosts.length})
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {followedHosts.map((host) => (
            <div
              key={host.id}
              className="flex items-center justify-between rounded-2xl border border-white/[0.09] bg-[#111211] p-4"
            >
              <Link href={`/@${host.handle}`} className="flex items-center gap-3 group">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#080808] font-mono text-xs font-bold text-[#CCFF00]">
                  {host.avatarInitials}
                </span>
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-[14px] font-bold text-white group-hover:text-[#CCFF00]">
                      {host.name}
                    </span>
                    {host.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-[#3B82F6]" />}
                  </div>
                  <p className="font-mono text-[11px] text-[#6C706A]">/@{host.handle}</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => toggleFollowHost(host.id)}
                className="inline-flex items-center gap-1 rounded-full border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-3 py-1.5 text-[11px] font-bold text-[#CCFF00]"
              >
                <BellRing className="h-3 w-3" /> 알림 ON
              </button>
            </div>
          ))}
        </div>
      </section>

      {activePass && (
        <CheckinPassModal
          session={activePass.session}
          host={getHostById(activePass.session.hostId)}
          registration={activePass.registration}
          onClose={() => setActivePass(null)}
        />
      )}
    </div>
  );
}
