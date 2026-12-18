"use client";

import dynamic from "next/dynamic";
import type { MiniPinMapProps } from "./MiniPinMapInner";

const MiniPinMapInner = dynamic(() => import("./MiniPinMapInner"), {
  ssr: false,
  loading: () => (
    <div className="h-[156px] w-full rounded-[8px] border border-[#DCDAD3] bg-[#F2F1EC]" />
  ),
});

export function MiniPinMap(props: MiniPinMapProps) {
  return <MiniPinMapInner {...props} />;
}
