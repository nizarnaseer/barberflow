import type { MetadataRoute } from "next";

const DISALLOW_PRIVATE = [
  "/admin",
  "/api/",
  "/*/admin",
  "/*/billing",
  "/*/display",
  "/s/*/admin",
  "/s/*/billing",
  "/s/*/display",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/onboarding", "/demo", "/barbershop", "/barbershop/", "/privacy", "/terms"],
        disallow: DISALLOW_PRIVATE,
      },
      {
        userAgent: [
          "GPTBot",
          "ChatGPT-User",
          "ClaudeBot",
          "PerplexityBot",
          "Google-Extended",
        ],
        allow: ["/", "/onboarding", "/demo", "/barbershop", "/barbershop/", "/llms.txt"],
        disallow: DISALLOW_PRIVATE,
      },
    ],
    sitemap: "https://www.barbers.com.my/sitemap.xml",
  };
}
