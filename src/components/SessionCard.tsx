"use client";

import React from "react";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { HostProfile, PILLAR_CONFIG, SessionItem } from "@/lib/types";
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
  const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
  const occupied = confirmedCount + pendingCount;
  const isUrgent = spotsLeft > 0 && spotsLeft <= 4;
  const isFull = spotsLeft === 0;
  const isFlash = Boolean(session.parentSessionId);

  const primaryBadge = session.isSponsored ? "BRAND SPONSOR" : pillar.label;
  const scheduleMeta =
    session.scheduleType === "regular" && session.recurrenceLabel
      ? session.recurrenceLabel
      : formatSessionDate(session.startsAt);

  return (
    <Link
      href={`/s/${session.slug}${hrefSuffix}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white transition-all duration-200 hover:-translate-y-0.5"
    >
      {/* Clean 4:3 Editorial Photo (Max 1 top-left badge + optional urgency top-right) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F3F4F6]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md ${
              session.isSponsored
                ? "bg-[#131517]/85 text-white"
                : "bg-white/92 text-[#131517]"
            }`}
          >
            {primaryBadge}
          </span>

          {isFull ? (
            <span className="rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-md">
              대기 가능
            </span>
          ) : isUrgent ? (
            <span className="rounded-full bg-[#C85A32] px-2.5 py-0.5 text-[11px] font-medium text-white shadow-sm">
              잔여 {spotsLeft}석
            </span>
          ) : null}
        </div>
      </div>

      {/* Exact 3-Tier Content Body */}
      <div className="flex flex-1 flex-col pt-3 px-1 pb-2">
        {/* Tier 1: Single-line Meta */}
        <p className="truncate text-[12px] font-medium text-[#696D73]">
          {scheduleMeta} · {session.region}
          {isFlash ? " · 번개" : ""}
        </p>

        {/* Tier 2: Crisp Charcoal Title (max 2 lines) */}
        <h3 className="mt-1 line-clamp-2 text-[15px] sm:text-[16px] font-semibold leading-snug tracking-[-0.02em] text-[#131517] group-hover:text-black">
          {session.title}
        </h3>

        {/* Tier 3: Bottom 1-Line Summary (Host / Price) */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="flex min-w-0 items-center gap-1.5 text-[12px] text-[#696D73]">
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
          </div>

          <span className="shrink-0 text-[12px] font-semibold text-[#131517]">
            {formatPriceLabel(session.pricingType, session.priceKrw)}
          </span>
        </div>
      </div>
    </Link>
  );
}
