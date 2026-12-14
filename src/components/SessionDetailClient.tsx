"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  ShieldCheck,
  Share2,
  BadgeCheck,
  Copy,
  Lock,
  ExternalLink,
  Ticket,
  Megaphone,
  CheckCircle2,
  Flame,
  Mountain,
  Zap,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  AttributionRef,
  SESSION_TYPE_CONFIG,
  SPORT_META_CONFIG,
} from "@/lib/types";
import {
  formatPriceLabel,
  formatPriceSubtext,
  formatSessionDate,
  getStatusLabel,
} from "@/lib/format";
import { CheckinPassModal } from "./CheckinPassModal";

export function SessionDetailClient({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const refParam = searchParams.get("ref");
  const attributionRef: AttributionRef =
    refParam === "host" ? "host_link" : "discover";

  const {
    currentUser,
    registrations,
    followedHostIds,
    getSessionBySlug,
    getHostById,
    getSessionCounts,
    toggleFollowHost,
    applyToSession,
    cancelMyRegistration,
    showToast,
  } = useApp();

  const session = getSessionBySlug(slug);
  const host = session ? getHostById(session.hostId) : undefined;
  const counts = session ? getSessionCounts(session.id) : null;

  const myReg = session
    ? registrations.find(
        (r) =>
          r.sessionId === session.id &&
          r.userId === currentUser.id &&
          r.status !== "cancelled"
      )
    : undefined;

  const options =
    session?.sportMeta.paceGroups && session.sportMeta.paceGroups.length > 0
      ? session.sportMeta.paceGroups
      : ["일반 참여"];

  const [selectedOption, setSelectedOption] = useState(options[0]);
  const [customAnswer, setCustomAnswer] = useState("");
  const [emergencyContact, setEmergencyContact] = useState(
    currentUser.emergencyContact
  );
  const [waiverChecked, setWaiverChecked] = useState(false);
  const [showWaiverFull, setShowWaiverFull] = useState(false);
  const [passOpen, setPassOpen] = useState(false);

  useEffect(() => {
    setEmergencyContact(currentUser.emergencyContact);
  }, [currentUser]);

  useEffect(() => {
    if (options.length > 0 && !options.includes(selectedOption)) {
      setSelectedOption(options[0]);
    }
  }, [options, selectedOption]);

  if (!session || !counts) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-black">세션을 찾을 수 없습니다.</h1>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 bg-[#0A0A0A] px-5 py-2.5 font-mono text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> 타임라인으로 돌아가기
        </Link>
      </div>
    );
  }

  const sport = SPORT_META_CONFIG[session.sportCategory];
  const sType = SESSION_TYPE_CONFIG[session.sessionType];
  const isHostOwner = host?.ownerId === currentUser.id;
  const isFollowing = host ? followedHostIds.includes(host.id) : false;
  const isConfirmed =
    myReg?.status === "confirmed" || myReg?.status === "attended";

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard?.writeText(url);
    showToast("세션 링크 복사 완료! 카톡·인스타 공유 시 동적 포스터가 표시됩니다.", "volt");
  };

  const handleCopyAccount = () => {
    navigator.clipboard?.writeText(session.bankAccountNotice);
    showToast("입금 계좌 정보가 복사되었습니다.", "volt");
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waiverChecked) {
      showToast("안전 면책 동의서에 체크해 주세요.", "error");
      return;
    }
    applyToSession({
      sessionId: session.id,
      selectedOption,
      customAnswer,
      emergencyContact,
      refType: attributionRef,
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
      {/* Top Breadcrumb */}
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 border border-[#0A0A0A] bg-white px-3.5 py-1.5 font-mono text-[11px] font-bold text-[#0A0A0A] hover:bg-[#ECECE6]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          타임라인
        </Link>

        <div className="flex items-center gap-2">
          {isHostOwner && (
            <Link
              href={`/studio/sessions/${session.id}`}
              className="inline-flex items-center gap-1.5 bg-[#FF4500] px-3.5 py-1.5 font-mono text-[11px] font-bold text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              호스트 관리 콘솔
            </Link>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 border border-[#0A0A0A] bg-white px-3.5 py-1.5 font-mono text-[11px] font-bold text-[#0A0A0A] hover:bg-[#ECECE6]"
          >
            <Share2 className="h-3.5 w-3.5" />
            공유
          </button>
        </div>
      </div>

      {/* Main 2-Col */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left */}
        <div className="lg:col-span-7 space-y-5">
          <div className="overflow-hidden border border-[#0A0A0A] bg-white shadow-[5px_5px_0px_#0A0A0A]">
            <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#0A0A0A] bg-[#0A0A0A]">
              <img
                src={session.posterUrl}
                alt={session.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
                <span className="bg-[#0A0A0A] px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                  {sport.tag} · {sport.label}
                </span>
                <span className="border border-white/30 bg-black/60 px-2.5 py-1 font-mono text-[10px] font-bold text-white backdrop-blur-sm">
                  {sType.badge}
                </span>
                {refParam === "host" && (
                  <span className="bg-[#FF4500] px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                    HOST LINK DIRECT
                  </span>
                )}
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="bg-black/75 px-3 py-1">
                    {formatSessionDate(session.startsAt)}
                  </span>
                  <span className="bg-black/75 px-3 py-1">{session.durationMin}분</span>
                </div>
                {counts.spotsLeft <= 4 && counts.spotsLeft > 0 && (
                  <span className="inline-flex items-center gap-1 bg-[#FF4500] px-3 py-1 font-mono text-[11px] font-bold text-white">
                    <Flame className="h-3.5 w-3.5" /> 잔여 {counts.spotsLeft}석
                  </span>
                )}
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <h1 className="text-2xl sm:text-[28px] font-black leading-tight tracking-[-0.03em] text-[#0A0A0A]">
                {session.title}
              </h1>
              <p className="mt-2 text-[14px] font-medium text-[#52544F]">
                {session.subtitle}
              </p>

              {/* Architectural Logistics Grid */}
              <div className="mt-5 grid border border-[#0A0A0A] sm:grid-cols-3">
                <div className="border-b border-[#0A0A0A] bg-[#F6F6F2] p-3.5 sm:border-b-0 sm:border-r">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#52544F]">
                    <Calendar className="h-3.5 w-3.5 text-[#FF4500]" /> DATE
                  </div>
                  <p className="mt-1 font-mono text-[13px] font-black text-[#0A0A0A]">
                    {formatSessionDate(session.startsAt)}
                  </p>
                </div>
                <div className="border-b border-[#0A0A0A] bg-[#F6F6F2] p-3.5 sm:border-b-0 sm:border-r">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#52544F]">
                    <MapPin className="h-3.5 w-3.5 text-[#FF4500]" /> LOCATION
                  </div>
                  <p className="mt-1 text-[13px] font-black text-[#0A0A0A]">
                    {session.locationName}
                  </p>
                </div>
                <div className="bg-[#F6F6F2] p-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#52544F]">
                    <Clock className="h-3.5 w-3.5 text-[#FF4500]" /> ENTRY
                  </div>
                  <p className="mt-1 font-mono text-[13px] font-black text-[#0A0A0A]">
                    {formatPriceLabel(session.pricingType, session.priceKrw)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Host Live Announcement */}
          {session.hostAnnouncement && (
            <div className="flex items-start gap-3 border border-[#0A0A0A] bg-[#FFF2EC] p-4">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4500]" />
              <div>
                <p className="font-mono text-[10px] font-bold uppercase text-[#FF4500]">
                  HOST ANNOUNCEMENT
                </p>
                <p className="mt-0.5 text-[13px] font-bold text-[#0A0A0A]">
                  {session.hostAnnouncement}
                </p>
              </div>
            </div>
          )}

          {/* Host Trust Card */}
          {host && (
            <div className="flex flex-col gap-4 border border-[#0A0A0A] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <Link href={`/@${host.handle}`} className="flex items-center gap-3.5 group">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#0A0A0A] font-mono text-sm font-black text-white">
                  {host.avatarInitials}
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[15px] font-black text-[#0A0A0A] group-hover:text-[#FF4500]">
                      {host.name}
                    </span>
                    {host.isVerified && <BadgeCheck className="h-4 w-4 text-[#2563EB]" />}
                    {host.isFoundingHost && (
                      <span className="bg-[#0A0A0A] px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                        FOUNDING
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-[#52544F]">
                    세션 {host.totalSessionsHosted}회 · 출석률{" "}
                    <strong className="text-[#0A0A0A]">{host.avgAttendanceRate}%</strong> · /@
                    {host.handle}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => toggleFollowHost(host.id)}
                className={`shrink-0 px-4 py-2 font-mono text-[11px] font-bold transition ${
                  isFollowing
                    ? "bg-[#FF4500] text-white"
                    : "border border-[#0A0A0A] bg-white text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
                }`}
              >
                {isFollowing ? "오픈 알림 ON" : "+ 오픈 알림 팔로우"}
              </button>
            </div>
          )}

          {/* Brief & Specs */}
          <div className="border border-[#0A0A0A] bg-white p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
                SESSION BRIEF
              </h2>
              <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[#0A0A0A]">
                {session.description}
              </p>
            </div>

            <div className="border-t border-[#0A0A0A]/15 pt-5">
              <h3 className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52544F]">
                SPORT SPECS // {sport.tag}
              </h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {session.sportMeta.brandName && (
                  <div className="sm:col-span-2 border border-[#0A0A0A] bg-[#0A0A0A] p-3.5 text-white">
                    <p className="font-mono text-[10px] font-bold text-[#FF4500]">
                      BRAND SPONSOR TRIAL
                    </p>
                    <p className="mt-0.5 text-[13px] font-bold">
                      {session.sportMeta.brandName} — {session.sportMeta.featuredProduct}
                    </p>
                  </div>
                )}
                {session.sportMeta.distanceKm && (
                  <div className="border border-[#0A0A0A]/25 bg-[#F6F6F2] p-3">
                    <p className="font-mono text-[10px] text-[#52544F]">DISTANCE</p>
                    <p className="mt-0.5 font-mono text-[14px] font-black">
                      {session.sportMeta.distanceKm} km
                    </p>
                  </div>
                )}
                {session.sportMeta.elevationGainM && (
                  <div className="border border-[#0A0A0A]/25 bg-[#F6F6F2] p-3">
                    <p className="font-mono text-[10px] text-[#52544F]">ELEVATION GAIN</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[14px] font-black">
                      <Mountain className="h-3.5 w-3.5 text-[#FF4500]" />+
                      {session.sportMeta.elevationGainM} m
                    </p>
                  </div>
                )}
                {session.sportMeta.difficulty && (
                  <div className="border border-[#0A0A0A]/25 bg-[#F6F6F2] p-3">
                    <p className="font-mono text-[10px] text-[#52544F]">LEVEL</p>
                    <p className="mt-0.5 text-[14px] font-black">
                      {session.sportMeta.difficulty}
                    </p>
                  </div>
                )}
                {session.sportMeta.intensity && (
                  <div className="border border-[#0A0A0A]/25 bg-[#F6F6F2] p-3">
                    <p className="font-mono text-[10px] text-[#52544F]">INTENSITY</p>
                    <div className="mt-1.5 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((lv) => (
                        <span
                          key={lv}
                          className={`h-2 w-6 ${
                            lv <= (session.sportMeta.intensity ?? 3)
                              ? "bg-[#0A0A0A]"
                              : "bg-black/15"
                          }`}
                        />
                      ))}
                      <span className="ml-1.5 font-mono text-[11px] font-black">
                        {session.sportMeta.intensity}/5
                      </span>
                    </div>
                  </div>
                )}
                {session.sportMeta.routeNote && (
                  <div className="sm:col-span-2 border border-[#0A0A0A]/25 bg-[#F6F6F2] p-3">
                    <p className="font-mono text-[10px] text-[#52544F]">ROUTE / PROGRAM</p>
                    <p className="mt-0.5 text-[13px] font-semibold text-[#0A0A0A]">
                      {session.sportMeta.routeNote}
                    </p>
                  </div>
                )}
                {session.sportMeta.equipmentNote && (
                  <div className="sm:col-span-2 border border-[#0A0A0A]/25 bg-[#F6F6F2] p-3">
                    <p className="font-mono text-[10px] text-[#52544F]">FACILITY & GEAR</p>
                    <p className="mt-0.5 text-[13px] font-semibold text-[#0A0A0A]">
                      {session.sportMeta.equipmentNote}
                    </p>
                  </div>
                )}
                {session.sportMeta.gearChecklist &&
                  session.sportMeta.gearChecklist.length > 0 && (
                    <div className="sm:col-span-2 border border-[#0A0A0A]/25 bg-[#F6F6F2] p-3">
                      <p className="font-mono text-[10px] text-[#52544F]">GEAR CHECKLIST</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {session.sportMeta.gearChecklist.map((g) => (
                          <span
                            key={g}
                            className="border border-[#0A0A0A]/25 bg-white px-2.5 py-1 text-[12px] font-bold text-[#0A0A0A]"
                          >
                            ✓ {g}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            </div>

            <div className="border-t border-[#0A0A0A]/15 pt-4 text-[12px] text-[#52544F]">
              <strong className="text-[#0A0A0A]">취소·환불 규정:</strong>{" "}
              {session.refundPolicy}
            </div>
          </div>
        </div>

        {/* Right Sticky: 5-Sec Apply Card */}
        <div className="lg:col-span-5">
          <div className="sticky top-20">
            <div className="overflow-hidden border border-[#0A0A0A] bg-white shadow-[6px_6px_0px_#0A0A0A]">
              <div className="border-b border-[#0A0A0A] bg-[#0A0A0A] p-5 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white/75">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#FF4500]" />
                      {formatPriceSubtext(session.pricingType)}
                    </p>
                    <p className="mt-1 font-mono text-2xl font-black">
                      {formatPriceLabel(session.pricingType, session.priceKrw)}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="text-[10px] text-white/60">SPOTS</p>
                    <p className="text-sm font-black">
                      {counts.confirmed + counts.pending} / {session.capacity}명
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5">
                {myReg ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border border-[#0A0A0A] bg-[#F6F6F2] p-4">
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase text-[#52544F]">
                          MY REGISTRATION
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-base font-black text-[#0A0A0A]">
                          <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
                          {getStatusLabel(myReg.status).label}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#52544F]">
                          옵션: {myReg.selectedOption}
                        </p>
                      </div>
                      <span className="bg-[#0A0A0A] px-3 py-1.5 font-mono text-xs font-black text-white">
                        {myReg.checkinCode}
                      </span>
                    </div>

                    {myReg.status === "pending_payment" && session.bankAccountNotice && (
                      <div className="border border-[#0A0A0A] bg-amber-50 p-4 space-y-2">
                        <p className="text-[12px] font-bold text-amber-950">
                          송금 후 호스트가 1클릭 확정하면 오픈채팅이 열립니다
                        </p>
                        <div className="flex items-center justify-between gap-2 border border-[#0A0A0A] bg-white px-3 py-2 font-mono text-[11px]">
                          <span className="truncate">{session.bankAccountNotice}</span>
                          <button
                            type="button"
                            onClick={handleCopyAccount}
                            className="shrink-0 inline-flex items-center gap-1 bg-[#0A0A0A] px-2.5 py-1 text-[10px] font-bold text-white"
                          >
                            <Copy className="h-3 w-3" /> 복사
                          </button>
                        </div>
                      </div>
                    )}

                    {isConfirmed ? (
                      <div className="border border-[#0A0A0A] bg-[#FFF2EC] p-4 space-y-3">
                        <p className="font-mono text-[10px] font-bold uppercase text-[#FF4500]">
                          UNLOCKED · 확정자 전용 안내
                        </p>
                        <p className="text-[13px] font-semibold leading-relaxed text-[#0A0A0A]">
                          {session.exactMeetingNote}
                        </p>
                        {session.openchatUrl && (
                          <a
                            href={session.openchatUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex w-full items-center justify-center gap-1.5 bg-[#0A0A0A] py-2.5 font-mono text-[12px] font-bold text-white hover:bg-[#FF4500]"
                          >
                            확정자 전용 오픈채팅 입장
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5 border border-[#0A0A0A]/25 bg-[#F6F6F2] p-3.5 text-[12px] text-[#52544F]">
                        <Lock className="h-4 w-4 shrink-0" />
                        <span>
                          참여 확정 시 <strong className="text-[#0A0A0A]">오픈채팅 링크 & 상세 집결지</strong>가 자동 공개됩니다.
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPassOpen(true)}
                        className="inline-flex items-center justify-center gap-1.5 bg-[#0A0A0A] py-3 font-mono text-[12px] font-bold text-white hover:bg-[#FF4500]"
                      >
                        <Ticket className="h-4 w-4" />
                        체크인 패스
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelMyRegistration(myReg.id)}
                        className="border border-[#0A0A0A] bg-white py-3 font-mono text-[12px] font-bold text-[#0A0A0A] hover:bg-red-50 hover:text-red-600"
                      >
                        신청 취소
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleApply} className="space-y-4">
                    <div>
                      <label className="mb-2 block text-[12px] font-black text-[#0A0A0A]">
                        그룹 / 옵션 선택
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setSelectedOption(opt)}
                            className={`border border-[#0A0A0A] px-3 py-2 text-[12px] font-bold transition ${
                              selectedOption === opt
                                ? "bg-[#0A0A0A] text-white"
                                : "bg-[#F6F6F2] text-[#0A0A0A] hover:bg-[#ECECE6]"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    {session.customQuestionLabel && (
                      <div>
                        <label className="mb-1.5 block text-[12px] font-black text-[#0A0A0A]">
                          {session.customQuestionLabel}
                        </label>
                        <input
                          type="text"
                          required
                          value={customAnswer}
                          onChange={(e) => setCustomAnswer(e.target.value)}
                          placeholder="예: 265mm / 슈퍼블라스트2 또는 목표 기록"
                          className="w-full border border-[#0A0A0A] bg-[#F6F6F2] px-3.5 py-2.5 text-[13px] outline-none focus:bg-white"
                        />
                      </div>
                    )}

                    <div>
                      <label className="mb-1.5 block text-[12px] font-black text-[#0A0A0A]">
                        비상연락처 (호스트 안전 관리용)
                      </label>
                      <input
                        type="tel"
                        required
                        value={emergencyContact}
                        onChange={(e) => setEmergencyContact(e.target.value)}
                        placeholder="010-0000-0000"
                        className="w-full border border-[#0A0A0A] bg-[#F6F6F2] px-3.5 py-2.5 text-[13px] outline-none focus:bg-white"
                      />
                    </div>

                    {(session.pricingType === "deposit" ||
                      session.pricingType === "paid") &&
                      session.bankAccountNotice && (
                        <div className="border border-[#0A0A0A]/25 bg-[#F6F6F2] p-3 text-[12px]">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#0A0A0A]">
                              1단계 무수수료 직결 송금
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyAccount}
                              className="font-mono text-[11px] font-bold text-[#FF4500] underline"
                            >
                              계좌 복사
                            </button>
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-[#52544F]">
                            {session.bankAccountNotice}
                          </p>
                        </div>
                      )}

                    <div className="border border-[#0A0A0A]/30 bg-[#F6F6F2] p-3.5">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={waiverChecked}
                          onChange={(e) => setWaiverChecked(e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-[#0A0A0A]"
                        />
                        <span className="text-[12px] leading-snug text-[#0A0A0A]">
                          <strong className="inline-flex items-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
                            [필수] 스포츠 안전 면책 및 노쇼 정책 동의
                          </strong>
                          <button
                            type="button"
                            onClick={() => setShowWaiverFull((v) => !v)}
                            className="ml-1.5 font-mono text-[11px] text-[#52544F] underline"
                          >
                            {showWaiverFull ? "접기" : "전문 보기"}
                          </button>
                        </span>
                      </label>
                      {showWaiverFull && (
                        <pre className="mt-2.5 max-h-36 overflow-y-auto whitespace-pre-wrap border border-[#0A0A0A]/20 bg-white p-2.5 font-sans text-[11px] leading-relaxed text-[#52544F]">
                          {session.waiverText}
                        </pre>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 bg-[#FF4500] py-3.5 font-mono text-[14px] font-bold text-white transition hover:bg-[#E03D00]"
                    >
                      <Zap className="h-4 w-4" />
                      {counts.spotsLeft === 0
                        ? "대기자 등록하기 (자동 승격)"
                        : "5초 신청 완료하기 →"}
                    </button>

                    <p className="text-center font-mono text-[11px] text-[#7C7F78]">
                      신청자: {currentUser.displayName} (출석 신뢰도 {currentUser.attendanceRate}%)
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {passOpen && myReg && (
        <CheckinPassModal
          session={session}
          host={host}
          registration={myReg}
          onClose={() => setPassOpen(false)}
        />
      )}
    </div>
  );
}
