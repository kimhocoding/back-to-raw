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
      className="group flex items-center justify-between gap-4 border border-[#0A0A0A] bg-white p-3.5 sm:p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#0A0A0A]"
    >
      <div className="min-w-0 flex-1">
        {/* Top Monospace Street Spec Row */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px]">
          <span className="font-black text-[#0A0A0A]">
            {formatTimeOnly(session.startsAt)}
          </span>
          <span className="text-black/25">|</span>
          <span className="text-[#52544F]">{specParts.join(" · ")}</span>

          {session.sessionType === "brand_trial" && (
            <span className="border border-[#0A0A0A] bg-[#F6F6F2] px-1.5 py-0.5 text-[10px] font-bold text-[#0A0A0A]">
              {sType.badge}
            </span>
          )}

          {isFull ? (
            <span className="bg-[#0A0A0A] px-2 py-0.5 text-[10px] font-bold text-white">
              대기 가능
            </span>
          ) : isUrgent ? (
            <span className="inline-flex items-center gap-0.5 bg-[#FF4500] px-2 py-0.5 text-[10px] font-bold text-white">
              <Flame className="h-3 w-3" /> 잔여 {spotsLeft}석
            </span>
          ) : null}
        </div>

        {/* Bold Tight Title */}
        <h3 className="mt-1.5 line-clamp-2 sm:line-clamp-1 text-[15px] sm:text-[17px] font-black leading-snug tracking-[-0.025em] text-[#0A0A0A] group-hover:text-[#FF4500] transition-colors">
          {session.title}
        </h3>

        {/* Host + Location + Attendee Avatars */}
        <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[12px] text-[#52544F]">
          {host && (
            <span className="inline-flex items-center gap-1.5 font-bold text-[#0A0A0A]">
              <span className="flex h-4 w-4 items-center justify-center bg-[#0A0A0A] font-mono text-[8px] font-black text-white">
                {host.avatarInitials}
              </span>
              {host.name}
              {host.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-[#2563EB]" />}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3 text-[#7C7F78]" />
            {session.locationName}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#0A0A0A]">
            <span className="inline-flex -space-x-1.5">
              <span className="h-4 w-4 rounded-full border border-white bg-[#0A0A0A]" />
              <span className="h-4 w-4 rounded-full border border-white bg-[#FF4500]" />
              <span className="h-4 w-4 rounded-full border border-white bg-neutral-400" />
            </span>
            +{occupied}명
          </span>
        </div>
      </div>

      {/* Signature Luma 1:1 Square Thumbnail in 1px Black Frame */}
      <div className="h-[74px] w-[74px] sm:h-[92px] sm:w-[92px] shrink-0 overflow-hidden border border-[#0A0A0A] bg-[#0A0A0A]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    </Link>
  );
}
