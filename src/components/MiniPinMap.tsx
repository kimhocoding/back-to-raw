"use client";

import dynamic from "next/dynamic";
import type { MiniPinMapProps } from "./MiniPinMapInner";

const MiniPinMapInner = dynamic(() => import("./MiniPinMapInner"), {
  ssr: false,
  loading: () => (
    <div className="h-[240px] w-full animate-pulse rounded-[20px] border border-[#121F18]/[0.08] bg-[#EEF4F0]/60 sm:h-[270px]" />
  ),
});

export function MiniPinMap(props: MiniPinMapProps) {
  return <MiniPinMapInner {...props} />;
}
