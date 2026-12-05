import { permanentRedirect } from "next/navigation";

export default async function LegacyJobItDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  permanentRedirect(`/jobs/${encodeURIComponent(slug)}`);
}
