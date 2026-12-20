import type { Metadata } from "next";
import { Suspense } from "react";
import { SEED_HOSTS, SEED_SESSIONS } from "@/lib/seed";
import {
  formatSessionDate,
  getEffectiveSessionStart,
  safeDecodeSlug,
} from "@/lib/format";
import { SessionDetailClient } from "@/components/SessionDetailClient";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  SPORT_META_CONFIG,
  ScheduleType,
  SportCategory,
  TicketTier,
} from "@/lib/types";

interface PageProps {
  params: Promise<{ slug: string }>;
}

interface SessionSeoData {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  posterUrl: string;
  sportCategory: SportCategory;
  startsAt: string;
  scheduleType: ScheduleType;
  nextOccurrenceAt?: string | null;
  durationMin: number;
  region: string;
  locationName: string;
  lat?: number | null;
  lng?: number | null;
  pricingType: string;
  priceKrw: number;
  ticketTiers: TicketTier[];
  status: string;
  hostName: string;
  hostHandle: string;
}

function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://backtoraw.kr").replace(
    /\/+$/,
    ""
  );
}

async function loadSessionSeoData(rawSlug: string): Promise<SessionSeoData | null> {
  const decodedSlug = safeDecodeSlug(rawSlug);
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data } = await supabase
      .from("sessions")
      .select(
        "slug, title, subtitle, description, poster_url, sport_category, starts_at, schedule_type, next_occurrence_at, duration_min, region, location_name, lat, lng, pricing_type, price_krw, ticket_tiers, status, hosts(name, handle)"
      )
      .eq("slug", decodedSlug)
      .maybeSingle();

    if (data) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const h = data.hosts as any;
      const hostObj = Array.isArray(h) ? h[0] : h;
      return {
        slug: data.slug,
        title: data.title,
        subtitle: data.subtitle ?? "",
        description: data.description ?? "",
        posterUrl: data.poster_url ?? "/posters/run-club.jpg",
        sportCategory: (data.sport_category ?? "running") as SportCategory,
        startsAt: data.starts_at,
        scheduleType: (data.schedule_type ?? "short") as ScheduleType,
        nextOccurrenceAt: data.next_occurrence_at ?? null,
        durationMin: Number(data.duration_min ?? 90),
        region: data.region ?? "서울",
        locationName: data.location_name ?? "",
        lat: data.lat !== null && data.lat !== undefined ? Number(data.lat) : null,
        lng: data.lng !== null && data.lng !== undefined ? Number(data.lng) : null,
        pricingType: data.pricing_type ?? "free",
        priceKrw: Number(data.price_krw ?? 0),
        ticketTiers: Array.isArray(data.ticket_tiers)
          ? (data.ticket_tiers as TicketTier[])
          : [],
        status: data.status ?? "open",
        hostName: hostObj?.name ?? "Back to Raw 호스트",
        hostHandle: hostObj?.handle ?? "",
      };
    }
  }

  const seed = SEED_SESSIONS.find((s) => safeDecodeSlug(s.slug) === decodedSlug);
  if (!seed) return null;
  const seedHost = SEED_HOSTS.find((h) => h.id === seed.hostId);
  return {
    slug: seed.slug,
    title: seed.title,
    subtitle: seed.subtitle,
    description: seed.description,
    posterUrl: seed.posterUrl,
    sportCategory: seed.sportCategory,
    startsAt: seed.startsAt,
    scheduleType: seed.scheduleType,
    nextOccurrenceAt: seed.nextOccurrenceAt ?? null,
    durationMin: seed.durationMin,
    region: seed.region,
    locationName: seed.locationName,
    lat: seed.lat ?? null,
    lng: seed.lng ?? null,
    pricingType: seed.pricingType,
    priceKrw: seed.priceKrw,
    ticketTiers: seed.ticketTiers ?? [],
    status: seed.status,
    hostName: seedHost?.name ?? "Back to Raw 호스트",
    hostHandle: seedHost?.handle ?? "",
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = safeDecodeSlug(slug);
  const encodedSlug = encodeURIComponent(decodedSlug);
  const data = await loadSessionSeoData(decodedSlug);

  if (!data) {
    return {
      title: "세션 상세",
      alternates: { canonical: `/s/${encodedSlug}` },
    };
  }

  const effectiveStart = getEffectiveSessionStart({
    scheduleType: data.scheduleType,
    startsAt: data.startsAt,
    nextOccurrenceAt: data.nextOccurrenceAt,
  });
  const dateLabel = formatSessionDate(effectiveStart);
  const sportLabel =
    SPORT_META_CONFIG[data.sportCategory]?.label ?? data.sportCategory.toUpperCase();
  const richDescription = `${dateLabel} · ${data.locationName}(${data.region}) · ${sportLabel} · ${data.hostName}${
    data.subtitle ? ` — ${data.subtitle}` : ""
  }`;
  const ogUrl = `/api/og?title=${encodeURIComponent(data.title)}&subtitle=${encodeURIComponent(
    data.subtitle
  )}&badge=${encodeURIComponent(data.sportCategory.toUpperCase())}&meta=${encodeURIComponent(
    `${dateLabel} · ${data.region} · ${data.hostName}`
  )}`;

  return {
    title: data.title,
    description: richDescription,
    alternates: {
      canonical: `/s/${encodedSlug}`,
    },
    openGraph: {
      type: "website",
      locale: "ko_KR",
      siteName: "Back to Raw",
      title: `${data.title} | Back to Raw`,
      description: richDescription,
      url: `${getSiteUrl()}/s/${encodedSlug}`,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: data.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${data.title} | Back to Raw`,
      description: richDescription,
      images: [ogUrl],
    },
  };
}

export default async function SessionDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const decodedSlug = safeDecodeSlug(slug);
  const encodedSlug = encodeURIComponent(decodedSlug);
  const seo = await loadSessionSeoData(decodedSlug);
  const siteUrl = getSiteUrl();

  let sportsEventJsonLd: Record<string, unknown> | null = null;
  if (seo) {
    const startIso = getEffectiveSessionStart({
      scheduleType: seo.scheduleType,
      startsAt: seo.startsAt,
      nextOccurrenceAt: seo.nextOccurrenceAt,
    });
    const endIso = new Date(
      new Date(startIso).getTime() + seo.durationMin * 60 * 1000
    ).toISOString();
    const minOfferPrice =
      seo.pricingType === "paid" && seo.ticketTiers.length > 0
        ? Math.min(...seo.ticketTiers.map((t) => Number(t.priceKrw) || 0))
        : seo.pricingType === "paid" || seo.pricingType === "deposit"
          ? seo.priceKrw
          : 0;
    const absolutePoster = seo.posterUrl.startsWith("http")
      ? seo.posterUrl
      : `${siteUrl}${seo.posterUrl.startsWith("/") ? "" : "/"}${seo.posterUrl}`;
    const canonicalSessionUrl = `${siteUrl}/s/${encodeURIComponent(seo.slug)}`;

    sportsEventJsonLd = {
      "@context": "https://schema.org",
      "@type": "SportsEvent",
      name: seo.title,
      description: seo.subtitle || seo.description,
      startDate: startIso,
      endDate: endIso,
      eventStatus:
        seo.status === "cancelled"
          ? "https://schema.org/EventCancelled"
          : "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      image: [absolutePoster],
      url: canonicalSessionUrl || `${siteUrl}/s/${encodedSlug}`,
      location: {
        "@type": "Place",
        name: seo.locationName,
        address: {
          "@type": "PostalAddress",
          addressLocality: seo.region,
          addressCountry: "KR",
        },
        ...(typeof seo.lat === "number" && typeof seo.lng === "number"
          ? {
              geo: {
                "@type": "GeoCoordinates",
                latitude: seo.lat,
                longitude: seo.lng,
              },
            }
          : {}),
      },
      organizer: {
        "@type": "SportsOrganization",
        name: seo.hostName,
        ...(seo.hostHandle
          ? { url: `${siteUrl}/@${encodeURIComponent(seo.hostHandle)}` }
          : {}),
      },
      offers: {
        "@type": "Offer",
        price: minOfferPrice,
        priceCurrency: "KRW",
        availability:
          seo.status === "open"
            ? "https://schema.org/InStock"
            : "https://schema.org/SoldOut",
        url: canonicalSessionUrl || `${siteUrl}/s/${encodedSlug}`,
      },
    };
  }

  return (
    <>
      {sportsEventJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(sportsEventJsonLd),
          }}
        />
      )}
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-[#696D73]">
            세션 정보를 불러오는 중...
          </div>
        }
      >
        <SessionDetailClient slug={decodedSlug} />
      </Suspense>
    </>
  );
}
