"use client";

import React from "react";
import Link from "next/link";
import { MapPin, BadgeCheck } from "lucide-react";
import {
  HostProfile,
  PILLAR_CONFIG,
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
  const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
  const occupied = confirmedCount + pendingCount;
  const isUrgent = spotsLeft > 0 && spotsLeft <= 4;
  const isFull = spotsLeft === 0;
  const isFlash = Boolean(session.parentSessionId);
  const isRegular = session.scheduleType === "regular";

  const timeText =
    isRegular && session.recurrenceLabel
      ? session.recurrenceLabel
      : formatTimeOnly(session.startsAt);

  return (
    <Link
      href={`/s/${session.slug}${hrefSuffix}`}
      className="group flex items-start justify-between gap-4 rounded-2xl border border-black/[0.06] bg-white p-4 transition-all duration-200 hover:border-black/[0.15] hover:shadow-[0_8px_24px_-14px_rgba(0,0,0,0.12)]"
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        {/* Line 1: Single Pillar Badge + Clean Truncated Time & Sport Meta */}
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              session.isSponsored
                ? "bg-[#131517] text-white"
                : pillar.pillClass
            }`}
          >
            {session.isSponsored ? "BRAND" : pillar.label}
          </span>
          <p className="truncate text-[12px] font-medium text-[#696D73]">
            <span className="text-[#131517]/85">{timeText}</span>
            {isRegular ? " · 정기" : isFlash ? " · 번개" : ""} · {sport.label}
          </p>
        </div>

        {/* Line 2: Clean Title */}
        <h3 className="line-clamp-2 sm:line-clamp-1 font-display text-[15px] sm:text-[16px] font-bold leading-snug tracking-[-0.025em] text-[#111315]">
          {session.title}
        </h3>

        {/* Line 3: Location */}
        <p className="flex items-center gap-1.5 text-[12px] text-[#696D73]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#959AA1]" />
          <span className="truncate">{session.locationName}</span>
        </p>

        {/* Line 4: Host + Capacity Status + Price */}
        <div className="flex items-center justify-between gap-2 pt-1 text-[12px]">
          <div className="flex min-w-0 items-center gap-1.5 text-[#696D73]">
            {host && (
              <>
                <span className="truncate font-medium text-[#474B52]">{host.name}</span>
                {host.isVerified && (
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
                )}
              </>
            )}
            {occupied > 0 && (
              <span className="shrink-0 text-[11px] text-[#959AA1]">
                · {occupied}명 참여
              </span>
            )}
            {isFull ? (
              <span className="shrink-0 text-[11px] font-medium text-[#696D73]">
                · 대기 가능
              </span>
            ) : isUrgent ? (
              <span className="shrink-0 font-display text-[11px] font-bold text-[#FF4D2A]">
                · 잔여 {spotsLeft}석
              </span>
            ) : null}
          </div>

          <span className="shrink-0 font-display font-bold text-[#111315]">
            {formatPriceLabel(session.pricingType, session.priceKrw)}
          </span>
        </div>
      </div>

      {/* Crisp 1:1 Rounded Square Cover Thumbnail */}
      <div className="h-[84px] w-[84px] sm:h-[104px] sm:w-[104px] shrink-0 overflow-hidden rounded-xl bg-[#F3F4F6]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    </Link>
  );
}
