"use client";

import { useSyncExternalStore } from "react";
import {
  isPgEnabledByEnv,
  isPgFeatureEnabled,
  isPgReviewQueryActive,
} from "./payments";

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener("storage", callback);
  };
}

function getReviewSnapshot(): boolean {
  return isPgReviewQueryActive();
}

function getServerReviewSnapshot(): boolean {
  return false;
}

export function usePgStatus(): {
  pgActive: boolean;
  pgReviewBypass: boolean;
  pgEnabledByEnv: boolean;
} {
  const pgEnabledByEnv = isPgEnabledByEnv();
  const pgReviewBypass = useSyncExternalStore(
    subscribe,
    getReviewSnapshot,
    getServerReviewSnapshot
  );
  return {
    pgActive: isPgFeatureEnabled(pgReviewBypass),
    pgReviewBypass,
    pgEnabledByEnv,
  };
}
