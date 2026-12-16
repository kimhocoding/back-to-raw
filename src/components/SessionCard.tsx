"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Calendar, BadgeCheck, Repeat, Zap } from "lucide-react";
import {
  HostProfile,
  PILLAR_CONFIG,
  SCHEDULE_TYPE_CONFIG,
  SPORT_META_CONFIG,
  SessionItem,
} from "@/lib/types";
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
  const sport = SPORT_META_CONFIG[session.sportCategory];
  const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
  const schedule = SCHEDULE_TYPE_CONFIG[session.scheduleType ?? "short"];
  const occupied = confirmedCount + pendingCount;
  const isUrgent = spotsLeft > 0 && spotsLeft <= 4;
  const isFull = spotsLeft === 0;
  const isFlash = Boolean(session.parentSessionId);

  return (
    <Link
      href={`/s/${session.slug}${hrefSuffix}`}
      className="group flex flex-col overflow-hidden rounded-[20px] border border-black/[0.06] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.025)] transition-all duration-200 hover:-translate-y-0.5 hover:border-black/[0.14] hover:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.12)]"
    >
      {/* Crisp 4:3 Photo */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3F4F6]">
        <img
          src={session.posterUrl}
          alt={session.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-white/92 px-2.5 py-0.5 text-[11px] font-semibold text-[#131517] backdrop-blur-md">
              {pillar.label}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md ${
                session.scheduleType === "regular"
                  ? "bg-[#131517]/90 text-white"
                  : "bg-white/85 text-[#474B52]"
              }`}
            >
              {session.scheduleType === "regular" && <Repeat className="h-3 w-3" />}
              {schedule.badge}
            </span>
          </div>

          {isFull ? (
            <span className="rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-md">
              대기 가능
            </span>
          ) : isUrgent ? (
            <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-[11px] font-medium text-white shadow-sm">
              잔여 {spotsLeft}석
            </span>
          ) : null}
        </div>

        {(isFlash || session.isSponsored) && (
          <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
            {isFlash && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/95 px-2.5 py-0.5 text-[10px] font-bold text-[#131517]">
                <Zap className="h-3 w-3" /> 번개 모임
              </span>
            )}
            {session.isSponsored && (
              <span className="rounded-full bg-emerald-600/95 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                BRAND SPONSOR
              </span>
            )}
          </div>
        )}
      </div>

      {/* Clean Content Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#696D73]">
          <span className="inline-flex items-center gap-1.5 truncate">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#959AA1]" />
            {session.scheduleType === "regular" && session.recurrenceLabel
              ? session.recurrenceLabel
              : formatSessionDate(session.startsAt)}
          </span>
          <span className="shrink-0 text-[11px] text-[#959AA1]">{sport.label}</span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 break-keep text-[16px] font-semibold leading-snug tracking-[-0.02em] text-[#131517]">
          {session.title}
        </h3>

        {host && (
          <div className="mt-2 flex items-center gap-1.5 text-[12px] text-[#696D73]">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#131517] text-[8px] font-semibold text-white">
              {host.avatarInitials}
            </span>
            <span className="truncate font-medium text-[#474B52]">{host.name}</span>
            {host.isVerified && (
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
            )}
          </div>
        )}

        <p className="mt-1 flex items-center gap-1 text-[12px] text-[#959AA1]">
          <MapPin className="h-3 w-3 shrink-0" />
          <span className="truncate">{session.locationName}</span>
        </p>

        <div className="mt-auto flex items-center justify-between border-t border-black/[0.05] pt-3 mt-4">
          {occupied === 0 ? (
            <span className="text-[12px] font-medium text-[#696D73]">
              모집 중 · 정원 {session.capacity}명
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#696D73]">
              <span className="inline-flex -space-x-1.5">
                {["#131517", "#6366F1", "#F97316"]
                  .slice(0, Math.min(occupied, 3))
                  .map((bg) => (
                    <span
                      key={bg}
                      className="h-4 w-4 rounded-full border border-white"
                      style={{ backgroundColor: bg }}
                    />
                  ))}
              </span>
              {occupied}명 참여
            </span>
          )}
          <span className="rounded-lg bg-black/[0.05] px-2.5 py-1 text-[11px] font-medium text-[#131517]">
            {formatPriceLabel(session.pricingType, session.priceKrw)}
          </span>
        </div>
      </div>
    </Link>
  );
}
