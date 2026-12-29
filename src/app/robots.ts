import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "https://backtoraw.kr";

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/explore",
          "/pricing",
          "/partner",
          "/s/",
          "/host/",
          "/@",
          "/rss.xml",
          "/terms",
          "/privacy",
          "/refund-policy",
        ],
        disallow: [
          "/studio",
          "/studio/*",
          "/manage",
          "/manage/*",
          "/checkin",
          "/checkin/*",
          "/my",
          "/onboarding",
          "/login",
          "/api/*",
          "/payments",
          "/payments/*",
          "/auth/*",
          "/invite/*",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
