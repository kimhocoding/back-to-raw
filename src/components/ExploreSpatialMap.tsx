"use client";

import dynamic from "next/dynamic";
import type { ExploreSpatialMapProps } from "./ExploreSpatialMapInner";

export type { ExploreSpatialMapProps, MapBounds } from "./ExploreSpatialMapInner";

const ExploreSpatialMapInner = dynamic<ExploreSpatialMapProps>(
  () => import("./ExploreSpatialMapInner"),
  {
    ssr: false,
    loading: () => (
      <div
        data-testid="explore-spatial-map"
        className="h-[196px] w-full animate-pulse rounded-[18px] border border-[#121F18]/[0.08] bg-[#EEF4F0] sm:h-[224px] sm:rounded-[22px]"
      />
    ),
  }
);

export function ExploreSpatialMap(props: ExploreSpatialMapProps) {
  return <ExploreSpatialMapInner {...props} />;
}
