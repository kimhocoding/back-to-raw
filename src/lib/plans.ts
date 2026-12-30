import type { SupabaseClient } from "@supabase/supabase-js";

export type HostPlanTier = "free" | "plus" | "pro";

export interface PlanAlimtalkConfig {
  label: string;
  scope: "monthly" | "session";
  limit: number;
  scopeLabel: string;
}

export const PLAN_ALIMTALK_QUOTAS: Record<HostPlanTier, PlanAlimtalkConfig> = {
  free: {
    label: "Free",
    scope: "monthly",
    limit: 50,
    scopeLabel: "이번 달",
  },
  plus: {
    label: "Plus",
    scope: "session",
    limit: 150,
    scopeLabel: "이 세션",
  },
  pro: {
    label: "Pro",
    scope: "monthly",
    limit: 1000,
    scopeLabel: "이번 달",
  },
};

/**
 * Beta launch switch:
 * Keep `true` during beta so all hosts can experience Plus/Pro features freely.
 * Flip to `false` after PG approval to enforce per-plan feature entitlements immediately.
 */
export const BETA_UNLOCK_ALL_FEATURES = true;

export type PlanFeatureKey =
  | "unlimitedSessions"
  | "embossedCovers"
  | "memberInviteAutoEnroll"
  | "barcodeCheckin"
  | "photoAlbumAndReview"
  | "autoAlimtalk5"
  | "directHostNotice"
  | "postSessionRecap"
  | "scheduledAlimtalk"
  | "cohostInvite"
  | "staffCheckinLink"
  | "sessionReportExport"
  | "pastAttendeeReinvite"
  | "brandCollabPriority";

const FREE_PLAN_FEATURES: readonly PlanFeatureKey[] = [
  "unlimitedSessions",
  "embossedCovers",
  "memberInviteAutoEnroll",
  "barcodeCheckin",
  "photoAlbumAndReview",
  "autoAlimtalk5",
  "directHostNotice",
  "postSessionRecap",
];

const PLUS_PLAN_FEATURES: readonly PlanFeatureKey[] = [
  ...FREE_PLAN_FEATURES,
  "scheduledAlimtalk",
  "cohostInvite",
  "staffCheckinLink",
  "sessionReportExport",
];

const PRO_PLAN_FEATURES: readonly PlanFeatureKey[] = [
  ...PLUS_PLAN_FEATURES,
  "pastAttendeeReinvite",
  "brandCollabPriority",
];

export const PLAN_FEATURES: Record<HostPlanTier, readonly PlanFeatureKey[]> = {
  free: FREE_PLAN_FEATURES,
  plus: PLUS_PLAN_FEATURES,
  pro: PRO_PLAN_FEATURES,
};

export function hasPlanFeature(
  tier: HostPlanTier,
  feature: PlanFeatureKey
): boolean {
  if (BETA_UNLOCK_ALL_FEATURES) return true;
  return PLAN_FEATURES[tier].includes(feature);
}

export interface AlimtalkQuotaSnapshot {
  tier: HostPlanTier;
  tierLabel: string;
  scope: "monthly" | "session";
  scopeLabel: string;
  limit: number;
  used: number;
  remaining: number;
}

function normalizeTier(raw: unknown): HostPlanTier {
  const value = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (value === "pro") return "pro";
  if (value === "plus") return "plus";
  return "free";
}

/**
 * Returns the UTC ISO string for the 1st day of the current KST (UTC+9) month at 00:00:00+09:00.
 */
export function getKstMonthStartIso(now: Date = new Date()): string {
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const kstDate = new Date(kstMs);
  const year = kstDate.getUTCFullYear();
  const month = String(kstDate.getUTCMonth() + 1).padStart(2, "0");
  return new Date(`${year}-${month}-01T00:00:00+09:00`).toISOString();
}

export function buildQuotaSnapshot(
  tier: HostPlanTier,
  used: number
): AlimtalkQuotaSnapshot {
  const cfg = PLAN_ALIMTALK_QUOTAS[tier];
  const safeUsed = Math.max(0, Math.floor(used));
  return {
    tier,
    tierLabel: cfg.label,
    scope: cfg.scope,
    scopeLabel: cfg.scopeLabel,
    limit: cfg.limit,
    used: safeUsed,
    remaining: Math.max(0, cfg.limit - safeUsed),
  };
}

/**
 * Computes the effective plan tier and Alimtalk usage snapshot for a session.
 * Priority:
 *  1) host.plan_tier === 'pro' -> Pro (1,000/mo across all host sessions)
 *  2) session.plan_tier === 'plus' || host.plan_tier === 'plus' -> Plus (150/session)
 *  3) else -> Free (50/mo across all host sessions)
 */
export async function getSessionAlimtalkQuota(
  client: SupabaseClient,
  sessionId: string
): Promise<AlimtalkQuotaSnapshot> {
  try {
    const { data: sessionRow, error: sessErr } = await client
      .from("sessions")
      .select("id, host_id, plan_tier")
      .eq("id", sessionId)
      .maybeSingle();

    if (sessErr || !sessionRow) {
      return buildQuotaSnapshot("free", 0);
    }

    const sessionTier = normalizeTier(
      (sessionRow as { plan_tier?: unknown }).plan_tier
    );
    const hostId = (sessionRow as { host_id?: string | null }).host_id ?? null;

    let hostTier: HostPlanTier = "free";
    if (hostId) {
      const { data: hostRow } = await client
        .from("hosts")
        .select("id, plan_tier")
        .eq("id", hostId)
        .maybeSingle();
      if (hostRow) {
        hostTier = normalizeTier(
          (hostRow as { plan_tier?: unknown }).plan_tier
        );
      }
    }

    let effectiveTier: HostPlanTier = "free";
    if (hostTier === "pro") {
      effectiveTier = "pro";
    } else if (sessionTier === "plus" || hostTier === "plus") {
      effectiveTier = "plus";
    }

    // Plus: session-scoped count
    if (effectiveTier === "plus") {
      const { count } = await client
        .from("notification_logs")
        .select("id", { count: "exact", head: true })
        .eq("session_id", sessionId)
        .eq("channel", "alimtalk")
        .eq("status", "sent");
      return buildQuotaSnapshot("plus", count ?? 0);
    }

    // Free / Pro: monthly count across all sessions owned by this host
    const monthStartIso = getKstMonthStartIso();
    let targetSessionIds: string[] = [sessionId];

    if (hostId) {
      const { data: hostSessions } = await client
        .from("sessions")
        .select("id")
        .eq("host_id", hostId);
      const ids = (hostSessions ?? [])
        .map((row) => (row as { id?: string }).id)
        .filter((id): id is string => Boolean(id));
      if (ids.length > 0) {
        targetSessionIds = ids;
      }
    }

    const { count } = await client
      .from("notification_logs")
      .select("id", { count: "exact", head: true })
      .in("session_id", targetSessionIds)
      .eq("channel", "alimtalk")
      .eq("status", "sent")
      .gte("created_at", monthStartIso);

    return buildQuotaSnapshot(effectiveTier, count ?? 0);
  } catch (err) {
    console.error("[plans] getSessionAlimtalkQuota error:", err);
    return buildQuotaSnapshot("free", 0);
  }
}
