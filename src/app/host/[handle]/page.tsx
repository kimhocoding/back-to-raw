import type { Metadata } from "next";
import { SEED_HOSTS } from "@/lib/seed";
import { HostLinkInBioClient } from "@/components/HostLinkInBioClient";
import { createServerSupabaseClient } from "@/lib/supabase/server";

interface PageProps {
  params: Promise<{ handle: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { handle } = await params;

  let name = "";
  let tagline = "";
  let totalSessions = 0;
  let attendanceRate = 100;

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data } = await supabase
      .from("hosts")
      .select("name, tagline, total_sessions_hosted, avg_attendance_rate")
      .ilike("handle", handle)
      .maybeSingle();

    if (data) {
      name = data.name;
      tagline = data.tagline ?? "";
      totalSessions = Number(data.total_sessions_hosted ?? 0);
      attendanceRate = Number(data.avg_attendance_rate ?? 100);
    }
  }

  if (!name) {
    const host = SEED_HOSTS.find(
      (h) => h.handle.toLowerCase() === handle.toLowerCase()
    );
    if (host) {
      name = host.name;
      tagline = host.tagline;
      totalSessions = host.totalSessionsHosted;
      attendanceRate = host.avgAttendanceRate;
    }
  }

  const title = name ? `${name} (@${handle}) — Back to Raw` : `@${handle} — Back to Raw`;
  const subtitle = tagline || "Back to Raw 액티브 호스트 링크인바이오";
  const ogUrl = `/api/og?title=${encodeURIComponent(
    name || `@${handle}`
  )}&subtitle=${encodeURIComponent(subtitle)}&badge=LINK+IN+BIO&meta=${encodeURIComponent(
    `/@${handle} · 누적 세션 ${totalSessions}회 · 출석률 ${attendanceRate}%`
  )}`;

  return {
    title,
    description: subtitle,
    openGraph: {
      title,
      description: subtitle,
      images: [ogUrl],
    },
  };
}

export default async function HostPage({ params }: PageProps) {
  const { handle } = await params;
  return <HostLinkInBioClient handle={handle} />;
}
