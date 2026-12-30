"use client";

import React from "react";
import Link from "next/link";
import { PillarIcon } from "@/components/PineIcons";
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

const PINE_AVATAR_TONES = [
  "bg-[#121F18]",
  "bg-[#1B4332]",
  "bg-[#74A88E]",
] as const;

export function EditorialSessionCard({
  session,
  host,
  confirmedCount,
  spotsLeft,
}: EditorialSessionCardProps) {
  const pillar = getPillarConfig(getPillarForCategory(session.sportCategory));
  const effectiveStart = getEffectiveSessionStart(session);
  const priceLabel = formatPriceLabel(session.pricingType, session.priceKrw);
  const isUrgent = spotsLeft > 0 && spotsLeft <= 4;
  const isFull = spotsLeft <= 0;
  const miniAvatarCount = Math.min(confirmedCount, 3);

  return (
    <Link
      href={`/s/${encodeURIComponent(session.slug)}`}
      className="group block rounded-[20px] border border-[#121F18]/[0.08] bg-white p-2.5 shadow-[0_12px_28px_-20px_rgba(18,31,24,0.16)] transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#1B4332]/25 hover:shadow-[0_20px_36px_-18px_rgba(27,67,50,0.20)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
    >
      {/* 4:3 Unadorned Photography */}
      <div className="aspect-[4/3] w-full overflow-hidden rounded-[13px] bg-[#EEF2EF]">
        <img
          src={session.posterUrl || "/posters/run-club.jpg"}
          alt={session.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
        />
      </div>

      {/* Deep Pine Refined Metadata */}
      <div className="mt-3 px-1 pb-1">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-[#EEF4F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
            <PillarIcon pillar={pillar.id} size={12} className="shrink-0" />
            <span className="truncate">
              <span className="font-grotesk font-bold tabular-nums">
                {pillar.number}
              </span>{" "}
              <span className="font-jakarta font-bold">{pillar.en}</span>
              {session.region ? (
                <span className="font-sans font-medium text-[#53635A]">
                  {" "}
                  · {session.region}
                </span>
              ) : null}
            </span>
          </span>

          <span className="shrink-0 font-grotesk text-[13px] font-bold tabular-nums text-[#121F18]">
            {priceLabel}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 text-[15.5px] font-bold leading-snug tracking-[-0.025em] text-[#121F18] break-keep transition-colors group-hover:text-[#1B4332]">
          {session.title}
        </h3>

        <p className="mt-1 truncate text-[12px] tabular-nums text-[#53635A]">
          {formatSessionDate(effectiveStart)} · {session.locationName}
        </p>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#121F18]/[0.06] pt-2.5 text-[12px] tabular-nums">
          <span className="truncate text-[11.5px] font-medium text-[#8B9B92]">
            {host ? host.name : "Back to Raw"}
          </span>

          <div className="flex shrink-0 items-center gap-1.5">
            {miniAvatarCount > 0 && (
              <span aria-hidden="true" className="flex -space-x-1.5">
                {Array.from({ length: miniAvatarCount }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`inline-block h-4 w-4 rounded-full border-[1.5px] border-white ${PINE_AVATAR_TONES[idx]}`}
                  />
                ))}
              </span>
            )}

            {isFull ? (
              session.allowWaitlist ? (
                <span className="rounded-full bg-[#EEF4F0] px-2 py-0.5 text-[11px] font-bold text-[#1B4332]">
                  대기 가능
                </span>
              ) : (
                <span className="font-medium text-[#8B9B92]">정원 마감</span>
              )
            ) : isUrgent ? (
              <span className="rounded-full bg-[#FDF2EF] px-2 py-0.5 text-[11px] font-bold text-[#B84A32]">
                잔여 {spotsLeft}석
              </span>
            ) : (
              <span className="font-grotesk font-semibold text-[#53635A]">
                {confirmedCount}/{session.capacity}명
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
