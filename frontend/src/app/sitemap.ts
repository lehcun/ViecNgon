import type { MetadataRoute } from "next";
import type { SitemapSlugItem } from "@viecngon/types";
import { BRAND_CONFIG } from "@/constants/brand";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || BRAND_CONFIG.siteUrl;

async function fetchSlugs(path: string): Promise<SitemapSlugItem[]> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    return Array.isArray(data) ? (data as SitemapSlugItem[]) : [];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/jobs`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/companies`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/employer`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/portfolio`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  const [jobSlugs, companySlugs] = await Promise.all([
    fetchSlugs("/jobs/sitemap-slugs"),
    fetchSlugs("/company/sitemap-slugs"),
  ]);

  const jobRoutes: MetadataRoute.Sitemap = jobSlugs.map((item) => ({
    url: `${SITE_URL}/jobs/${item.slug}`,
    lastModified: item.updatedAt ? new Date(item.updatedAt) : now,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const companyRoutes: MetadataRoute.Sitemap = companySlugs.map((item) => ({
    url: `${SITE_URL}/company/${item.slug}`,
    lastModified: item.updatedAt ? new Date(item.updatedAt) : now,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...jobRoutes, ...companyRoutes];
}
