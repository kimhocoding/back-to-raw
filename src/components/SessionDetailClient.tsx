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
        <h1 className="text-xl font-bold">세션을 찾을 수 없습니다.</h1>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#0C0D0C] px-5 py-2.5 text-sm font-bold text-[#CCFF00]"
        >
          <ArrowLeft className="h-4 w-4" /> 탐색으로 돌아가기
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
      {/* Top Breadcrumb Bar */}
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-[12px] font-bold text-[#0C0D0C] hover:border-black/30"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          탐색
        </Link>

        <div className="flex items-center gap-2">
          {isHostOwner && (
            <Link
              href={`/studio/sessions/${session.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-3.5 py-1.5 text-[12px] font-bold text-[#0C0D0C] ring-1 ring-black/15"
            >
              <Sparkles className="h-3.5 w-3.5" />
              호스트 관리 콘솔 열기
            </Link>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-[12px] font-bold text-[#0C0D0C] hover:border-black/30"
          >
            <Share2 className="h-3.5 w-3.5" />
            공유
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Editorial Poster & Details */}
        <div className="lg:col-span-7 space-y-5">
          {/* Poster Card */}
          <div className="overflow-hidden rounded-[26px] border border-black/10 bg-white">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0C0D0C]">
              <img
                src={session.posterUrl}
                alt={session.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-[#0C0D0C]/85 px-3 py-1 font-mono text-[11px] font-bold text-white backdrop-blur">
                  {sport.tag} · {sport.label}
                </span>
                <span className="rounded-full bg-[#CCFF00] px-3 py-1 font-mono text-[11px] font-extrabold text-[#0C0D0C]">
                  {sType.badge}
                </span>
                {refParam === "host" && (
                  <span className="rounded-full bg-white/90 px-2.5 py-1 font-mono text-[10px] font-bold text-[#0C0D0C]">
                    HOST LINK DIRECT
                  </span>
                )}
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                <div className="flex items-center gap-2 font-mono text-[12px]">
                  <span className="rounded-full bg-black/70 px-3 py-1 backdrop-blur">
                    {formatSessionDate(session.startsAt)}
                  </span>
                  <span className="rounded-full bg-black/70 px-3 py-1 backdrop-blur">
                    {session.durationMin}분
                  </span>
                </div>
                {counts.spotsLeft <= 4 && counts.spotsLeft > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FF4D2A] px-3 py-1 text-[11px] font-bold text-white">
                    <Flame className="h-3.5 w-3.5" /> 잔여 {counts.spotsLeft}석
                  </span>
                )}
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <h1 className="text-2xl sm:text-[28px] font-bold leading-tight tracking-[-0.03em] text-[#0C0D0C]">
                {session.title}
              </h1>
              <p className="mt-2 text-[14px] font-medium text-[#5C5F5A]">
                {session.subtitle}
              </p>

              {/* Key Logistics Strip */}
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-[#F4F4F0] p-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#5C5F5A]">
                    <Calendar className="h-3.5 w-3.5" /> 일시
                  </div>
                  <p className="mt-1 font-mono text-[13px] font-bold text-[#0C0D0C]">
                    {formatSessionDate(session.startsAt)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F4F4F0] p-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#5C5F5A]">
                    <MapPin className="h-3.5 w-3.5" /> 집결지
                  </div>
                  <p className="mt-1 text-[13px] font-bold text-[#0C0D0C]">
                    {session.locationName}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F4F4F0] p-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#5C5F5A]">
                    <Clock className="h-3.5 w-3.5" /> 참가비
                  </div>
                  <p className="mt-1 font-mono text-[13px] font-bold text-[#0C0D0C]">
                    {formatPriceLabel(session.pricingType, session.priceKrw)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Host Live Announcement */}
          {session.hostAnnouncement && (
            <div className="flex items-start gap-3 rounded-2xl border border-[#0C0D0C]/15 bg-[#CCFF00]/35 p-4">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#0C0D0C]" />
              <div>
                <p className="font-mono text-[11px] font-bold uppercase text-[#0C0D0C]">
                  HOST ANNOUNCEMENT
                </p>
                <p className="mt-0.5 text-[13px] font-medium text-[#0C0D0C]">
                  {session.hostAnnouncement}
                </p>
              </div>
            </div>
          )}

          {/* Host Trust Card */}
          {host && (
            <div className="flex flex-col gap-4 rounded-[22px] border border-black/[0.08] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <Link href={`/@${host.handle}`} className="flex items-center gap-3.5 group">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0C0D0C] font-mono text-sm font-bold text-[#CCFF00]">
                  {host.avatarInitials}
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[15px] font-bold text-[#0C0D0C] group-hover:underline">
                      {host.name}
                    </span>
                    {host.isVerified && (
                      <BadgeCheck className="h-4 w-4 text-[#2563EB]" />
                    )}
                    {host.isFoundingHost && (
                      <span className="rounded-full bg-[#0C0D0C] px-2 py-0.5 font-mono text-[9px] font-bold text-[#CCFF00]">
                        FOUNDING
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#5C5F5A]">
                    누적 세션 {host.totalSessionsHosted}회 · 평균 출석률{" "}
                    <strong className="text-[#0C0D0C]">{host.avgAttendanceRate}%</strong> ·
                    /@{host.handle}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => toggleFollowHost(host.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-[12px] font-bold transition ${
                  isFollowing
                    ? "bg-[#0C0D0C] text-[#CCFF00]"
                    : "border border-black/15 bg-white text-[#0C0D0C] hover:bg-[#0C0D0C] hover:text-white"
                }`}
              >
                {isFollowing ? "오픈 알림 ON" : "+ 오픈 알림 팔로우"}
              </button>
            </div>
          )}

          {/* Session Story & Sport-Specific Specs */}
          <div className="rounded-[24px] border border-black/[0.08] bg-white p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#5C5F5A]">
                SESSION BRIEF
              </h2>
              <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[#0C0D0C]">
                {session.description}
              </p>
            </div>

            {/* Dynamic Sport Specs */}
            <div className="border-t border-black/[0.07] pt-5">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#5C5F5A]">
                SPORT SPECS ({sport.tag})
              </h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {session.sportMeta.brandName && (
                  <div className="sm:col-span-2 rounded-2xl bg-[#0C0D0C] p-3.5 text-white">
                    <p className="font-mono text-[10px] font-bold text-[#CCFF00]">
                      BRAND SPONSOR TRIAL
                    </p>
                    <p className="mt-0.5 text-[13px] font-bold">
                      {session.sportMeta.brandName} — {session.sportMeta.featuredProduct}
                    </p>
                  </div>
                )}
                {session.sportMeta.distanceKm && (
                  <div className="rounded-xl bg-[#F4F4F0] p-3">
                    <p className="font-mono text-[10px] text-[#5C5F5A]">DISTANCE</p>
                    <p className="mt-0.5 font-mono text-[14px] font-bold">
                      {session.sportMeta.distanceKm} km
                    </p>
                  </div>
                )}
                {session.sportMeta.elevationGainM && (
                  <div className="rounded-xl bg-[#F4F4F0] p-3">
                    <p className="font-mono text-[10px] text-[#5C5F5A]">ELEVATION GAIN</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[14px] font-bold">
                      <Mountain className="h-3.5 w-3.5" />+{session.sportMeta.elevationGainM} m
                    </p>
                  </div>
                )}
                {session.sportMeta.difficulty && (
                  <div className="rounded-xl bg-[#F4F4F0] p-3">
                    <p className="font-mono text-[10px] text-[#5C5F5A]">LEVEL</p>
                    <p className="mt-0.5 text-[14px] font-bold">
                      {session.sportMeta.difficulty}
                    </p>
                  </div>
                )}
                {session.sportMeta.intensity && (
                  <div className="rounded-xl bg-[#F4F4F0] p-3">
                    <p className="font-mono text-[10px] text-[#5C5F5A]">INTENSITY</p>
                    <div className="mt-1.5 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((lv) => (
                        <span
                          key={lv}
                          className={`h-2 w-6 rounded-full ${
                            lv <= (session.sportMeta.intensity ?? 3)
                              ? "bg-[#0C0D0C]"
                              : "bg-black/10"
                          }`}
                        />
                      ))}
                      <span className="ml-1.5 font-mono text-[11px] font-bold">
                        {session.sportMeta.intensity}/5
                      </span>
                    </div>
                  </div>
                )}
                {session.sportMeta.routeNote && (
                  <div className="sm:col-span-2 rounded-xl bg-[#F4F4F0] p-3">
                    <p className="font-mono text-[10px] text-[#5C5F5A]">ROUTE / PROGRAM</p>
                    <p className="mt-0.5 text-[13px] font-medium text-[#0C0D0C]">
                      {session.sportMeta.routeNote}
                    </p>
                  </div>
                )}
                {session.sportMeta.equipmentNote && (
                  <div className="sm:col-span-2 rounded-xl bg-[#F4F4F0] p-3">
                    <p className="font-mono text-[10px] text-[#5C5F5A]">FACILITY & GEAR</p>
                    <p className="mt-0.5 text-[13px] font-medium text-[#0C0D0C]">
                      {session.sportMeta.equipmentNote}
                    </p>
                  </div>
                )}
                {session.sportMeta.gearChecklist &&
                  session.sportMeta.gearChecklist.length > 0 && (
                    <div className="sm:col-span-2 rounded-xl bg-[#F4F4F0] p-3">
                      <p className="font-mono text-[10px] text-[#5C5F5A]">GEAR CHECKLIST</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {session.sportMeta.gearChecklist.map((g) => (
                          <span
                            key={g}
                            className="rounded-lg bg-white px-2.5 py-1 text-[12px] font-semibold text-[#0C0D0C]"
                          >
                            ✓ {g}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            </div>

            {/* Refund Policy */}
            <div className="border-t border-black/[0.07] pt-4 text-[12px] text-[#5C5F5A]">
              <strong className="text-[#0C0D0C]">취소·환불 규정:</strong>{" "}
              {session.refundPolicy}
            </div>
          </div>
        </div>

        {/* Right Sticky: 5-Second Apply / Confirmed Private Zone */}
        <div className="lg:col-span-5">
          <div className="sticky top-22 space-y-4">
            <div className="overflow-hidden rounded-[26px] border border-black/[0.1] bg-white shadow-sm">
              {/* Top Pricing Bar */}
              <div className="border-b border-black/[0.07] bg-[#0C0D0C] p-5 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#CCFF00]">
                      {formatPriceSubtext(session.pricingType)}
                    </p>
                    <p className="mt-0.5 font-mono text-2xl font-bold">
                      {formatPriceLabel(session.pricingType, session.priceKrw)}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="text-[11px] text-white/65">참여 현황</p>
                    <p className="text-sm font-bold">
                      {counts.confirmed + counts.pending} / {session.capacity}명
                    </p>
                  </div>
                </div>
              </div>

              {/* Body: Already Registered vs 5-Sec Apply Form */}
              <div className="p-5">
                {myReg ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between rounded-2xl bg-[#F4F4F0] p-4">
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase text-[#5C5F5A]">
                          MY REGISTRATION STATUS
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-base font-bold text-[#0C0D0C]">
                          <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
                          {getStatusLabel(myReg.status).label}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#5C5F5A]">
                          선택 옵션: {myReg.selectedOption}
                        </p>
                      </div>
                      <span className="rounded-xl bg-[#0C0D0C] px-3 py-1.5 font-mono text-xs font-bold text-[#CCFF00]">
                        {myReg.checkinCode}
                      </span>
                    </div>

                    {/* Pending Payment Instructions */}
                    {myReg.status === "pending_payment" && session.bankAccountNotice && (
                      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2">
                        <p className="text-[12px] font-bold text-amber-950">
                          송금 후 호스트가 1클릭 확정하면 오픈채팅이 열립니다
                        </p>
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-[12px] font-mono">
                          <span className="truncate">{session.bankAccountNotice}</span>
                          <button
                            type="button"
                            onClick={handleCopyAccount}
                            className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#0C0D0C] px-2.5 py-1 text-[11px] font-bold text-[#CCFF00]"
                          >
                            <Copy className="h-3 w-3" /> 복사
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Confirmed Private Zone */}
                    {isConfirmed ? (
                      <div className="rounded-2xl border border-[#0C0D0C]/15 bg-[#CCFF00]/25 p-4 space-y-3">
                        <p className="font-mono text-[11px] font-bold uppercase text-[#0C0D0C]">
                          UNLOCKED · 확정자 전용 안내
                        </p>
                        <p className="text-[13px] font-medium leading-relaxed text-[#0C0D0C]">
                          {session.exactMeetingNote}
                        </p>
                        {session.openchatUrl && (
                          <a
                            href={session.openchatUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0C0D0C] py-2.5 text-[13px] font-bold text-[#CCFF00]"
                          >
                            확정자 전용 오픈채팅 입장
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5 rounded-2xl border border-black/10 bg-[#F4F4F0] p-3.5 text-[12px] text-[#5C5F5A]">
                        <Lock className="h-4 w-4 shrink-0" />
                        <span>
                          참여 확정 시 <strong>오픈채팅 링크 & 상세 집결지</strong>가 자동으로 열립니다.
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPassOpen(true)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0C0D0C] py-3 text-[13px] font-bold text-white hover:bg-black/85"
                      >
                        <Ticket className="h-4 w-4 text-[#CCFF00]" />
                        체크인 패스
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelMyRegistration(myReg.id)}
                        className="rounded-xl border border-black/15 bg-white py-3 text-[13px] font-bold text-[#5C5F5A] hover:border-red-400 hover:text-red-600"
                      >
                        신청 취소
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleApply} className="space-y-4">
                    {/* Option / Pace Group Selector */}
                    <div>
                      <label className="mb-2 block text-[12px] font-bold text-[#0C0D0C]">
                        그룹 / 옵션 선택
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setSelectedOption(opt)}
                            className={`rounded-xl px-3 py-2 text-[12px] font-bold transition ${
                              selectedOption === opt
                                ? "bg-[#0C0D0C] text-[#CCFF00]"
                                : "border border-black/12 bg-[#F4F4F0] text-[#0C0D0C] hover:border-black/30"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Question (Shoe Size / Pace / Experience) */}
                    {session.customQuestionLabel && (
                      <div>
                        <label className="mb-1.5 block text-[12px] font-bold text-[#0C0D0C]">
                          {session.customQuestionLabel}
                        </label>
                        <input
                          type="text"
                          required
                          value={customAnswer}
                          onChange={(e) => setCustomAnswer(e.target.value)}
                          placeholder="예: 265mm / 슈퍼블라스트2 또는 목표 기록"
                          className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[13px] outline-none focus:border-[#0C0D0C]"
                        />
                      </div>
                    )}

                    {/* Emergency Contact */}
                    <div>
                      <label className="mb-1.5 block text-[12px] font-bold text-[#0C0D0C]">
                        비상연락처 (호스트 안전 관리용)
                      </label>
                      <input
                        type="tel"
                        required
                        value={emergencyContact}
                        onChange={(e) => setEmergencyContact(e.target.value)}
                        placeholder="010-0000-0000"
                        className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[13px] outline-none focus:border-[#0C0D0C]"
                      />
                    </div>

                    {/* Bank Transfer Preview for Paid/Deposit */}
                    {(session.pricingType === "deposit" ||
                      session.pricingType === "paid") &&
                      session.bankAccountNotice && (
                        <div className="rounded-xl bg-[#F4F4F0] p-3 text-[12px]">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#0C0D0C]">
                              1단계 무수수료 직결 송금
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyAccount}
                              className="font-mono text-[11px] font-bold underline"
                            >
                              계좌 복사
                            </button>
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-[#5C5F5A]">
                            {session.bankAccountNotice}
                          </p>
                        </div>
                      )}

                    {/* Mandatory Safety Waiver */}
                    <div className="rounded-2xl border border-black/10 bg-[#F4F4F0]/80 p-3.5">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={waiverChecked}
                          onChange={(e) => setWaiverChecked(e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-[#0C0D0C]"
                        />
                        <span className="text-[12px] leading-snug text-[#0C0D0C]">
                          <strong className="inline-flex items-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
                            [필수] 스포츠 안전 면책 및 노쇼 정책 동의
                          </strong>
                          <button
                            type="button"
                            onClick={() => setShowWaiverFull((v) => !v)}
                            className="ml-1.5 font-mono text-[11px] text-[#5C5F5A] underline"
                          >
                            {showWaiverFull ? "접기" : "전문 보기"}
                          </button>
                        </span>
                      </label>
                      {showWaiverFull && (
                        <pre className="mt-2.5 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-xl bg-white p-2.5 font-sans text-[11px] leading-relaxed text-[#5C5F5A]">
                          {session.waiverText}
                        </pre>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0C0D0C] py-3.5 text-[14px] font-bold text-[#CCFF00] transition hover:bg-black/85"
                    >
                      <Zap className="h-4 w-4" />
                      {counts.spotsLeft === 0
                        ? "대기자 등록하기 (자동 승격)"
                        : "5초 신청 완료하기"}
                    </button>

                    <p className="text-center font-mono text-[11px] text-[#8A8D86]">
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
