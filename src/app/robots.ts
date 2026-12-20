import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "https://backtoraw.kr";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/sessions", "/hosts", "/s/", "/host/", "/@", "/rss.xml", "/terms", "/privacy", "/refund-policy"],
        disallow: ["/studio", "/studio/*", "/my", "/api/*", "/payments", "/payments/*", "/auth/*", "/invite/*"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
