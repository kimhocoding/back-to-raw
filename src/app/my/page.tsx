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
      {/* User Trust Profile Card (Bento Architectural Grid) */}
      <section className="overflow-hidden border border-[#0A0A0A] bg-white shadow-[5px_5px_0px_#0A0A0A]">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center bg-[#0A0A0A] font-mono text-xl font-black text-white">
              {currentUser.avatarInitials}
            </span>
            <div>
              <span className="inline-flex items-center gap-1 bg-[#FF4500] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                <ShieldCheck className="h-3 w-3" /> RAW TRUST PROFILE
              </span>
              <h1 className="mt-1.5 text-2xl font-black tracking-tight text-[#0A0A0A]">
                {currentUser.displayName}
              </h1>
              <p className="text-[12px] text-[#52544F]">{currentUser.bio}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 border border-[#0A0A0A] bg-[#F6F6F2] font-mono">
            <div className="border-r border-[#0A0A0A] px-4 py-3 text-center">
              <p className="text-xl font-black text-[#FF4500]">
                {currentUser.attendanceRate}%
              </p>
              <p className="text-[10px] font-bold text-[#52544F]">출석 신뢰도</p>
            </div>
            <div className="border-r border-[#0A0A0A] px-4 py-3 text-center">
              <p className="text-xl font-black text-[#0A0A0A]">
                {currentUser.totalAttended}
              </p>
              <p className="text-[10px] font-bold text-[#52544F]">완료 세션</p>
            </div>
            <div className="px-4 py-3 text-center">
              <p className="text-xl font-black text-[#0A0A0A]">
                {currentUser.totalNoshow}
              </p>
              <p className="text-[10px] font-bold text-[#52544F]">노쇼 횟수</p>
            </div>
          </div>
        </div>
      </section>

      {/* My Registered Sessions */}
      <section className="space-y-3.5">
        <div className="flex items-end justify-between border-b border-[#0A0A0A] pb-2.5">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
              MY PASSES & REGISTRATIONS
            </p>
            <h2 className="text-lg font-black text-[#0A0A0A]">
              신청한 세션 ({myRegs.length})
            </h2>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-mono text-[12px] font-bold text-[#0A0A0A] hover:text-[#FF4500]"
          >
            세션 더 찾기 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {myRegs.length === 0 ? (
          <div className="border border-dashed border-[#0A0A0A] bg-white p-10 text-center">
            <p className="text-sm font-black text-[#0A0A0A]">아직 신청한 세션이 없습니다.</p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 bg-[#0A0A0A] px-5 py-2.5 font-mono text-[12px] font-bold text-white hover:bg-[#FF4500]"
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
                  className="flex flex-col justify-between border border-[#0A0A0A] bg-white p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                          statusInfo.tone === "volt"
                            ? "bg-[#0A0A0A] text-white"
                            : statusInfo.tone === "amber"
                              ? "border border-amber-500 bg-amber-50 text-amber-900"
                              : statusInfo.tone === "dark"
                                ? "bg-emerald-700 text-white"
                                : "border border-[#0A0A0A]/25 bg-[#F6F6F2] text-[#52544F]"
                        }`}
                      >
                        {statusInfo.label}
                      </span>
                      <span className="font-mono text-[11px] font-black text-[#FF4500]">
                        {reg.checkinCode}
                      </span>
                    </div>

                    <Link
                      href={`/s/${session.slug}`}
                      className="mt-2.5 block text-[16px] font-black leading-snug text-[#0A0A0A] hover:text-[#FF4500]"
                    >
                      {session.title}
                    </Link>

                    <div className="mt-2.5 space-y-1 text-[12px] text-[#52544F]">
                      <p className="flex items-center gap-1.5 font-mono">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatSessionDate(session.startsAt)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {session.locationName}
                      </p>
                      <p className="font-bold text-[#0A0A0A]">
                        옵션: {reg.selectedOption}
                        {host ? ` · ${host.name}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#0A0A0A]/15 pt-3.5">
                    <button
                      type="button"
                      onClick={() => setActivePass({ session, registration: reg })}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#0A0A0A] px-3 py-2 font-mono text-[11px] font-bold text-white hover:bg-[#FF4500]"
                    >
                      <Ticket className="h-3.5 w-3.5" /> 체크인 패스
                    </button>
                    {isConfirmed && session.openchatUrl && (
                      <a
                        href={session.openchatUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 border border-[#0A0A0A] bg-[#F6F6F2] px-3 py-2 font-mono text-[11px] font-bold text-[#0A0A0A] hover:bg-[#ECECE6]"
                      >
                        오픈채팅 <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => cancelMyRegistration(reg.id)}
                      className="border border-[#0A0A0A]/25 px-3 py-2 font-mono text-[11px] font-bold text-[#52544F] hover:border-red-500 hover:text-red-600"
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
        <div className="border-b border-[#0A0A0A] pb-2">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
            OPEN ALERTS
          </p>
          <h2 className="text-lg font-black text-[#0A0A0A]">
            팔로우 중인 호스트 ({followedHosts.length})
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {followedHosts.map((host) => (
            <div
              key={host.id}
              className="flex items-center justify-between border border-[#0A0A0A] bg-white p-4"
            >
              <Link href={`/@${host.handle}`} className="flex items-center gap-3 group">
                <span className="flex h-10 w-10 items-center justify-center bg-[#0A0A0A] font-mono text-xs font-black text-white">
                  {host.avatarInitials}
                </span>
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-[14px] font-black group-hover:text-[#FF4500]">
                      {host.name}
                    </span>
                    {host.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-[#2563EB]" />}
                  </div>
                  <p className="font-mono text-[11px] text-[#52544F]">/@{host.handle}</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => toggleFollowHost(host.id)}
                className="inline-flex items-center gap-1 bg-[#FF4500] px-3 py-1.5 font-mono text-[11px] font-bold text-white"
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
