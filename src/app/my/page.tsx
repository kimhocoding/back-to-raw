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
      {/* Top User Trust Profile Card */}
      <section className="btr-kinetic-grid overflow-hidden rounded-[26px] p-6 text-white">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span
              className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#CCFF00] font-mono text-xl font-bold text-white"
              style={{ backgroundColor: currentUser.avatarBg }}
            >
              {currentUser.avatarInitials}
            </span>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00] px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-[#0C0D0C]">
                <ShieldCheck className="h-3 w-3" /> RAW TRUST PROFILE
              </span>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight">
                {currentUser.displayName}
              </h1>
              <p className="text-[12px] text-white/70">{currentUser.bio}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-white/[0.08] px-4 py-3 text-center backdrop-blur">
              <p className="font-mono text-xl font-bold text-[#CCFF00]">
                {currentUser.attendanceRate}%
              </p>
              <p className="text-[10px] text-white/65">출석 신뢰도</p>
            </div>
            <div className="rounded-2xl bg-white/[0.08] px-4 py-3 text-center backdrop-blur">
              <p className="font-mono text-xl font-bold text-white">
                {currentUser.totalAttended}
              </p>
              <p className="text-[10px] text-white/65">완료 세션</p>
            </div>
            <div className="rounded-2xl bg-white/[0.08] px-4 py-3 text-center backdrop-blur">
              <p className="font-mono text-xl font-bold text-white">
                {currentUser.totalNoshow}
              </p>
              <p className="text-[10px] text-white/65">노쇼 횟수</p>
            </div>
          </div>
        </div>
      </section>

      {/* My Registered Sessions */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#5C5F5A]">
              MY PASSES & REGISTRATIONS
            </p>
            <h2 className="text-lg font-bold text-[#0C0D0C]">
              신청한 세션 ({myRegs.length})
            </h2>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[13px] font-bold text-[#0C0D0C] hover:underline"
          >
            세션 더 찾기 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {myRegs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-black/15 bg-white p-10 text-center">
            <p className="text-sm font-bold text-[#0C0D0C]">
              아직 신청한 세션이 없습니다.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#0C0D0C] px-5 py-2.5 text-[13px] font-bold text-[#CCFF00]"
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
                  className="flex flex-col justify-between overflow-hidden rounded-[22px] border border-black/[0.09] bg-white p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                          statusInfo.tone === "volt"
                            ? "bg-[#CCFF00] text-[#0C0D0C]"
                            : statusInfo.tone === "amber"
                              ? "bg-amber-100 text-amber-900"
                              : statusInfo.tone === "dark"
                                ? "bg-[#0C0D0C] text-white"
                                : "bg-[#F4F4F0] text-[#5C5F5A]"
                        }`}
                      >
                        {statusInfo.label}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#5C5F5A]">
                        {reg.checkinCode}
                      </span>
                    </div>

                    <Link
                      href={`/s/${session.slug}`}
                      className="mt-2.5 block text-[16px] font-bold leading-snug text-[#0C0D0C] hover:underline"
                    >
                      {session.title}
                    </Link>

                    <div className="mt-2.5 space-y-1 text-[12px] text-[#5C5F5A]">
                      <p className="flex items-center gap-1.5 font-mono">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatSessionDate(session.startsAt)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {session.locationName}
                      </p>
                      <p className="text-[#0C0D0C] font-medium">
                        옵션: {reg.selectedOption}
                        {host ? ` · ${host.name}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-black/[0.06] pt-3.5">
                    <button
                      type="button"
                      onClick={() => setActivePass({ session, registration: reg })}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0C0D0C] px-3 py-2 text-[12px] font-bold text-[#CCFF00]"
                    >
                      <Ticket className="h-3.5 w-3.5" /> 체크인 패스
                    </button>
                    {isConfirmed && session.openchatUrl && (
                      <a
                        href={session.openchatUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl bg-[#F4F4F0] px-3 py-2 text-[12px] font-bold text-[#0C0D0C] hover:bg-[#E7E7DF]"
                      >
                        오픈채팅 <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => cancelMyRegistration(reg.id)}
                      className="rounded-xl border border-black/12 px-3 py-2 text-[12px] font-semibold text-[#5C5F5A] hover:border-red-300 hover:text-red-600"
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

      {/* Followed Hosts (Open Alerts) */}
      <section className="space-y-3.5">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#5C5F5A]">
            OPEN ALERTS
          </p>
          <h2 className="text-lg font-bold text-[#0C0D0C]">
            팔로우 중인 호스트 ({followedHosts.length})
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {followedHosts.map((host) => (
            <div
              key={host.id}
              className="flex items-center justify-between rounded-2xl border border-black/[0.08] bg-white p-4"
            >
              <Link href={`/@${host.handle}`} className="flex items-center gap-3 group">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0C0D0C] font-mono text-xs font-bold text-[#CCFF00]">
                  {host.avatarInitials}
                </span>
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-[14px] font-bold group-hover:underline">
                      {host.name}
                    </span>
                    {host.isVerified && (
                      <BadgeCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                    )}
                  </div>
                  <p className="font-mono text-[11px] text-[#5C5F5A]">
                    /@{host.handle}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => toggleFollowHost(host.id)}
                className="inline-flex items-center gap-1 rounded-full bg-[#0C0D0C] px-3 py-1.5 text-[11px] font-bold text-[#CCFF00]"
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
