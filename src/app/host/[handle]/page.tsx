import type { Metadata } from "next";
import { SEED_HOSTS } from "@/lib/seed";
import { HostLinkInBioClient } from "@/components/HostLinkInBioClient";

interface PageProps {
  params: Promise<{ handle: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { handle } = await params;
  const host = SEED_HOSTS.find(
    (h) => h.handle.toLowerCase() === handle.toLowerCase()
  );
  const title = host ? `${host.name} (@${host.handle}) — Back to Raw` : `@${handle} — Back to Raw`;
  const subtitle = host?.tagline ?? "Back to Raw 액티브 호스트 링크인바이오";
  const ogUrl = `/api/og?title=${encodeURIComponent(
    host?.name ?? `@${handle}`
  )}&subtitle=${encodeURIComponent(subtitle)}&badge=LINK+IN+BIO&meta=${encodeURIComponent(
    `/@${handle} · 누적 세션 ${host?.totalSessionsHosted ?? 0}회 · 출석률 ${host?.avgAttendanceRate ?? 100}%`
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
