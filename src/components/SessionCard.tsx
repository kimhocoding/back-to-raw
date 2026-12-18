"use client";

import React from "react";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { HostProfile, PILLAR_CONFIG, SessionItem } from "@/lib/types";
import { formatPriceLabel, formatSessionDate } from "@/lib/format";
import { getSessionSpecStamp } from "@/lib/geo";

interface SessionCardProps {
  session: SessionItem;
  host?: HostProfile;
  confirmedCount: number;
  pendingCount: number;
  spotsLeft: number;
  hrefSuffix?: string;
  distanceLabel?: string;
  highlighted?: boolean;
  onHover?: (sessionId: string | null) => void;
}

export function SessionCard({
  session,
  host,
  confirmedCount,
  pendingCount,
  spotsLeft,
  hrefSuffix = "",
  distanceLabel,
  highlighted = false,
  onHover,
}: SessionCardProps) {
  const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
  const occupied = confirmedCount + pendingCount;
  const isUrgent = spotsLeft > 0 && spotsLeft <= 4;
  const isFull = spotsLeft === 0;
  const isFlash = Boolean(session.parentSessionId);

  const primaryBadge = session.isSponsored ? "BRAND SPONSOR" : pillar.label;
  const specStamp = getSessionSpecStamp(session);
  const scheduleMeta =
    session.scheduleType === "regular" && session.recurrenceLabel
      ? session.recurrenceLabel
      : formatSessionDate(session.startsAt);

  return (
    <Link
      href={`/s/${session.slug}${hrefSuffix}`}
      id={`session-card-${session.id}`}
      onMouseEnter={() => onHover?.(session.id)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(session.id)}
      onBlur={() => onHover?.(null)}
      className={`group flex flex-col rounded-[8px] border bg-white overflow-hidden transition-colors ${
        highlighted
          ? "border-[#0E0F10] ring-1 ring-[#0E0F10]"
          : "border-[#E6E5E0] hover:border-[#0E0F10]"
      }`}
    >
      {/* Sticker-Free 4:3 Editorial Photo */}
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#EEEDE8]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
        />
      </div>

      {/* Exact 3-Tier Content Body */}
      <div className="flex flex-1 flex-col p-4">
        {/* Tier 1: Single-line Meta + Optional GPS Distance */}
        <p className="truncate font-grotesk text-[11.5px] font-medium tabular-nums text-[#5A5D62]">
          <span className="font-bold text-[#0E0F10]">{primaryBadge}</span> · {scheduleMeta} · {session.region}
          {specStamp ? ` · ${specStamp}` : ""}
          {distanceLabel && (
            <span className="ml-1 font-bold text-[#0E0F10]">· {distanceLabel}</span>
          )}
          {isFlash ? " · 번개" : ""}
        </p>

        {/* Tier 2: Crisp Display Title */}
        <h3 className="mt-1.5 line-clamp-2 font-display text-[16px] font-extrabold leading-snug tracking-[-0.025em] text-[#0E0F10] break-keep">
          {session.title}
        </h3>

        {/* Tier 3: Bottom 1-Line Summary */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="flex min-w-0 items-center gap-1.5 text-[12px] text-[#5A5D62]">
            {host && (
              <>
                <span className="truncate font-medium text-[#0E0F10]">{host.name}</span>
                {host.isVerified && (
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0E0F10]" />
                )}
              </>
            )}
            {isFull ? (
              <span className="shrink-0 text-[11px] font-medium text-[#8E9298]">
                · 대기 가능
              </span>
            ) : isUrgent ? (
              <span className="shrink-0 text-[11px] font-bold tabular-nums text-[#E8451E]">
                · 잔여 {spotsLeft}석
              </span>
            ) : occupied > 0 ? (
              <span className="shrink-0 text-[11px] tabular-nums text-[#8E9298]">
                · {occupied}명 참여
              </span>
            ) : null}
          </div>

          <span className="shrink-0 font-display text-[13.5px] font-extrabold tabular-nums text-[#0E0F10]">
            {formatPriceLabel(session.pricingType, session.priceKrw)}
          </span>
        </div>
      </div>
    </Link>
  );
}
