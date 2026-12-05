import { permanentRedirect } from "next/navigation";

export default async function LegacyJobItListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const params = new URLSearchParams();

  Object.entries(resolved).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((v) => {
        if (v) params.append(key, v);
      });
    } else if (typeof value === "string" && value.trim()) {
      params.set(key, value);
    }
  });

  const qs = params.toString();
  permanentRedirect(qs ? `/jobs?${qs}` : "/jobs");
}
