import type { Metadata } from "next";
import type { JobDetailResponse } from "@viecngon/types";
import JobDetailPageClient from "@/components/job-it/JobDetailPageClient";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

function stripHtml(raw?: string | null): string {
  if (!raw) return "";
  return raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const res = await fetch(
      `${API_BASE}/jobs/by-slug/${encodeURIComponent(slug)}`,
      {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!res.ok) {
      return {
        title: "Chi tiết việc làm IT | ViecNgon",
        description:
          "Khám phá cơ hội việc làm IT chất lượng cao cùng ViecNgon.",
      };
    }
    const job = (await res.json()) as JobDetailResponse;
    const companyName = job.company?.name || "Doanh nghiệp IT";
    const salary = job.salaryDisplay || "Thỏa thuận";
    const title = `${job.title} - ${companyName} | ViecNgon`;
    const plainDesc = stripHtml(job.description);
    const description =
      plainDesc.slice(0, 155) ||
      `Tuyển dụng ${job.title} tại ${companyName} (${salary}, ${job.location || "Việt Nam"}).`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "article",
        images: job.company?.logo ? [job.company.logo] : undefined,
      },
    };
  } catch {
    return {
      title: "Chi tiết việc làm IT | ViecNgon",
      description: "Khám phá cơ hội việc làm IT chất lượng cao cùng ViecNgon.",
    };
  }
}

export default function JobDetailPage() {
  return <JobDetailPageClient />;
}
