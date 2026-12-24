"use client";

import React from "react";
import Link from "next/link";
import {
  getPillarConfig,
  getPillarForCategory,
  HostProfile,
  SessionItem,
  SPORT_META_CONFIG,
} from "@/lib/types";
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
  const pillar = getPillarConfig(getPillarForCategory(session.sportCategory));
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
      className="group block rounded-[18px] border border-[#141618]/[0.07] bg-white p-3.5 shadow-[0_12px_36px_-14px_rgba(20,22,24,0.07)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#141618]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
    >
      {/* Strictly 4:3, 100% Sticker-Free Photography */}
      <div className="aspect-[4/3] w-full overflow-hidden rounded-[12px] bg-[#F4F5F4]">
        <img
          src={session.posterUrl || "/posters/run-club.jpg"}
          alt={session.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
        />
      </div>

      {/* Mood 2-A Soft Floating Metadata */}
      <div className="mt-3.5 space-y-1.5 px-0.5">
        <div className="flex items-center justify-between gap-2 text-[11.5px]">
          <span className="truncate font-jakarta font-bold tracking-[0.02em] text-[#3B7A5E]">
            {pillar.number} {pillar.en}
            {session.region ? (
              <span className="font-sans font-medium text-[#5E646B]">
                {" "}
                · {session.region}
              </span>
            ) : null}
          </span>
          <span className="shrink-0 rounded-[6px] bg-[#F4F5F4] px-2 py-0.5 text-[10.5px] font-semibold text-[#5E646B]">
            {sport.shortLabel}
          </span>
        </div>

        <h3 className="line-clamp-2 font-display text-[16.5px] font-bold leading-snug tracking-[-0.025em] text-[#141618] break-keep transition-colors group-hover:text-[#3B7A5E]">
          {session.title}
        </h3>

        <p className="truncate text-[12.5px] tabular-nums text-[#5E646B]">
          {formatSessionDate(effectiveStart)} · {session.locationName}
        </p>

        <div className="flex items-center justify-between border-t border-[#141618]/[0.06] pt-2.5 text-[12.5px] tabular-nums">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-grotesk font-bold text-[#141618]">{priceLabel}</span>
            {host && (
              <span className="truncate text-[11.5px] text-[#8E949B]">{host.name}</span>
            )}
          </div>
          {isFull ? (
            <span className="shrink-0 font-medium text-[#8E949B]">대기 접수</span>
          ) : isUrgent ? (
            <span className="shrink-0 font-bold text-[#D94F2B]">
              잔여 {spotsLeft}자리
            </span>
          ) : (
            <span className="shrink-0 font-medium text-[#5E646B]">
              {confirmedCount}/{session.capacity}명
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
