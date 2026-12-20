import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SEED_HOSTS, SEED_SESSIONS } from "@/lib/seed";
import { formatSessionDate, getEffectiveSessionStart } from "@/lib/format";
import { PILLAR_CONFIG, SPORT_META_CONFIG, ScheduleType, SessionPillar, SportCategory } from "@/lib/types";

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

interface RssSessionItem {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  sportCategory: SportCategory;
  pillar: SessionPillar;
  scheduleType: ScheduleType;
  startsAt: string;
  nextOccurrenceAt?: string | null;
  region: string;
  locationName: string;
  hostName: string;
  createdAt: string;
}

export async function GET() {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://backtoraw.kr"
  ).replace(/\/+$/, "");

  let items: RssSessionItem[] = [];

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("sessions")
        .select(
          "slug, title, subtitle, description, sport_category, pillar, schedule_type, starts_at, next_occurrence_at, region, location_name, created_at, hosts(name)"
        )
        .eq("status", "open")
        .neq("visibility", "members_only")
        .order("created_at", { ascending: false })
        .limit(50);

      if (data && data.length > 0) {
        items = data.map((row) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const h = row.hosts as any;
          const hostName = Array.isArray(h) ? h[0]?.name ?? "" : h?.name ?? "";
          return {
            slug: row.slug,
            title: row.title,
            subtitle: row.subtitle ?? "",
            description: row.description ?? "",
            sportCategory: (row.sport_category ?? "running") as SportCategory,
            pillar: (row.pillar ?? "event") as SessionPillar,
            scheduleType: (row.schedule_type ?? "short") as ScheduleType,
            startsAt: row.starts_at,
            nextOccurrenceAt: row.next_occurrence_at ?? null,
            region: row.region ?? "서울",
            locationName: row.location_name ?? "",
            hostName: hostName || "Back to Raw 호스트",
            createdAt: row.created_at ?? row.starts_at,
          };
        });
      }
    }
  } catch (err) {
    console.error("[rss.xml] supabase fetch error:", err);
  }

  if (items.length === 0) {
    items = SEED_SESSIONS.filter(
      (s) => s.status === "open" && s.visibility !== "members_only"
    )
      .slice(0, 50)
      .map((s) => {
        const host = SEED_HOSTS.find((h) => h.id === s.hostId);
        return {
          slug: s.slug,
          title: s.title,
          subtitle: s.subtitle,
          description: s.description,
          sportCategory: s.sportCategory,
          pillar: s.pillar,
          scheduleType: s.scheduleType,
          startsAt: s.startsAt,
          nextOccurrenceAt: s.nextOccurrenceAt ?? null,
          region: s.region,
          locationName: s.locationName,
          hostName: host?.name ?? "Back to Raw 호스트",
          createdAt: s.createdAt,
        };
      });
  }

  const nowRfc822 = new Date().toUTCString();

  const itemXml = items
    .map((item) => {
      const link = `${siteUrl}/s/${encodeURIComponent(item.slug)}`;
      const effectiveStart = getEffectiveSessionStart({
        scheduleType: item.scheduleType,
        startsAt: item.startsAt,
        nextOccurrenceAt: item.nextOccurrenceAt,
      });
      const dateStr = formatSessionDate(effectiveStart);
      const sportLabel =
        SPORT_META_CONFIG[item.sportCategory]?.label ?? item.sportCategory;
      const pillarLabel = PILLAR_CONFIG[item.pillar]?.label ?? "세션";
      const summary = `${dateStr} · ${item.locationName}(${item.region}) · ${pillarLabel} · ${sportLabel} · ${item.hostName}${
        item.subtitle ? ` — ${item.subtitle}` : ""
      }`;
      const pubDateObj = new Date(item.createdAt);
      const pubDate = Number.isNaN(pubDateObj.getTime())
        ? nowRfc822
        : pubDateObj.toUTCString();

      return `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(summary)}</description>
      <category>${escapeXml(sportLabel)}</category>
      <category>${escapeXml(pillarLabel)}</category>
      <pubDate>${pubDate}</pubDate>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Back to Raw (백투로우) — 서울 오픈 스포츠·아웃도어 세션</title>
    <link>${escapeXml(siteUrl)}</link>
    <atom:link href="${escapeXml(`${siteUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
    <description>서울 러닝 크루, 한강 러닝, 트레일 러닝, 하이록스, 러너스 요가·모빌리티 클래스 최신 오픈 세션 피드</description>
    <language>ko-KR</language>
    <lastBuildDate>${nowRfc822}</lastBuildDate>
${itemXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "s-maxage=1800, stale-while-revalidate",
    },
  });
}
