"use client";

import dynamic from "next/dynamic";
import type { UnifiedMapPaneProps } from "./UnifiedMapPaneInner";

const UnifiedMapPaneInner = dynamic(() => import("./UnifiedMapPaneInner"), {
  ssr: false,
  loading: () => (
    <div className="h-[min(560px,calc(100vh-140px))] min-h-[440px] w-full animate-pulse rounded-[24px] border border-black/[0.06] bg-black/[0.04]" />
  ),
});

export function UnifiedMapPane(props: UnifiedMapPaneProps) {
  return <UnifiedMapPaneInner {...props} />;
}
