import { permanentRedirect } from "next/navigation";

export default async function LegacyStudioSessionRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  permanentRedirect(`/manage/${encodeURIComponent(id)}`);
}
