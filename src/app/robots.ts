import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/onboarding", "/demo"],
        disallow: [
          "/admin",
          "/api/",
          "/*/admin",
          "/*/billing",
          "/*/display",
          "/s/*/admin",
          "/s/*/billing",
          "/s/*/display",
        ],
      },
    ],
    sitemap: "https://barbers.com.my/sitemap.xml",
  };
}
