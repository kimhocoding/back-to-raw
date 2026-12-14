"use client";

import React from "react";
import Link from "next/link";
import { MapPin, BadgeCheck, Flame } from "lucide-react";
import {
  HostProfile,
  SESSION_TYPE_CONFIG,
  SPORT_META_CONFIG,
  SessionItem,
} from "@/lib/types";
import { formatPriceLabel, formatTimeOnly } from "@/lib/format";

interface TimelineSessionRowProps {
  session: SessionItem;
  host?: HostProfile;
  confirmedCount: number;
  pendingCount: number;
  spotsLeft: number;
  hrefSuffix?: string;
}

export function TimelineSessionRow({
  session,
  host,
  confirmedCount,
  pendingCount,
  spotsLeft,
  hrefSuffix = "",
}: TimelineSessionRowProps) {
  const sport = SPORT_META_CONFIG[session.sportCategory];
  const sType = SESSION_TYPE_CONFIG[session.sessionType];
  const occupied = confirmedCount + pendingCount;
  const isUrgent = spotsLeft > 0 && spotsLeft <= 4;
  const isFull = spotsLeft === 0;

  const specParts = [
    sport.tag,
    session.sportMeta.distanceKm ? `${session.sportMeta.distanceKm}K` : null,
    session.sportMeta.elevationGainM ? `+${session.sportMeta.elevationGainM}M` : null,
    session.sportMeta.environment === "실내" ? "INDOOR" : null,
    formatPriceLabel(session.pricingType, session.priceKrw),
  ].filter(Boolean);

  return (
    <Link
      href={`/s/${session.slug}${hrefSuffix}`}
      className="group flex items-center justify-between gap-4 rounded-2xl border border-white/[0.09] bg-[#111211] p-3.5 sm:p-4 transition-all duration-200 hover:border-white/25 hover:bg-[#151715]"
    >
      <div className="min-w-0 flex-1">
        {/* Top Monospace Tech-Pack Meta */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px]">
          <span className="font-bold text-white">{formatTimeOnly(session.startsAt)}</span>
          <span className="text-white/20">|</span>
          <span className="text-[#A0A49E]">{specParts.join(" · ")}</span>

          {session.sessionType === "brand_trial" && (
            <span className="rounded-full border border-[#CCFF00]/35 bg-[#CCFF00]/12 px-2 py-0.5 text-[10px] font-bold text-[#CCFF00]">
              {sType.badge}
            </span>
          )}

          {isFull ? (
            <span className="rounded-full border border-white/15 bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold text-white/75">
              대기 가능
            </span>
          ) : isUrgent ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#CCFF00]/15 px-2 py-0.5 text-[10px] font-bold text-[#CCFF00]">
              <Flame className="h-3 w-3" /> 잔여 {spotsLeft}석
            </span>
          ) : null}
        </div>

        {/* Bold Editorial Title */}
        <h3 className="mt-1.5 line-clamp-2 sm:line-clamp-1 text-[15px] sm:text-[17px] font-bold leading-snug tracking-[-0.02em] text-white group-hover:text-[#CCFF00] transition-colors">
          {session.title}
        </h3>

        {/* Bottom Host + Location + Attendee Avatar Stack */}
        <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[12px] text-[#A0A49E]">
          {host && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-white/85">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/12 font-mono text-[8px] font-bold text-[#CCFF00]">
                {host.avatarInitials}
              </span>
              {host.name}
              {host.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-[#3B82F6]" />}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-[#6C706A]">
            <MapPin className="h-3 w-3" />
            {session.locationName}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#A0A49E]">
            <span className="inline-flex -space-x-1.5">
              <span className="h-4 w-4 rounded-full border border-[#111211] bg-[#CCFF00]" />
              <span className="h-4 w-4 rounded-full border border-[#111211] bg-white/75" />
              <span className="h-4 w-4 rounded-full border border-[#111211] bg-white/30" />
            </span>
            +{occupied}명
          </span>
        </div>
      </div>

      {/* Signature Luma 1:1 Luminous Square Thumbnail */}
      <div className="h-[74px] w-[74px] sm:h-[92px] sm:w-[92px] shrink-0 overflow-hidden rounded-xl border border-white/[0.12] bg-[#080808]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    </Link>
  );
}
