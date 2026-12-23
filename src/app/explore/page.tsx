"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Plus, Search, X } from "lucide-react";
import { useApp } from "@/lib/store";
import {
  getSpectrumForCategory,
  matchesProvince,
  NATIONWIDE_PROVINCES,
  SPORT_META_CONFIG,
  WELLNESS_SPECTRUMS,
  WellnessSpectrum,
} from "@/lib/types";
import { EditorialSessionCard } from "@/components/EditorialSessionCard";
import { getEffectiveSessionStart, isPastSingleSession } from "@/lib/format";

function ExploreContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const { sessions, getHostById, getSessionCounts } = useApp();

  const [provinceId, setProvinceId] = useState<string>("all");
  const [spectrum, setSpectrum] = useState<"all" | WellnessSpectrum>("all");
  const [query, setQuery] = useState(initialQuery);
  const [nowMs] = useState(() => Date.now());

  const selectedProvince = NATIONWIDE_PROVINCES.find((p) => p.id === provinceId);

  const filteredSessions = useMemo(() => {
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
    const recentPast = list
      .filter((s) => isPastSingleSession(s, nowMs))
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));

    return [...upcoming, ...recentPast];
  }, [sessions, provinceId, spectrum, query, getHostById, nowMs]);

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6 sm:py-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#0E0F10] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A5D62]">
            NATIONWIDE WELLNESS CALENDAR
          </p>
          <h1 className="mt-1.5 font-display text-[28px] font-extrabold tracking-[-0.035em] text-[#0E0F10] sm:text-[34px]">
            전국 웰니스 캘린더
          </h1>
          <p className="mt-1 text-[13.5px] text-[#5A5D62] break-keep">
            호스트가 공개 설정한 대한민국 전역의 움직임 · 회복 · 리추얼 세션을 한곳에서 탐색하세요.
          </p>
        </div>

        <Link
          href="/new"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
        >
          <Plus className="h-3.5 w-3.5" />
          내 세션 열기
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="mt-6 space-y-4">
        {/* Search + 3-Spectrum Row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* 3-Spectrum Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSpectrum("all")}
              className={`min-h-[38px] rounded-[6px] border px-3.5 text-[12.5px] font-semibold transition-colors ${
                spectrum === "all"
                  ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                  : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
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
                className={`min-h-[38px] rounded-[6px] border px-3.5 text-[12.5px] font-semibold transition-colors ${
                  spectrum === sp.id
                    ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                    : "border-[#DCDAD3] bg-white text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E9298]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="지역·종목·호스트 검색"
              className="h-10 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] pl-9 pr-8 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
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

        {/* Nationwide Province Filter (Scrollable on Mobile) */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
          {NATIONWIDE_PROVINCES.map((prov) => (
            <button
              key={prov.id}
              type="button"
              data-testid={`explore-province-${prov.id}`}
              onClick={() => setProvinceId(prov.id)}
              className={`min-h-[36px] shrink-0 rounded-[6px] border px-3 text-[12px] font-semibold transition-colors ${
                provinceId === prov.id
                  ? "border-[#0E0F10] bg-[#F5F4F0] text-[#0E0F10]"
                  : "border-transparent bg-transparent text-[#5A5D62] hover:border-[#E6E5E0] hover:text-[#0E0F10]"
              }`}
            >
              {prov.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-6 flex items-center justify-between border-t border-[#E6E5E0] pt-4 text-[12.5px] text-[#5A5D62]">
        <span className="tabular-nums">
          <strong className="font-bold text-[#0E0F10]">{filteredSessions.length}</strong>개의
          공개 세션
          {provinceId !== "all" && selectedProvince ? ` · ${selectedProvince.label}` : ""}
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
            필터 초기화
          </button>
        )}
      </div>

      {/* Results Grid OR Empty Region Host-Conversion CTA */}
      {filteredSessions.length === 0 ? (
        <div
          data-testid="explore-empty-cta"
          className="mt-8 rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] px-6 py-16 text-center"
        >
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#E8451E]">
            OPEN THE FIRST SESSION
          </p>
          <h2 className="mt-2 font-display text-[21px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep">
            {provinceId !== "all" && selectedProvince
              ? `${selectedProvince.label} 지역 첫 웰니스 세션을 열어보세요`
              : "조건에 맞는 공개 세션이 아직 없습니다"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
            Back to Raw는 전국 어느 도시에서나 호스트 1명부터 100% 작동합니다.
            30초 만에 초대장을 만들고 우리 동네 웰니스 커뮤니티를 시작하세요.
          </p>
          <Link
            href="/new"
            className="mt-6 inline-flex h-11 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
          >
            {provinceId !== "all" && selectedProvince
              ? `${selectedProvince.label} 첫 웰니스 세션 열기`
              : "30초 만에 세션 열기"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div
          data-testid="explore-sessions-grid"
          className="mt-6 grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredSessions.map((session) => {
            const host = getHostById(session.hostId);
            const counts = getSessionCounts(session.id);
            return (
              <EditorialSessionCard
                key={session.id}
                session={session}
                host={host}
                confirmedCount={counts.confirmed}
                spotsLeft={counts.spotsLeft}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1160px] px-4 py-16 text-center text-sm text-[#8E9298]">
          전국 웰니스 캘린더를 불러오는 중...
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
