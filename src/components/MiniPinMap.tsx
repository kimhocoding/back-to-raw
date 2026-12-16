"use client";

import dynamic from "next/dynamic";
import type { MiniPinMapProps } from "./MiniPinMapInner";

const MiniPinMapInner = dynamic(() => import("./MiniPinMapInner"), {
  ssr: false,
  loading: () => (
    <div className="h-[156px] w-full animate-pulse rounded-2xl border border-black/[0.06] bg-black/[0.04]" />
  ),
});

export function MiniPinMap(props: MiniPinMapProps) {
  return <MiniPinMapInner {...props} />;
}
