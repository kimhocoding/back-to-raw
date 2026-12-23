"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, MapPin, Plus, Search, X } from "lucide-react";
import { useApp } from "@/lib/store";
import {
  getSpectrumForCategory,
  HostProfile,
  matchesProvince,
  NATIONWIDE_PROVINCES,
  SessionItem,
  SPORT_META_CONFIG,
  WELLNESS_SPECTRUMS,
  WellnessSpectrum,
} from "@/lib/types";
import {
  formatPriceLabel,
  formatSessionDate,
  formatTimeOnly,
  getEffectiveSessionStart,
  isPastSingleSession,
} from "@/lib/format";

const WEEKDAYS_FULL = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
const WEEKDAYS_SHORT = ["일", "월", "화", "수", "목", "금", "토"];

interface DateGroup {
  key: string;
  dateNum: string;
  weekdayFull: string;
  relativeTag: string;
  mobileHeader: string;
  isToday: boolean;
  items: SessionItem[];
}

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function groupSessionsByDate(list: SessionItem[], nowMs: number): DateGroup[] {
  const today = new Date(nowMs);
  today.setHours(0, 0, 0, 0);
  const todayMs = today.getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  const map = new Map<string, DateGroup>();

  for (const s of list) {
    const iso = getEffectiveSessionStart(s, nowMs);
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) continue;

    const key = toLocalDateKey(d);
    let group = map.get(key);
    if (!group) {
      const groupDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const diffDays = Math.round((groupDay.getTime() - todayMs) / dayMs);
      const isToday = diffDays === 0;
      const isTomorrow = diffDays === 1;
      const isThisWeek = diffDays >= 2 && diffDays <= 6;

      const m = d.getMonth() + 1;
      const day = d.getDate();
      const dateNum = `${String(m).padStart(2, "0")}.${String(day).padStart(2, "0")}`;
      const weekdayFull = WEEKDAYS_FULL[d.getDay()];
      const weekdayShort = WEEKDAYS_SHORT[d.getDay()];

      const relativeTag = isToday
        ? "오늘"
        : isTomorrow
          ? "내일"
          : isThisWeek
            ? "이번 주"
            : "";

      const baseMobile = `${m}월 ${day}일 (${weekdayShort})`;
      const mobileHeader =
        isToday || isTomorrow ? `${relativeTag} · ${baseMobile}` : baseMobile;

      group = {
        key,
        dateNum,
        weekdayFull,
        relativeTag,
        mobileHeader,
        isToday,
        items: [],
      };
      map.set(key, group);
    }
    group.items.push(s);
  }

  return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
}

