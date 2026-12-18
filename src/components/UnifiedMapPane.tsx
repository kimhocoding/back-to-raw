"use client";

import dynamic from "next/dynamic";
import type { UnifiedMapPaneProps } from "./UnifiedMapPaneInner";

const UnifiedMapPaneInner = dynamic(() => import("./UnifiedMapPaneInner"), {
  ssr: false,
  loading: () => (
    <div className="raw-radar-grid flex h-[min(560px,calc(100vh-140px))] min-h-[440px] w-full items-center justify-center rounded-[24px] border border-black/[0.08]">
      <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/90 px-3.5 py-1.5 shadow-sm backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-[#C8FF00] ring-2 ring-[#111315]/25 motion-safe:animate-pulse" />
        <span
          translate="no"
          className="font-grotesk text-[11px] font-bold tracking-[0.08em] text-[#111315]"
        >
          SEOUL MAP LOADING…
        </span>
      </div>
    </div>
  ),
});

export function UnifiedMapPane(props: UnifiedMapPaneProps) {
  return <UnifiedMapPaneInner {...props} />;
}
