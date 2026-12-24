import type { Metadata } from "next";
import { getShopState } from "@/lib/db";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const state = await getShopState(slug);
    const { settings } = state;
    const title = `${settings.shopName} — Walk-In QR Queue & Booking`;
    const description = `${settings.tagline}${
      settings.address ? ` Located at ${settings.address}.` : ""
    } Open ${settings.openHours}. Scan QR to check barber availability and book your cut.`;

    return {
      title,
      description,
      alternates: {
        canonical: `https://www.barbers.com.my/s/${slug}`,
      },
      openGraph: {
        type: "website",
        locale: "en_MY",
        url: `https://www.barbers.com.my/s/${slug}`,
        title,
        description,
      },
      twitter: {
        card: "summary",
        title,
        description,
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
    const state = await getShopState(slug);
    const { settings, services } = state;
    localBusinessJsonLd = {
      "@context": "https://schema.org",
      "@type": "BarberShop",
      name: settings.shopName,
      description: settings.tagline,
      url: `https://www.barbers.com.my/s/${slug}`,
      telephone: settings.phone || undefined,
      address: settings.address
        ? {
            "@type": "PostalAddress",
            streetAddress: settings.address,
            addressCountry: "MY",
          }
        : undefined,
      openingHours: settings.openHours,
      priceRange: "RM",
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: `${settings.shopName} Services`,
        itemListElement: services
          .filter((s) => s.isActive)
          .map((s) => ({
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
  } catch {
    localBusinessJsonLd = null;
  }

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
      {children}
    </>
  );
}
