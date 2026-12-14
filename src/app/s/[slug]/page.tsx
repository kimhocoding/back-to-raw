import type { Metadata } from "next";
import { Suspense } from "react";
import { SEED_HOSTS, SEED_SESSIONS } from "@/lib/seed";
import { formatSessionDate } from "@/lib/format";
import { SessionDetailClient } from "@/components/SessionDetailClient";
import { createServerSupabaseClient } from "@/lib/supabase/server";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  let title = "";
  let subtitle = "";
  let sportCategory = "RUNNING";
  let startsAt = "";
  let region = "";
  let locationName = "";
  let hostName = "";

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data } = await supabase
      .from("sessions")
      .select("title, subtitle, sport_category, starts_at, region, location_name, hosts(name)")
      .eq("slug", slug)
      .maybeSingle();

    if (data) {
      title = data.title;
      subtitle = data.subtitle ?? "";
      sportCategory = String(data.sport_category ?? "RUNNING").toUpperCase();
      startsAt = data.starts_at;
      region = data.region;
      locationName = data.location_name;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const h = data.hosts as any;
      hostName = Array.isArray(h) ? h[0]?.name ?? "" : h?.name ?? "";
    }
  }

  if (!title) {
    const seed = SEED_SESSIONS.find((s) => s.slug === slug);
    if (!seed) {
      return { title: "세션 상세 — Back to Raw" };
    }
    const seedHost = SEED_HOSTS.find((h) => h.id === seed.hostId);
    title = seed.title;
    subtitle = seed.subtitle;
    sportCategory = seed.sportCategory.toUpperCase();
    startsAt = seed.startsAt;
    region = seed.region;
    locationName = seed.locationName;
    hostName = seedHost?.name ?? "";
  }

  const ogUrl = `/api/og?title=${encodeURIComponent(title)}&subtitle=${encodeURIComponent(
    subtitle
  )}&badge=${encodeURIComponent(sportCategory)}&meta=${encodeURIComponent(
    `${formatSessionDate(startsAt)} · ${region} · ${hostName}`
  )}`;

  return {
    title: `${title} — Back to Raw`,
    description: subtitle,
    openGraph: {
      title,
      description: `${formatSessionDate(startsAt)} · ${locationName}`,
      images: [ogUrl],
    },
  };
}

export default async function SessionDetailPage({ params }: PageProps) {
  const { slug } = await params;
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-[#696D73]">
          세션 정보를 불러오는 중...
        </div>
      }
    >
      <SessionDetailClient slug={slug} />
    </Suspense>
  );
}