function TimelineSessionCard({
  session,
  host,
  confirmedCount,
  spotsLeft,
  nowMs,
}: {
  session: SessionItem;
  host?: HostProfile;
  confirmedCount: number;
  spotsLeft: number;
  nowMs: number;
}) {
  const sport = SPORT_META_CONFIG[session.sportCategory] ?? {
    shortLabel: "웰니스",
    tag: "WELLNESS",
  };
  const effectiveStart = getEffectiveSessionStart(session, nowMs);
  const timeLabel = formatTimeOnly(effectiveStart);
  const priceLabel = formatPriceLabel(session.pricingType, session.priceKrw);
  const isUrgent = spotsLeft > 0 && spotsLeft <= 4;
  const isFull = spotsLeft <= 0;

  return (
    <Link
      href={`/s/${encodeURIComponent(session.slug)}`}
      className="group flex items-start justify-between gap-3.5 rounded-[10px] border border-[#E6E3DC] bg-white p-3.5 transition-colors hover:border-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] sm:gap-5 sm:p-4"
    >
      {/* Left Info */}
      <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch space-y-2">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-[12px] tabular-nums">
            <span className="font-grotesk font-bold text-[#0E0F10]">{timeLabel}</span>
            <span className="rounded-[5px] bg-[#F1EFEA] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#5A5D62]">
              {sport.shortLabel}
            </span>
            {session.region && (
              <span className="truncate font-mono text-[11px] text-[#8E9298]">
                {session.region}
              </span>
            )}
          </div>

          <h3 className="line-clamp-2 font-display text-[15.5px] font-extrabold leading-snug tracking-[-0.025em] text-[#0E0F10] break-keep transition-colors group-hover:text-[#E8451E] sm:text-[17.5px]">
            {session.title}
          </h3>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] text-[#5A5D62]">
            <span className="truncate font-medium">
              {host ? host.name : "Back to Raw 호스트"}
            </span>
            <span className="text-[#D8D4CA]" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex min-w-0 items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0 text-[#8E9298]" />
              <span className="truncate">{session.locationName}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1 text-[12px] tabular-nums sm:text-[12.5px]">
          <span className="font-grotesk font-bold text-[#0E0F10]">{priceLabel}</span>
          <span className="text-[#D8D4CA]" aria-hidden="true">
            ·
          </span>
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

      {/* Right Strictly 4:3 Sticker-Free Thumbnail */}
      <div className="h-[78px] w-[104px] shrink-0 overflow-hidden rounded-[8px] border border-[#E6E3DC] bg-[#F1EFEA] sm:h-auto sm:w-[168px] sm:aspect-[4/3]">
        <img
          src={session.posterUrl || "/posters/run-club.jpg"}
          alt={session.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
        />
      </div>
    </Link>
  );
}

function ExploreContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const { hydrated, loadingLive, sessions, getHostById, getSessionCounts } = useApp();

  const [provinceId, setProvinceId] = useState<string>("all");
  const [spectrum, setSpectrum] = useState<"all" | WellnessSpectrum>("all");
  const [query, setQuery] = useState(initialQuery);
  const [nowMs] = useState(() => Date.now());

  const selectedProvince = NATIONWIDE_PROVINCES.find((p) => p.id === provinceId);

  const { upcomingGroups, pastSessions, totalCount } = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = sessions.filter((s) => {
      if (s.status !== "open") return false;
      if (s.visibility === "members_only") return false;
      if (s.isPublicExplore === false) return false;
      if (!matchesProvince(s.region, s.locationName, provinceId)) return false;
      if (spectrum !== "all" && getSpectrumForCategory(s.sportCategory) !== spectrum) {
        return false;
      }
      if (q) {
        const host = getHostById(s.hostId);
        const sport = SPORT_META_CONFIG[s.sportCategory]?.label ?? "";
        const hay = `${s.title} ${s.subtitle} ${s.region} ${s.locationName} ${sport} ${
          host?.name ?? ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const upcoming = list
      .filter((s) => !isPastSingleSession(s, nowMs))
      .sort((a, b) =>
        getEffectiveSessionStart(a, nowMs).localeCompare(
          getEffectiveSessionStart(b, nowMs)
        )
      );
    const past = list
      .filter((s) => isPastSingleSession(s, nowMs))
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));

    return {
      upcomingGroups: groupSessionsByDate(upcoming, nowMs),
      pastSessions: past,
      totalCount: upcoming.length + past.length,
    };
  }, [sessions, provinceId, spectrum, query, getHostById, nowMs]);

  const showSkeleton = !hydrated || (loadingLive && sessions.length === 0);

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6 sm:py-12">
      {/* Slim Header */}
      <div className="flex items-center justify-between gap-4 border-b border-[#E6E3DC] pb-5">
        <h1 className="font-display text-[26px] font-extrabold tracking-[-0.035em] text-[#0E0F10] sm:text-[32px]">
          전국 웰니스 캘린더
        </h1>

        <Link
          href="/new"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] bg-[#0B0C0B] px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
        >
          <Plus className="h-3.5 w-3.5" />
          세션 만들기
        </Link>
      </div>

      {/* Slim Filter Bar */}
      <div className="mt-5 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSpectrum("all")}
              className={`min-h-[38px] shrink-0 rounded-[8px] border px-3.5 text-[12.5px] font-semibold transition-colors ${
                spectrum === "all"
                  ? "border-[#0B0C0B] bg-[#0B0C0B] text-white"
                  : "border-[#D8D4CA] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
              }`}
            >
              전체
            </button>
            {WELLNESS_SPECTRUMS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                data-testid={`explore-spectrum-${sp.id}`}
                onClick={() => setSpectrum(sp.id)}
                className={`min-h-[38px] shrink-0 rounded-[8px] border px-3.5 text-[12.5px] font-semibold transition-colors ${
                  spectrum === sp.id
                    ? "border-[#0B0C0B] bg-[#0B0C0B] text-white"
                    : "border-[#D8D4CA] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E9298]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="지역 · 종목 · 호스트"
              className="h-10 w-full rounded-[8px] border border-[#D8D4CA] bg-white pl-9 pr-8 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="검색어 지우기"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E9298] hover:text-[#0E0F10]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Nationwide Province Rail */}
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-1">
          {NATIONWIDE_PROVINCES.map((prov) => (
            <button
              key={prov.id}
              type="button"
              data-testid={`explore-province-${prov.id}`}
              onClick={() => setProvinceId(prov.id)}
              className={`min-h-[36px] shrink-0 rounded-[8px] border px-3 text-[12px] font-semibold transition-colors ${
                provinceId === prov.id
                  ? "border-[#0E0F10] bg-[#F1EFEA] text-[#0E0F10]"
                  : "border-transparent bg-transparent text-[#5A5D62] hover:border-[#E6E3DC] hover:text-[#0E0F10]"
              }`}
            >
              {prov.label}
            </button>
          ))}
        </div>
      </div>

      {/* Count Row */}
      <div className="mt-4 flex items-center justify-between border-t border-[#E6E3DC] pt-4 text-[12.5px] text-[#5A5D62]">
        <span className="tabular-nums">
          {showSkeleton ? (
            "불러오는 중"
          ) : (
            <>
              <strong className="font-bold text-[#0E0F10]">{totalCount}</strong>개
              {provinceId !== "all" && selectedProvince ? ` · ${selectedProvince.label}` : ""}
            </>
          )}
        </span>
        {(provinceId !== "all" || spectrum !== "all" || query) && (
          <button
            type="button"
            onClick={() => {
              setProvinceId("all");
              setSpectrum("all");
              setQuery("");
            }}
            className="text-[12px] font-semibold text-[#0E0F10] underline underline-offset-4 hover:text-[#E8451E]"
          >
            초기화
          </button>
        )}
      </div>

      {/* LUMA-STYLE DATE TIMELINE */}
      {showSkeleton ? (
        <div className="mt-8 space-y-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-3 md:flex-row md:gap-8 animate-pulse">
              <div className="h-6 w-36 rounded bg-[#F1EFEA]" />
              <div className="h-28 flex-1 rounded-[10px] bg-[#F1EFEA]" />
            </div>
          ))}
        </div>
      ) : totalCount === 0 ? (
        <div
          data-testid="explore-empty-cta"
          className="mt-8 rounded-[12px] border border-[#E6E3DC] bg-white px-6 py-14 text-center"
        >
          <p className="font-display text-[17px] font-extrabold text-[#0E0F10] break-keep">
            {provinceId !== "all" && selectedProvince
              ? `${selectedProvince.label} 첫 세션 열기`
              : "조건에 맞는 세션이 없습니다"}
          </p>
          <Link
            href="/new"
            className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-[8px] bg-[#0B0C0B] px-5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
          >
            {provinceId !== "all" && selectedProvince
              ? `${selectedProvince.label} 첫 세션 열기`
              : "세션 만들기"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div data-testid="explore-timeline" className="mt-8 space-y-12">
          {/* Upcoming Date Groups */}
          {upcomingGroups.length > 0 && (
            <div className="space-y-8 md:space-y-0">
              {upcomingGroups.map((group, groupIndex) => (
                <section
                  key={group.key}
                  className={`flex flex-col gap-3 md:flex-row md:gap-0 ${
                    groupIndex > 0 ? "md:pt-8" : ""
                  }`}
                >
                  {/* Desktop Sticky Left Date Rail */}
                  <div className="hidden md:block md:w-44 md:shrink-0 md:pr-6">
                    <div className="sticky top-20 space-y-0.5">
                      <p className="font-grotesk text-[22px] font-extrabold leading-none tracking-[-0.03em] tabular-nums text-[#0E0F10]">
                        {group.dateNum}
                      </p>
                      <p className="text-[12.5px] font-semibold text-[#5A5D62]">
                        {group.weekdayFull}
                        {group.relativeTag && (
                          <span
                            className={
                              group.isToday
                                ? " font-bold text-[#E8451E]"
                                : " text-[#8E9298]"
                            }
                          >
                            {" "}
                            · {group.relativeTag}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Mobile Date Group Header */}
                  <div className="flex items-center gap-2 md:hidden">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        group.isToday ? "bg-[#E8451E]" : "bg-[#0E0F10]"
                      }`}
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-[15px] font-extrabold tracking-[-0.02em] text-[#0E0F10] tabular-nums">
                      {group.mobileHeader}
                    </h2>
                  </div>

                  {/* Right Cards Column with Vertical Timeline Hairline on md+ */}
                  <div className="relative flex-1 space-y-3 md:border-l md:border-[#E6E3DC] md:pb-2 md:pl-7">
                    <span
                      aria-hidden="true"
                      className={`hidden md:block absolute -left-[5px] top-1.5 h-[9px] w-[9px] rounded-full ring-4 ring-[#FAF9F7] ${
                        group.isToday ? "bg-[#E8451E]" : "bg-[#0E0F10]"
                      }`}
                    />
                    {group.items.map((session) => {
                      const host = getHostById(session.hostId);
                      const counts = getSessionCounts(session.id);
                      return (
                        <TimelineSessionCard
                          key={session.id}
                          session={session}
                          host={host}
                          confirmedCount={counts.confirmed}
                          spotsLeft={counts.spotsLeft}
                          nowMs={nowMs}
                        />
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* Past Sessions (Separated cleanly at bottom) */}
          {pastSessions.length > 0 && (
            <section className="border-t border-[#E6E3DC] pt-8">
              <h2 className="mb-4 font-display text-[17px] font-extrabold tracking-[-0.02em] text-[#5A5D62]">
                지난 세션{" "}
                <span className="font-grotesk text-[14px] font-semibold tabular-nums text-[#8E9298]">
                  {pastSessions.length}
                </span>
              </h2>
              <div className="divide-y divide-[#E6E3DC] overflow-hidden rounded-[10px] border border-[#E6E3DC] bg-white">
                {pastSessions.map((s) => {
                  const host = getHostById(s.hostId);
                  return (
                    <Link
                      key={s.id}
                      href={`/s/${encodeURIComponent(s.slug)}`}
                      className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-[#FAF9F7]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-display text-[15px] font-bold text-[#0E0F10]">
                          {s.title}
                        </p>
                        <p className="truncate text-[12px] text-[#5A5D62]">
                          {host ? host.name : "Back to Raw 호스트"} · {s.locationName}
                          {s.region ? ` (${s.region})` : ""}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[12px] tabular-nums text-[#8E9298]">
                        {formatSessionDate(s.startsAt)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1040px] px-4 py-16 text-center text-sm text-[#8E9298]">
          불러오는 중...
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
