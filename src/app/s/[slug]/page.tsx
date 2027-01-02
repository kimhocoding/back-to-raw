import React, { Suspense } from "react";
import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SessionInviteClient } from "@/components/SessionInviteClient";
import {
  formatPriceLabel,
  formatSessionDate,
  safeDecodeSlug,
} from "@/lib/format";
import { PricingType, SPORT_META_CONFIG, SportCategory } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = safeDecodeSlug(rawSlug);
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://backtoraw.kr"
  ).replace(/\/+$/, "");

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const selectCols =
        "slug, short_code, title, subtitle, sport_category, region, location_name, starts_at, pricing_type, price_krw, hosts(name)";
      let { data } = await supabase
        .from("sessions")
        .select(selectCols)
        .eq("slug", slug)
        .maybeSingle();

      if (!data && /^[a-zA-Z0-9]{4,12}$/.test(slug)) {
        const byShortCode = await supabase
          .from("sessions")
          .select(selectCols)
          .eq("short_code", slug.toLowerCase())
          .maybeSingle();
        data = byShortCode.data;
      }

      if (data) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const h = data.hosts as any;
        const hostName = Array.isArray(h) ? h[0]?.name ?? "" : h?.name ?? "";
        const sportTag =
          SPORT_META_CONFIG[(data.sport_category as SportCategory) || "running"]
            ?.tag ?? "WELLNESS";
        const dateStr = formatSessionDate(data.starts_at);
        const priceStr = formatPriceLabel(
          (data.pricing_type as PricingType) || "free",
          Number(data.price_krw ?? 0)
        );
        const metaLine = `${dateStr} · ${data.location_name}${
          data.region ? ` (${data.region})` : ""
        } · ${priceStr}`;
        const ogUrl = `/api/og?title=${encodeURIComponent(
          data.title
        )}&subtitle=${encodeURIComponent(
          data.subtitle || metaLine
        )}&badge=${encodeURIComponent(
          `${sportTag} · ${data.region || "NATIONWIDE"}`
        )}&meta=${encodeURIComponent(
          hostName ? `호스트 ${hostName} · 카카오 1초 참여` : metaLine
        )}`;

        return {
          title: data.title,
          description: data.subtitle || metaLine,
          openGraph: {
            title: `${data.title} | Back to Raw`,
            description: data.subtitle || metaLine,
            url: `${siteUrl}/s/${encodeURIComponent(slug)}`,
            images: [{ url: ogUrl, width: 1200, height: 630, alt: data.title }],
          },
          twitter: {
            card: "summary_large_image",
            title: `${data.title} | Back to Raw`,
            description: data.subtitle || metaLine,
            images: [ogUrl],
          },
        };
      }
    }
  } catch {
    // fallback metadata below
  }

  return {
    title: "웰니스 세션 초대장",
    description: "Back to Raw 웰니스 커뮤니티 세션 초대장입니다.",
  };
}

export default async function SessionInvitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1060px] px-4 py-20 text-center text-sm text-[#53635A]">
          초대장을 불러오는 중...
        </div>
      }
    >
      <SessionInviteClient slug={slug} />
    </Suspense>
  );
}
