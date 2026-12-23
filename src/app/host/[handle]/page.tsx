import React from "react";
import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { HostCalendarHubClient } from "@/components/HostCalendarHubClient";
import { safeDecodeSlug } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle: rawHandle } = await params;
  const handle = safeDecodeSlug(rawHandle);
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://backtoraw.kr"
  ).replace(/\/+$/, "");

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("hosts")
        .select("name, handle, tagline, home_region")
        .ilike("handle", handle)
        .maybeSingle();

      if (data) {
        const ogUrl = `/api/og?title=${encodeURIComponent(
          data.name
        )}&subtitle=${encodeURIComponent(
          data.tagline || "Back to Raw 공식 웰니스 호스트 캘린더"
        )}&badge=${encodeURIComponent(
          `@${data.handle}`
        )}&meta=${encodeURIComponent(
          `${data.home_region || "전국"} · 다가오는 세션 & 포토 아카이브`
        )}`;

        return {
          title: `${data.name} (/@${data.handle})`,
          description: data.tagline || `${data.name}의 공식 웰니스 캘린더 홈입니다.`,
          openGraph: {
            title: `${data.name} | Back to Raw`,
            description: data.tagline || `${data.name}의 공식 웰니스 캘린더 홈입니다.`,
            url: `${siteUrl}/@${encodeURIComponent(data.handle)}`,
            images: [{ url: ogUrl, width: 1200, height: 630, alt: data.name }],
          },
        };
      }
    }
  } catch {
    // fallback below
  }

  return {
    title: `@${handle} 호스트 캘린더`,
    description: "Back to Raw 웰니스 호스트 공식 캘린더 홈입니다.",
  };
}

export default async function HostCalendarPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  return <HostCalendarHubClient handle={handle} />;
}
