import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  let siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://viecngo.id.vn";
  while (siteUrl.endsWith("/")) {
    siteUrl = siteUrl.slice(0, -1);
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/jobs", "/companies", "/company", "/portfolio"],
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
