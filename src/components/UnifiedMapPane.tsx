"use client";

import dynamic from "next/dynamic";
import type { UnifiedMapPaneProps } from "./UnifiedMapPaneInner";

const UnifiedMapPaneInner = dynamic(() => import("./UnifiedMapPaneInner"), {
  ssr: false,
  loading: () => (
    <div className="h-[calc(100vh-100px)] min-h-[460px] w-full animate-pulse rounded-[22px] border border-black/[0.06] bg-black/[0.04]" />
  ),
});

export function UnifiedMapPane(props: UnifiedMapPaneProps) {
  return <UnifiedMapPaneInner {...props} />;
}
