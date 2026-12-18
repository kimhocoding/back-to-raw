"use client";

import dynamic from "next/dynamic";
import type { UnifiedMapPaneProps } from "./UnifiedMapPaneInner";

const UnifiedMapPaneInner = dynamic(() => import("./UnifiedMapPaneInner"), {
  ssr: false,
  loading: () => (
    <div className="h-[min(560px,calc(100vh-140px))] min-h-[440px] w-full rounded-[8px] border border-[#DCDAD3] bg-[#F2F1EC]" />
  ),
});

export function UnifiedMapPane(props: UnifiedMapPaneProps) {
  return <UnifiedMapPaneInner {...props} />;
}
