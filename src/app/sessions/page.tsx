"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { UnifiedSessionExplorer } from "@/components/UnifiedSessionExplorer";
import {
  CORE_SPORT_CATEGORIES,
  PILLAR_CONFIG,
  REGION_GROUPS,
  ScheduleType,
  SessionPillar,
  SportCategory,
} from "@/lib/types";

function AllSessionsContent() {
  const searchParams = useSearchParams();
  const qp = searchParams.get("pillar");
  const qs = searchParams.get("schedule");
  const qr = searchParams.get("region");
  const qsp = searchParams.get("sport");

  const initialPillar: "all" | SessionPillar =
    qp === "event" || qp === "class" || qp === "crew" ? qp : "all";
  const initialSchedule: "all" | ScheduleType =
    qs === "short" || qs === "regular" ? qs : "all";
  const initialRegion =
    qr && REGION_GROUPS.some((r) => r.id === qr) ? qr : "all";
  const initialSport: "all" | SportCategory =
    qsp && CORE_SPORT_CATEGORIES.includes(qsp as SportCategory)
      ? (qsp as SportCategory)
      : "all";

  const activePillarCfg =
    initialPillar !== "all" ? PILLAR_CONFIG[initialPillar] : null;
  const filterKey = `${initialPillar}|${initialSchedule}|${initialRegion}|${initialSport}`;

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:px-6 space-y-5">
      <div>
        <h1 className="font-display text-[24px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#111315]">
          {activePillarCfg ? activePillarCfg.fullLabel : "세션 탐색"}
        </h1>
        <p className="mt-1 text-[13px] text-[#5C6066]">
          서울 핵심 거점의 러닝 · 트레일·하이킹 · HYROX · 요가·리커버리 세션을 날짜와 지도로 한 번에 찾아보세요.
        </p>
      </div>

      <UnifiedSessionExplorer
        key={filterKey}
        initialPillar={initialPillar}
        initialSchedule={initialSchedule}
        initialRegion={initialRegion}
        initialSport={initialSport}
      />
    </div>
  );
}

export default function AllSessionsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1160px] px-4 pt-12 sm:px-6">
          <div className="h-14 animate-pulse rounded-2xl bg-black/[0.04]" />
        </div>
      }
    >
      <AllSessionsContent />
    </Suspense>
  );
}
