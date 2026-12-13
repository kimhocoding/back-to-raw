import type { Metadata } from "next";
import { Suspense } from "react";
import { SEED_HOSTS, SEED_SESSIONS } from "@/lib/seed";
import { formatSessionDate } from "@/lib/format";
import { SessionDetailClient } from "@/components/SessionDetailClient";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const session = SEED_SESSIONS.find((s) => s.slug === slug);
  if (!session) {
    return {
      title: "세션 상세 — Back to Raw",
    };
  }
  const host = SEED_HOSTS.find((h) => h.id === session.hostId);
  const ogUrl = `/api/og?title=${encodeURIComponent(session.title)}&subtitle=${encodeURIComponent(
    session.subtitle
  )}&badge=${encodeURIComponent(session.sportCategory.toUpperCase())}&meta=${encodeURIComponent(
    `${formatSessionDate(session.startsAt)} · ${session.region} · ${host?.name ?? ""}`
  )}`;

  return {
    title: `${session.title} — Back to Raw`,
    description: session.subtitle,
    openGraph: {
      title: session.title,
      description: `${formatSessionDate(session.startsAt)} · ${session.locationName}`,
      images: [ogUrl],
    },
  };
}

export default async function SessionDetailPage({ params }: PageProps) {
  const { slug } = await params;
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center font-mono text-xs text-[#5C5F5A]">
          LOADING SESSION...
        </div>
      }
    >
      <SessionDetailClient slug={slug} />
    </Suspense>
  );
}
