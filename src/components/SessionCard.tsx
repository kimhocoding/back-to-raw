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
      className="group flex flex-col overflow-hidden border border-[#0A0A0A] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#0A0A0A]"
    >
      {/* 4:3 Editorial Poster */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#0A0A0A] bg-[#0A0A0A]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25" />

        {/* Top Badges */}
        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <span className="bg-[#0A0A0A] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white">
              {sport.tag}
            </span>
            <span className="border border-white/30 bg-black/55 px-2 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">
              {sType.badge}
            </span>
          </div>

          {isFull ? (
            <span className="bg-[#0A0A0A] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
              대기 가능
            </span>
          ) : isUrgent ? (
            <span className="inline-flex items-center gap-1 bg-[#FF4500] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
              <Flame className="h-3 w-3" />
              잔여 {spotsLeft}석
            </span>
          ) : (
            <span className="bg-black/65 px-2 py-0.5 font-mono text-[10px] font-medium text-white">
              잔여 {spotsLeft}/{session.capacity}
            </span>
          )}
        </div>

        {/* Bottom Overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 bg-[#0A0A0A]/85 px-2.5 py-1 font-mono text-[10px] font-medium text-white">
            <Calendar className="h-3 w-3 text-[#FF4500]" />
            {formatSessionDate(session.startsAt)}
          </div>
          <span className="border border-[#0A0A0A] bg-white px-2.5 py-1 font-mono text-[10px] font-black text-[#0A0A0A]">
            {formatPriceLabel(session.pricingType, session.priceKrw)}
          </span>
        </div>
      </div>

      {/* Content Body */}
      <div className="flex flex-1 flex-col p-4">
        {host && (
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center bg-[#0A0A0A] font-mono text-[9px] font-black text-white">
                {host.avatarInitials}
              </span>
              <span className="truncate text-[12px] font-bold text-[#0A0A0A]">
                {host.name}
              </span>
              {host.isVerified && (
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
              )}
            </div>
            <span className="shrink-0 font-mono text-[10px] font-semibold text-[#52544F]">
              출석 {host.avgAttendanceRate}%
            </span>
          </div>
        )}

        <h3 className="line-clamp-2 text-[16px] font-black leading-snug tracking-[-0.025em] text-[#0A0A0A] group-hover:text-[#FF4500] transition-colors">
          {session.title}
        </h3>

        <p className="mt-1 line-clamp-1 text-[12px] text-[#52544F]">
          {session.subtitle}
        </p>

        {/* Monospace Street Spec Tags */}
        <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px]">
          <span className="inline-flex items-center gap-1 border border-[#0A0A0A]/20 bg-[#F6F6F2] px-2 py-0.5 font-semibold text-[#0A0A0A]">
            <MapPin className="h-3 w-3 text-[#52544F]" />
            {session.region}
          </span>
          {session.sportMeta.distanceKm && (
            <span className="border border-[#0A0A0A]/20 bg-[#F6F6F2] px-2 py-0.5 font-bold text-[#0A0A0A]">
              {session.sportMeta.distanceKm}K
            </span>
          )}
          {session.sportMeta.elevationGainM && (
            <span className="border border-[#0A0A0A]/20 bg-[#F6F6F2] px-2 py-0.5 font-bold text-[#0A0A0A]">
              +{session.sportMeta.elevationGainM}M
            </span>
          )}
          {session.sportMeta.environment && (
            <span className="border border-[#0A0A0A]/20 bg-[#F6F6F2] px-2 py-0.5 text-[#52544F]">
              {session.sportMeta.environment}
            </span>
          )}
        </div>

        {/* Footer Capacity */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#52544F]">
              <span className="inline-flex -space-x-1.5">
                <span className="h-4 w-4 rounded-full border border-white bg-[#0A0A0A]" />
                <span className="h-4 w-4 rounded-full border border-white bg-[#FF4500]" />
                <span className="h-4 w-4 rounded-full border border-white bg-neutral-400" />
              </span>
              {occupied}/{session.capacity}명
            </span>
            <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-black text-[#0A0A0A] group-hover:text-[#FF4500]">
              RSVP
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden bg-[#ECECE6]">
            <div
              className={`h-full transition-all ${
                isUrgent || isFull ? "bg-[#FF4500]" : "bg-[#0A0A0A]"
              }`}
              style={{ width: `${Math.max(10, fillPct)}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
