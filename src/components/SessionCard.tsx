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
      className="group flex flex-col overflow-hidden rounded-[22px] border border-white/[0.09] bg-[#111211] transition-all duration-300 hover:-translate-y-0.5 hover:border-white/25"
    >
      {/* Luminous 4:3 Editorial Poster */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#080808]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover opacity-92 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111211] via-black/15 to-black/35" />

        {/* Top Badges (95% monochrome + 5% Volt) */}
        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white backdrop-blur-md">
              {sport.tag}
            </span>
            <span className="rounded-full border border-white/12 bg-black/55 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white/80 backdrop-blur-md">
              {sType.badge}
            </span>
          </div>

          {isFull ? (
            <span className="rounded-full border border-white/20 bg-black/80 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
              대기 가능
            </span>
          ) : isUrgent ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00] px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-[#080808]">
              <Flame className="h-3 w-3" />
              잔여 {spotsLeft}석
            </span>
          ) : (
            <span className="rounded-full border border-white/12 bg-black/65 px-2.5 py-0.5 font-mono text-[10px] font-medium text-white/80 backdrop-blur-md">
              잔여 {spotsLeft}/{session.capacity}
            </span>
          )}
        </div>

        {/* Bottom Overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/70 px-2.5 py-1 font-mono text-[10px] font-medium text-white/90 backdrop-blur-md">
            <Calendar className="h-3 w-3 text-[#CCFF00]" />
            {formatSessionDate(session.startsAt)}
          </div>
          <span className="rounded-full border border-white/15 bg-[#111211]/90 px-2.5 py-1 font-mono text-[10px] font-bold text-white">
            {formatPriceLabel(session.pricingType, session.priceKrw)}
          </span>
        </div>
      </div>

      {/* Content Body */}
      <div className="flex flex-1 flex-col p-4">
        {host && (
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#080808] font-mono text-[9px] font-bold text-[#CCFF00]">
                {host.avatarInitials}
              </span>
              <span className="truncate text-[12px] font-semibold text-white/85">
                {host.name}
              </span>
              {host.isVerified && (
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
              )}
            </div>
            <span className="shrink-0 font-mono text-[10px] text-[#6C706A]">
              출석 {host.avgAttendanceRate}%
            </span>
          </div>
        )}

        <h3 className="line-clamp-2 text-[15px] font-bold leading-snug tracking-[-0.02em] text-white group-hover:text-[#CCFF00] transition-colors">
          {session.title}
        </h3>

        <p className="mt-1 line-clamp-1 text-[12px] text-[#A0A49E]">
          {session.subtitle}
        </p>

        {/* Monospace Tech-Pack Meta Pills */}
        <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px]">
          <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[#A0A49E]">
            <MapPin className="h-3 w-3" />
            {session.region}
          </span>
          {session.sportMeta.distanceKm && (
            <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-white/80">
              {session.sportMeta.distanceKm}K
            </span>
          )}
          {session.sportMeta.elevationGainM && (
            <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-white/80">
              +{session.sportMeta.elevationGainM}M
            </span>
          )}
          {session.sportMeta.environment && (
            <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[#A0A49E]">
              {session.sportMeta.environment}
            </span>
          )}
        </div>

        {/* Footer Capacity */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-mono text-[#A0A49E]">
              <span className="inline-flex -space-x-1.5">
                <span className="h-4 w-4 rounded-full border border-[#111211] bg-[#CCFF00]" />
                <span className="h-4 w-4 rounded-full border border-[#111211] bg-white/75" />
                <span className="h-4 w-4 rounded-full border border-[#111211] bg-white/30" />
              </span>
              {occupied}/{session.capacity}명
            </span>
            <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-bold text-white/80 group-hover:text-[#CCFF00]">
              RSVP
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className={`h-full rounded-full transition-all ${
                isUrgent || isFull ? "bg-[#CCFF00]" : "bg-white/60"
              }`}
              style={{ width: `${Math.max(10, fillPct)}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
