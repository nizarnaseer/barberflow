import { cache } from "react";
import type { Metadata } from "next";
import { getShopSeoSummary } from "@/lib/db";
import { DemoWatermark } from "@/components/DemoWatermark";
import { DemoSandboxProvider } from "@/components/DemoSandboxProvider";
import { isDemoSlug } from "@/lib/demoGuard";

const getCachedSeo = cache(async (slug: string) => getShopSeoSummary(slug));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug.includes(".")) {
    return {
      title: "Barbershop Check-In",
      description: "Walk-in QR queue and booking on www.barbers.com.my",
    };
  }
  try {
    const seo = await getCachedSeo(slug);
    if (!seo) {
      return {
        title: "Barbershop Check-In",
        description: "Walk-in QR queue and booking on www.barbers.com.my",
      };
    }
    const title = `${seo.shopName} — Walk-In QR Queue & Booking`;
    const description = `${seo.tagline}${
      seo.address ? ` Located at ${seo.address}.` : ""
    } Open ${seo.openHours}. Scan QR to check barber availability and book your cut.`;

    return {
      title,
      description,
      alternates: {
        canonical: `https://www.barbers.com.my/${slug}`,
      },
      openGraph: {
        type: "website",
        locale: "en_MY",
        url: `https://www.barbers.com.my/${slug}`,
        title,
        description,
        images: [
          {
            url: "https://barbers.com.my/brand/barbers-logo-icon.png",
            width: 1080,
            height: 1080,
            type: "image/png",
            alt: title,
          },
        ],
      },
      twitter: {
        card: "summary",
        title,
        description,
        images: ["https://barbers.com.my/brand/barbers-logo-icon.png"],
      },
    };
  } catch {
    return {
      title: "Barbershop Check-In",
      description: "Walk-in QR queue and booking on www.barbers.com.my",
    };
  }
}

export default async function ShopLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let localBusinessJsonLd: Record<string, unknown> | null = null;

  try {
    const seo = slug.includes(".") ? null : await getCachedSeo(slug);
    if (seo) {
      localBusinessJsonLd = {
        "@context": "https://schema.org",
        "@type": "BarberShop",
        name: seo.shopName,
        description: seo.tagline,
        url: `https://www.barbers.com.my/${slug}`,
        telephone: seo.phone || undefined,
        address: seo.address
          ? {
              "@type": "PostalAddress",
              streetAddress: seo.address,
              addressCountry: "MY",
            }
          : undefined,
        openingHours: seo.openHours,
        priceRange: "RM",
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: `${seo.shopName} Services`,
          itemListElement: seo.services.map((s) => ({
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: s.name,
              description: s.description,
            },
            price: String(s.price),
            priceCurrency: "MYR",
          })),
        },
      };
    }
  } catch {
    localBusinessJsonLd = null;
  }

  const isDemo = isDemoSlug(slug);

  return (
    <>
      {localBusinessJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(localBusinessJsonLd),
          }}
        />
      )}
      {isDemo ? (
        <DemoSandboxProvider>
          {children}
          <DemoWatermark showReset />
        </DemoSandboxProvider>
      ) : (
        children
      )}
    </>
  );
}
