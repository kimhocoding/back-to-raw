"use client";

import dynamic from "next/dynamic";
import type { SessionMapExplorerProps } from "./SessionMapExplorerInner";

const SessionMapExplorerInner = dynamic(
  () => import("./SessionMapExplorerInner"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[60vh] min-h-[420px] w-full animate-pulse rounded-[22px] border border-black/[0.06] bg-black/[0.04]" />
    ),
  }
);

export function SessionMapExplorer(props: SessionMapExplorerProps) {
  return <SessionMapExplorerInner {...props} />;
}
