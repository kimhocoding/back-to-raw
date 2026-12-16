"use client";

import dynamic from "next/dynamic";
import type { PinPickerMapProps } from "./PinPickerMapInner";

const PinPickerMapInner = dynamic(() => import("./PinPickerMapInner"), {
  ssr: false,
  loading: () => (
    <div className="h-[210px] w-full animate-pulse rounded-2xl border border-black/[0.06] bg-black/[0.04]" />
  ),
});

export function PinPickerMap(props: PinPickerMapProps) {
  return <PinPickerMapInner {...props} />;
}
