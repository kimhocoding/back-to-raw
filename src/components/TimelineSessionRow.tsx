"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck } from "lucide-react";
import {
  HostProfile,
  PILLAR_CONFIG,
  SPORT_META_CONFIG,
  SessionItem,
} from "@/lib/types";
import { formatPriceLabel, formatSessionDate } from "@/lib/format";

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
      ? session.recurrenceLabel.replace(/\s*·\s*상시\s*운영/g, "").trim()
      : formatSessionDate(session.startsAt);

  return (
    <Link
      href={`/s/${session.slug}${hrefSuffix}`}
      className="group -mx-3 flex items-start gap-3.5 rounded-[6px] border-b border-[#E6E5E0] px-3 py-4 transition-colors hover:bg-[#F5F4F0]/75 sm:items-center sm:gap-4"
    >
      {/* Left Sticker-Free 4:3 Editorial Photo */}
      <div className="h-[72px] w-[96px] shrink-0 overflow-hidden rounded-[6px] bg-[#EEEDE8] sm:h-[108px] sm:w-[144px]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
        />
      </div>

      {/* Center Swiss Typography Stack */}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-1.5 min-w-0 text-[12px]">
          <span className="shrink-0 font-grotesk font-bold tabular-nums text-[#0E0F10]">
            {timeText}
          </span>
          <span className="shrink-0 text-[#DCDAD3]" aria-hidden="true">·</span>
          <span className="truncate font-medium text-[#5A5D62]">
            {session.isSponsored ? "BRAND SPONSOR" : pillar.label}
            {isRegular ? " 정기" : isFlash ? " 번개" : ""} · {sport.label}
          </span>
        </div>

        <h3 className="line-clamp-2 font-display text-[15px] sm:text-[17px] font-extrabold leading-snug tracking-[-0.025em] text-[#0E0F10] break-keep group-hover:underline decoration-[#0E0F10]/30 underline-offset-4">
          {session.title}
        </h3>

        <div className="flex items-center gap-1.5 text-[12px] text-[#5A5D62] min-w-0">
          {host && (
            <span className="hidden items-center gap-1 truncate font-medium text-[#0E0F10] sm:inline-flex">
              {host.name}
              {host.isVerified && (
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0E0F10]" />
              )}
            </span>
          )}
          {host && (
            <span className="hidden shrink-0 text-[#DCDAD3] sm:inline" aria-hidden="true">
              ·
            </span>
          )}
          <span className="truncate">{session.locationName}</span>
        </div>

        {/* Mobile inline price + status */}
        <div className="flex items-center justify-between gap-2 pt-0.5 sm:hidden">
          <span className="font-display text-[13.5px] font-extrabold tabular-nums text-[#0E0F10]">
            {formatPriceLabel(session.pricingType, session.priceKrw)}
          </span>
          <span className="text-[11.5px] tabular-nums">
            {isFull ? (
              <span className="font-medium text-[#8E9298]">대기 가능</span>
            ) : isUrgent ? (
              <span className="font-bold text-[#E8451E]">잔여 {spotsLeft}석</span>
            ) : occupied > 0 ? (
              <span className="text-[#8E9298]">{occupied}명 참여</span>
            ) : (
              <span className="text-[#8E9298]">모집 중</span>
            )}
          </span>
        </div>
      </div>

      {/* Desktop Right Pure-Typography Price + Signal Status */}
      <div className="hidden shrink-0 flex-col items-end justify-between self-stretch py-0.5 text-right sm:flex">
        <span className="font-display text-[15px] font-extrabold tabular-nums text-[#0E0F10]">
          {formatPriceLabel(session.pricingType, session.priceKrw)}
        </span>

        <div className="flex items-center gap-1 text-[11.5px] tabular-nums">
          {isFull ? (
            <span className="font-medium text-[#8E9298]">대기 가능</span>
          ) : isUrgent ? (
            <span className="font-bold text-[#E8451E]">잔여 {spotsLeft}석</span>
          ) : occupied > 0 ? (
            <span className="text-[#8E9298]">{occupied}명 참여</span>
          ) : (
            <span className="text-[#8E9298]">모집 중</span>
          )}
          <ArrowRight className="h-3.5 w-3.5 text-[#8E9298] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#0E0F10]" />
        </div>
      </div>
    </Link>
  );
}
