"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Calendar, BadgeCheck, ArrowUpRight, Flame } from "lucide-react";
import {
  HostProfile,
  SESSION_TYPE_CONFIG,
  SPORT_META_CONFIG,
  SessionItem,
} from "@/lib/types";
import { formatPriceLabel, formatSessionDate } from "@/lib/format";

interface SessionCardProps {
  session: SessionItem;
  host?: HostProfile;
  confirmedCount: number;
  pendingCount: number;
  spotsLeft: number;
  hrefSuffix?: string;
}

export function SessionCard({
  session,
  host,
  confirmedCount,
  pendingCount,
  spotsLeft,
  hrefSuffix = "",
}: SessionCardProps) {
  const sport = SPORT_META_CONFIG[session.sportCategory];
  const sType = SESSION_TYPE_CONFIG[session.sessionType];
  const occupied = confirmedCount + pendingCount;
  const fillPct = Math.min(100, Math.round((occupied / Math.max(1, session.capacity)) * 100));
  const isUrgent = spotsLeft > 0 && spotsLeft <= 4;
  const isFull = spotsLeft === 0;

  return (
    <Link
      href={`/s/${session.slug}${hrefSuffix}`}
      className="group flex flex-col overflow-hidden rounded-[22px] border border-black/[0.09] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-black/25 hover:shadow-[0_18px_40px_-18px_rgba(12,13,12,0.22)]"
    >
      {/* Editorial 4:3 Poster */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0C0D0C]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25" />

        {/* Top Badges */}
        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-[#0C0D0C]/85 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-white backdrop-blur-md">
              {sport.tag}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider backdrop-blur-md ${
                session.sessionType === "brand_trial"
                  ? "bg-[#CCFF00] text-[#0C0D0C]"
                  : "bg-white/90 text-[#0C0D0C]"
              }`}
            >
              {sType.badge}
            </span>
          </div>

          {isFull ? (
            <span className="rounded-full bg-[#0C0D0C] px-2.5 py-1 text-[11px] font-bold text-white">
              대기 가능
            </span>
          ) : isUrgent ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FF4D2A] px-2.5 py-1 text-[11px] font-bold text-white shadow">
              <Flame className="h-3 w-3" />
              잔여 {spotsLeft}석
            </span>
          ) : (
            <span className="rounded-full bg-black/60 px-2.5 py-1 font-mono text-[11px] font-medium text-white backdrop-blur-md">
              잔여 {spotsLeft}/{session.capacity}
            </span>
          )}
        </div>

        {/* Bottom Overlay: Date + Price */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[11px] font-medium text-white backdrop-blur-md">
            <Calendar className="h-3 w-3 text-[#CCFF00]" />
            {formatSessionDate(session.startsAt)}
          </div>
          <span
            className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-bold ${
              session.pricingType === "sponsor" || session.pricingType === "free"
                ? "bg-[#CCFF00] text-[#0C0D0C]"
                : "bg-white text-[#0C0D0C]"
            }`}
          >
            {formatPriceLabel(session.pricingType, session.priceKrw)}
          </span>
        </div>
      </div>

      {/* Content Body */}
      <div className="flex flex-1 flex-col p-4">
        {/* Host Row */}
        {host && (
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0C0D0C] font-mono text-[10px] font-bold text-[#CCFF00]">
                {host.avatarInitials}
              </span>
              <span className="truncate text-[12px] font-bold text-[#0C0D0C]">
                {host.name}
              </span>
              {host.isVerified && (
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
              )}
            </div>
            <span className="shrink-0 font-mono text-[10px] font-semibold text-[#5C5F5A]">
              출석 {host.avgAttendanceRate}%
            </span>
          </div>
        )}

        <h3 className="line-clamp-2 text-[16px] font-bold leading-snug tracking-[-0.02em] text-[#0C0D0C] group-hover:text-black">
          {session.title}
        </h3>

        <p className="mt-1 line-clamp-1 text-[12px] text-[#5C5F5A]">
          {session.subtitle}
        </p>

        {/* Sport Meta Pills */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#F4F4F0] px-2 py-0.5 text-[11px] font-medium text-[#0C0D0C]">
            <MapPin className="h-3 w-3 text-[#5C5F5A]" />
            {session.region}
          </span>
          {session.sportMeta.distanceKm && (
            <span className="rounded-md bg-[#F4F4F0] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0C0D0C]">
              {session.sportMeta.distanceKm}K
            </span>
          )}
          {session.sportMeta.elevationGainM && (
            <span className="rounded-md bg-[#F4F4F0] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0C0D0C]">
              +{session.sportMeta.elevationGainM}m
            </span>
          )}
          {session.sportMeta.difficulty && (
            <span className="rounded-md bg-[#F4F4F0] px-2 py-0.5 text-[11px] font-medium text-[#5C5F5A]">
              {session.sportMeta.difficulty}
            </span>
          )}
          {session.sportMeta.environment && (
            <span className="rounded-md bg-[#F4F4F0] px-2 py-0.5 text-[11px] font-medium text-[#5C5F5A]">
              {session.sportMeta.environment}
            </span>
          )}
        </div>

        {/* Footer Capacity Bar */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-mono text-[#5C5F5A]">
              {occupied}/{session.capacity}명 참여 중
            </span>
            <span className="inline-flex items-center gap-0.5 font-bold text-[#0C0D0C] transition-transform group-hover:translate-x-0.5">
              상세보기
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECECE6]">
            <div
              className={`h-full rounded-full transition-all ${
                isUrgent || isFull ? "bg-[#FF4D2A]" : "bg-[#0C0D0C]"
              }`}
              style={{ width: `${Math.max(10, fillPct)}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
