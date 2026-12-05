import type { Metadata } from "next";
import type { CompanyDetailResponse } from "@viecngon/types";
import CompanyDetailModel from "@/components/company/CompanyDetailModel";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

function stripHtml(raw?: string | null): string {
  if (!raw) return "";
  return raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const companySlug = slug?.[0] || "";

  if (!companySlug) {
    return {
      title: "Hồ sơ công ty IT | ViecNgon",
      description: "Thông tin doanh nghiệp IT và cơ hội việc làm trên ViecNgon.",
    };
  }

  try {
    const res = await fetch(
      `${API_BASE}/company/${encodeURIComponent(companySlug)}`,
      {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!res.ok) {
      return {
        title: "Hồ sơ công ty IT | ViecNgon",
        description:
          "Thông tin doanh nghiệp IT và cơ hội việc làm trên ViecNgon.",
      };
    }
    const company = (await res.json()) as CompanyDetailResponse;
    const title = `${company.name} - Tuyển dụng & Đánh giá | ViecNgon`;
    const plainDesc = stripHtml(company.description || company.aboutMe);
    const description =
      plainDesc.slice(0, 155) ||
      `Tìm hiểu văn hóa làm việc, đánh giá và vị trí IT đang mở tuyển tại ${company.name}.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "website",
        images: company.logo ? [company.logo] : undefined,
      },
    };
  } catch {
    return {
      title: "Hồ sơ công ty IT | ViecNgon",
      description: "Thông tin doanh nghiệp IT và cơ hội việc làm trên ViecNgon.",
    };
  }
}

export default function CompanyDetailPage() {
  return (
    <main className="min-h-screen bg-[#f8fafc] pb-20">
      <CompanyDetailModel />
    </main>
  );
}
