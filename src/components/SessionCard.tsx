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
      className={`group flex flex-col rounded-2xl bg-transparent transition-all duration-200 hover:-translate-y-0.5 ${
        highlighted
          ? "ring-2 ring-[#111315] ring-offset-2 ring-offset-[#F8F8F5]"
          : ""
      }`}
    >
      {/* Clean 4:3 Editorial Photo — Top-Left 1 Badge + Bottom-Left 1 Spec Stamp */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#EAEAE4]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 font-display text-[11px] font-bold tracking-[-0.01em] backdrop-blur-md ${
              session.isSponsored
                ? "bg-[#111315]/90 text-[#C8FF00]"
                : "bg-white/92 text-[#111315]"
            }`}
          >
            {primaryBadge}
          </span>

          {isFull ? (
            <span className="rounded-full bg-[#111315]/75 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
              대기 가능
            </span>
          ) : isUrgent ? (
            <span className="rounded-full bg-[#FF4D2A] px-2.5 py-0.5 font-display text-[11px] font-bold text-white shadow-sm">
              잔여 {spotsLeft}석
            </span>
          ) : null}
        </div>

        {/* Athletic Magazine Dark Glass Spec Stamp (Bottom-Left, max 1) */}
        {specStamp && (
          <span className="absolute bottom-3 left-3 rounded-full bg-[#111315]/72 px-2.5 py-1 font-grotesk text-[11px] font-semibold tracking-[0.02em] text-white/95 backdrop-blur-md">
            {specStamp}
          </span>
        )}
      </div>

      {/* Exact 3-Tier Content Body directly on warm cream canvas */}
      <div className="flex flex-1 flex-col pt-3 px-0.5 pb-1">
        {/* Tier 1: Single-line Meta + Optional GPS Distance */}
        <p className="truncate font-grotesk text-[12px] font-medium text-[#5C6066]">
          {scheduleMeta} · {session.region}
          {distanceLabel && (
            <span className="ml-1 font-bold text-[#111315]">· {distanceLabel}</span>
          )}
          {isFlash ? " · 번개" : ""}
        </p>

        {/* Tier 2: Crisp Athletic Display Title (max 2 lines) */}
        <h3 className="mt-1 line-clamp-2 font-display text-[16px] font-bold leading-snug tracking-[-0.025em] text-[#111315]">
          {session.title}
        </h3>

        {/* Tier 3: Bottom 1-Line Summary (Host / Price with Volt hover pop) */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
          <div className="flex min-w-0 items-center gap-1.5 text-[12px] text-[#5C6066]">
            {host && (
              <>
                <span className="truncate font-medium text-[#474B52]">{host.name}</span>
                {host.isVerified && (
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
                )}
              </>
            )}
            {occupied > 0 && (
              <span className="shrink-0 text-[11px] text-[#8B9098]">
                · {occupied}명 참여
              </span>
            )}
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 font-display text-[12px] font-bold tracking-[-0.02em] transition-colors duration-200 ${
              highlighted
                ? "bg-[#C8FF00] text-[#111315]"
                : "bg-black/[0.05] text-[#111315] group-hover:bg-[#C8FF00] group-hover:text-[#111315]"
            }`}
          >
            {formatPriceLabel(session.pricingType, session.priceKrw)}
          </span>
        </div>
      </div>
    </Link>
  );
}
