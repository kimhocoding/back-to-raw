"use client";

import React from "react";
import Link from "next/link";
import { HostProfile, SessionItem, SPORT_META_CONFIG } from "@/lib/types";
import {
  formatPriceLabel,
  formatSessionDate,
  getEffectiveSessionStart,
} from "@/lib/format";

interface EditorialSessionCardProps {
  session: SessionItem;
  host?: HostProfile;
  confirmedCount: number;
  spotsLeft: number;
}

export function EditorialSessionCard({
  session,
  host,
  confirmedCount,
  spotsLeft,
}: EditorialSessionCardProps) {
  const sport = SPORT_META_CONFIG[session.sportCategory] ?? {
    shortLabel: "웰니스",
    tag: "WELLNESS",
  };
  const effectiveStart = getEffectiveSessionStart(session);
  const priceLabel = formatPriceLabel(session.pricingType, session.priceKrw);
  const isUrgent = spotsLeft > 0 && spotsLeft <= 4;
  const isFull = spotsLeft <= 0;

  return (
    <Link
      href={`/s/${encodeURIComponent(session.slug)}`}
      className="group block rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
    >
      {/* Strictly 4:3, 100% Sticker-Free Photography */}
      <div className="aspect-[4/3] w-full overflow-hidden rounded-[10px] border border-[#E6E3DC] bg-[#F1EFEA]">
        <img
          src={session.posterUrl || "/posters/run-club.jpg"}
          alt={session.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
        />
      </div>

      {/* Daylight Lookbook Metadata */}
      <div className="mt-3.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-medium tabular-nums text-[#5A5D62]">
          <span className="truncate">
            {formatSessionDate(effectiveStart)}
            {session.region ? ` · ${session.region}` : ""}
          </span>
          <span className="shrink-0 rounded-[5px] bg-[#F1EFEA] px-1.5 py-0.5 text-[10px] font-semibold text-[#5A5D62]">
            {sport.shortLabel}
          </span>
        </div>

        <h3 className="line-clamp-2 font-display text-[16.5px] font-bold leading-snug tracking-[-0.025em] text-[#0E0F10] break-keep transition-colors group-hover:text-[#E8451E]">
          {session.title}
        </h3>

        <p className="truncate text-[12.5px] text-[#5A5D62]">
          {host ? host.name : "Back to Raw 호스트"} · {session.locationName}
        </p>

        <div className="flex items-center justify-between border-t border-[#E6E3DC] pt-2.5 text-[12.5px] tabular-nums">
          <span className="font-grotesk font-bold text-[#0E0F10]">{priceLabel}</span>
          {isFull ? (
            <span className="font-medium text-[#8E9298]">마감 · 대기 접수</span>
          ) : isUrgent ? (
            <span className="font-bold text-[#E8451E]">잔여 {spotsLeft}자리</span>
          ) : (
            <span className="text-[#5A5D62]">
              {confirmedCount}/{session.capacity}명
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
