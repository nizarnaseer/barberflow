import type { MetadataRoute } from "next";
import { listShops } from "@/lib/db";
import { MALAYSIA_BARBERSHOP_CITIES } from "@/lib/malaysiaCities";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const baseEntries: MetadataRoute.Sitemap = [
    {
      url: "https://www.barbers.com.my",
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: "https://www.barbers.com.my/onboarding",
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: "https://www.barbers.com.my/demo",
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: "https://www.barbers.com.my/barbershop",
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...MALAYSIA_BARBERSHOP_CITIES.map((c) => ({
      url: `https://www.barbers.com.my/barbershop/${c.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    {
      url: "https://www.barbers.com.my/privacy",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: "https://www.barbers.com.my/terms",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  try {
    const shops = await listShops();
    const shopEntries: MetadataRoute.Sitemap = shops.map((shop) => ({
      url: `https://www.barbers.com.my/${shop.slug}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    }));
    return [...baseEntries, ...shopEntries];
  } catch {
    return baseEntries;
  }
}
