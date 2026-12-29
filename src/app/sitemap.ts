import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/client";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "https://backtoraw.kr";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${siteUrl}/explore`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/new`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${siteUrl}/pricing`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/partner`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${siteUrl}/terms`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${siteUrl}/privacy`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${siteUrl}/refund-policy`, changeFrequency: "monthly", priority: 0.3 },
  ];

  const { url: supabaseUrl, key: supabaseKey } = getSupabaseEnv();

  if (!supabaseUrl || !supabaseKey) {
    return staticRoutes;
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false },
    });

    const [sessionsRes, hostsRes] = await Promise.all([
      supabase
        .from("sessions")
        .select("slug, updated_at")
        .eq("status", "open")
        .eq("visibility", "public")
        .eq("is_public_explore", true)
        .gte("starts_at", new Date().toISOString())
        .limit(200),
      supabase.from("hosts").select("handle, updated_at").limit(200),
    ]);

    const sessionEntries: MetadataRoute.Sitemap = (sessionsRes.data ?? []).map(
      (s) => ({
        url: `${siteUrl}/s/${encodeURIComponent(s.slug)}`,
        lastModified: s.updated_at ? new Date(s.updated_at) : undefined,
        changeFrequency: "daily",
        priority: 0.8,
      })
    );

    const hostEntries: MetadataRoute.Sitemap = (hostsRes.data ?? []).map(
      (h) => ({
        url: `${siteUrl}/@${encodeURIComponent(h.handle)}`,
        lastModified: h.updated_at ? new Date(h.updated_at) : undefined,
        changeFrequency: "weekly",
        priority: 0.75,
      })
    );

    return [...staticRoutes, ...sessionEntries, ...hostEntries];
  } catch {
    return staticRoutes;
  }
}
