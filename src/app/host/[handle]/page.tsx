import type { Metadata } from "next";
import { SEED_HOSTS } from "@/lib/seed";
import { HostLinkInBioClient } from "@/components/HostLinkInBioClient";
import { createServerSupabaseClient } from "@/lib/supabase/server";

interface PageProps {
  params: Promise<{ handle: string }>;
}

interface HostSeoData {
  handle: string;
  name: string;
  tagline: string;
  bio: string;
  coverUrl: string;
  instagramHandle: string;
  homeRegion: string;
  totalSessionsHosted: number;
  avgAttendanceRate: number;
}

function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://backtoraw.kr").replace(
    /\/+$/,
    ""
  );
}

async function loadHostSeoData(handle: string): Promise<HostSeoData | null> {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data } = await supabase
      .from("hosts")
      .select(
        "handle, name, tagline, bio, cover_url, instagram_handle, home_region, total_sessions_hosted, avg_attendance_rate"
      )
      .ilike("handle", handle)
      .maybeSingle();

    if (data) {
      return {
        handle: data.handle,
        name: data.name,
        tagline: data.tagline ?? "",
        bio: data.bio ?? "",
        coverUrl: data.cover_url ?? "/posters/run-club.jpg",
        instagramHandle: data.instagram_handle ?? "",
        homeRegion: data.home_region ?? "",
        totalSessionsHosted: Number(data.total_sessions_hosted ?? 0),
        avgAttendanceRate: Number(data.avg_attendance_rate ?? 100),
      };
    }
  }

  const seed = SEED_HOSTS.find(
    (h) => h.handle.toLowerCase() === handle.toLowerCase()
  );
  if (!seed) return null;
  return {
    handle: seed.handle,
    name: seed.name,
    tagline: seed.tagline,
    bio: seed.bio,
    coverUrl: seed.coverUrl,
    instagramHandle: seed.instagramHandle,
    homeRegion: seed.homeRegion,
    totalSessionsHosted: seed.totalSessionsHosted,
    avgAttendanceRate: seed.avgAttendanceRate,
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { handle } = await params;
  const host = await loadHostSeoData(handle);
  const canonicalHandle = host?.handle ?? handle;
  const title = host?.name
    ? `${host.name} (@${canonicalHandle})`
    : `@${canonicalHandle}`;
  const subtitle =
    host?.tagline ||
    host?.bio ||
    "Back to Raw 서울 러닝·트레일·하이록스·리커버리 공식 크루 & 호스트";
  const ogUrl = `/api/og?title=${encodeURIComponent(
    host?.name || `@${canonicalHandle}`
  )}&subtitle=${encodeURIComponent(subtitle)}&badge=CREW+%26+HOST&meta=${encodeURIComponent(
    `/@${canonicalHandle} · 누적 세션 ${host?.totalSessionsHosted ?? 0}회 · 출석률 ${host?.avgAttendanceRate ?? 100}%`
  )}`;

  return {
    title,
    description: subtitle,
    alternates: {
      canonical: `/@${canonicalHandle}`,
    },
    openGraph: {
      type: "profile",
      locale: "ko_KR",
      siteName: "Back to Raw",
      title: `${title} | Back to Raw`,
      description: subtitle,
      url: `${getSiteUrl()}/@${canonicalHandle}`,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Back to Raw`,
      description: subtitle,
      images: [ogUrl],
    },
  };
}

export default async function HostPage({ params }: PageProps) {
  const { handle } = await params;
  const host = await loadHostSeoData(handle);
  const siteUrl = getSiteUrl();

  const sportsOrgJsonLd = host
    ? {
        "@context": "https://schema.org",
        "@type": "SportsOrganization",
        name: host.name,
        url: `${siteUrl}/@${host.handle}`,
        description: host.tagline || host.bio,
        image: host.coverUrl.startsWith("http")
          ? host.coverUrl
          : `${siteUrl}${host.coverUrl.startsWith("/") ? "" : "/"}${host.coverUrl}`,
        ...(host.instagramHandle
          ? {
              sameAs: [
                `https://instagram.com/${host.instagramHandle.replace(/^@+/, "")}`,
              ],
            }
          : {}),
        ...(host.homeRegion ? { areaServed: host.homeRegion } : {}),
      }
    : null;

  return (
    <>
      {sportsOrgJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(sportsOrgJsonLd),
          }}
        />
      )}
      <HostLinkInBioClient handle={handle} />
    </>
  );
}
