import type { MetadataRoute } from "next";
import { BRAND_CONFIG } from "@/constants/brand";

export default function robots(): MetadataRoute.Robots {
  let siteUrl = process.env.NEXT_PUBLIC_SITE_URL || BRAND_CONFIG.siteUrl;
  while (siteUrl.endsWith("/")) {
    siteUrl = siteUrl.slice(0, -1);
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/jobs",
          "/companies",
          "/company",
          "/portfolio",
          "/terms",
          "/privacy",
        ],
        disallow: [
          "/admin",
          "/dashboard",
          "/employer-dashboard",
          "/employer-jobs",
          "/employer-company-profile",
          "/applications",
          "/cv-profile",
          "/my-jobs",
          "/settings",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
