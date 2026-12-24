"use client";

import React from "react";
import Link from "next/link";
import {
  getPillarConfig,
  getPillarForCategory,
  HostProfile,
  SessionItem,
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
  confirmedCount,
  spotsLeft,
}: EditorialSessionCardProps) {
  const pillar = getPillarConfig(getPillarForCategory(session.sportCategory));
  const effectiveStart = getEffectiveSessionStart(session);
  const priceLabel = formatPriceLabel(session.pricingType, session.priceKrw);
  const isUrgent = spotsLeft > 0 && spotsLeft <= 4;
  const isFull = spotsLeft <= 0;

  return (
    <Link
      href={`/s/${encodeURIComponent(session.slug)}`}
      className="group block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#161614] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F4EF]"
    >
      {/* 1. Unadorned 4:3 Photography Plate — Zero Overlays, Zero Frame */}
      <div className="aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-[#EDEAE2]">
        <img
          src={session.posterUrl || "/posters/run-club.jpg"}
          alt={session.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.025]"
        />
      </div>

      {/* 2. Refined 3-Line Editorial Catalogue Metadata */}
      <div className="mt-4">
        {/* Line 1: Index & Price */}
        <div className="flex items-baseline justify-between gap-2 text-[11.5px]">
          <span className="truncate font-jakarta font-semibold uppercase tracking-[0.06em] text-[#64615B]">
            <span className="mr-1 font-grotesk text-[#2D3B32]">
              {pillar.number}
            </span>
            {pillar.en}
            {session.region ? ` · ${session.region}` : ""}
          </span>
          <span className="shrink-0 font-grotesk font-semibold tabular-nums text-[#161614]">
            {priceLabel}
          </span>
        </div>

        {/* Line 2: Session Title */}
        <h3 className="mt-2 line-clamp-2 text-[17px] font-semibold leading-[1.32] tracking-[-0.025em] text-[#161614] break-keep transition-opacity duration-200 group-hover:opacity-65">
          {session.title}
        </h3>

        {/* Line 3: Hairline Rule + Date/Location & Capacity */}
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#161614]/[0.10] pt-3 text-[12px] tabular-nums text-[#64615B]">
          <span className="truncate">
            {formatSessionDate(effectiveStart)} · {session.locationName}
          </span>

          {isFull ? (
            <span className="shrink-0 text-[#8A867E]">대기 접수</span>
          ) : isUrgent ? (
            <span className="shrink-0 font-semibold text-[#A8422B]">
              잔여 {spotsLeft}석
            </span>
          ) : (
            <span className="shrink-0 font-grotesk text-[#64615B]">
              {confirmedCount}/{session.capacity}명
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
