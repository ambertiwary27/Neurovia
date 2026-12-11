import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://www.neurovia-care.in";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/pricing", "/overview", "/founder", "/privacy", "/terms", "/refund", "/contact"],
        disallow: [
          "/dashboard",
          "/dashboard/*",
          "/auth",
          "/auth/*",
          "/api/",
          "/api/*",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
