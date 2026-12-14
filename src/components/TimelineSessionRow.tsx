"use client";

import React from "react";
import Link from "next/link";
import { MapPin, BadgeCheck } from "lucide-react";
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

  return (
    <Link
      href={`/s/${session.slug}${hrefSuffix}`}
      className="group flex items-start justify-between gap-4 rounded-[18px] border border-black/[0.06] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.025)] transition-all duration-200 hover:border-black/[0.14] hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.12)]"
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        {/* Time + subtle live dot */}
        <div className="flex items-center gap-2 text-[13px] text-[#696D73]">
          <span className="font-medium text-[#131517]/75">
            {formatTimeOnly(session.startsAt)}
          </span>
          <span className="text-black/15">·</span>
          <span className="text-[12px]">{sport.label}</span>
          {session.sportMeta.distanceKm && (
            <>
              <span className="text-black/15">·</span>
              <span className="text-[12px]">{session.sportMeta.distanceKm}km</span>
            </>
          )}
        </div>

        {/* Clean Luma Medium-Semibold Title */}
        <h3 className="line-clamp-2 sm:line-clamp-1 text-[16px] sm:text-[17px] font-semibold leading-snug tracking-[-0.02em] text-[#131517] group-hover:text-black">
          {session.title}
        </h3>

        {/* Host Row */}
        {host && (
          <div className="flex items-center gap-1.5 text-[13px] text-[#696D73]">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#131517] text-[8px] font-semibold text-white">
              {host.avatarInitials}
            </span>
            <span className="truncate font-medium text-[#474B52]">{host.name}</span>
            {host.isVerified && (
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
            )}
          </div>
        )}

        {/* Location */}
        <div className="flex items-center gap-1.5 text-[13px] text-[#696D73]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#959AA1]" />
          <span className="truncate">{session.locationName}</span>
        </div>

        {/* Bottom Luma Social Proof Avatars + Soft Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1.5">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#696D73]">
            <span className="inline-flex -space-x-1.5">
              <span className="h-5 w-5 rounded-full border-2 border-white bg-[#131517]" />
              <span className="h-5 w-5 rounded-full border-2 border-white bg-[#6366F1]" />
              <span className="h-5 w-5 rounded-full border-2 border-white bg-[#F97316]" />
            </span>
            +{occupied}명 참여
          </span>

          {isFull ? (
            <span className="rounded-lg bg-black/[0.06] px-2 py-0.5 text-[11px] font-medium text-[#696D73]">
              대기 가능
            </span>
          ) : isUrgent ? (
            <span className="rounded-lg bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-600">
              잔여 {spotsLeft}석
            </span>
          ) : null}

          <span
            className={`rounded-lg px-2 py-0.5 text-[11px] font-medium ${
              session.pricingType === "sponsor"
                ? "bg-emerald-50 text-emerald-700"
                : session.pricingType === "free"
                  ? "bg-sky-50 text-sky-700"
                  : "bg-black/[0.05] text-[#474B52]"
            }`}
          >
            {session.sessionType === "brand_trial"
              ? `${sType.label} · 무료`
              : formatPriceLabel(session.pricingType, session.priceKrw)}
          </span>
        </div>
      </div>

      {/* Exact Luma 1:1 Rounded Square Cover Thumbnail */}
      <div className="h-[88px] w-[88px] sm:h-[112px] sm:w-[112px] shrink-0 overflow-hidden rounded-xl border border-black/[0.05] bg-[#F3F4F6]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    </Link>
  );
}
