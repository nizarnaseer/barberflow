import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/onboarding", "/s/"],
        disallow: [
          "/admin",
          "/demo",
          "/api/",
          "/s/*/admin",
          "/s/*/billing",
          "/s/*/display",
        ],
      },
    ],
    sitemap: "https://www.barbers.com.my/sitemap.xml",
  };
}
