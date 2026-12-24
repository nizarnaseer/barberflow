import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.barbers.com.my"),
  title: {
    default: "Barbers Malaysia | Walk-In QR Queue & Barbershop Booking SaaS",
    template: "%s | Barbers Malaysia",
  },
  description:
    "www.barbers.com.my — Cloud walk-in QR queue, advance pre-booking, live Busy/Available barber status, DuitNow QR checkout, and TV Queue Board for Malaysian barbershops.",
  keywords: [
    "barbershop queue system malaysia",
    "sistem giliran kedai gunting rambut",
    "barber booking software malaysia",
    "QR walk-in barbershop",
    "kedai gunting rambut online booking",
    "www.barbers.com.my",
    "duitnow qr barbershop",
  ],
  alternates: {
    canonical: "https://www.barbers.com.my",
  },
  openGraph: {
    type: "website",
    locale: "en_MY",
    url: "https://www.barbers.com.my",
    siteName: "Barbers Malaysia",
    title: "Barbers Malaysia | Walk-In QR Queue & Barbershop Booking SaaS",
    description:
      "Replace counter bottlenecks with QR walk-in queue, live barber chair status, TV Queue Board, AI style recommender, and WhatsApp reminders.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Barbers Malaysia | Walk-In QR Queue & Barbershop SaaS",
    description:
      "Cloud queue & booking platform built for Malaysian barbershops. 7-day free trial.",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Barbers",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#113C2D",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Barbers Malaysia",
        url: "https://www.barbers.com.my",
        logo: "https://www.barbers.com.my/icon.svg",
        email: "barbersinfosys@gmail.com",
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: "barbersinfosys@gmail.com",
          areaServed: "MY",
        },
        areaServed: "MY",
      },
      {
        "@type": "SoftwareApplication",
        name: "Barbers",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: "https://www.barbers.com.my",
        description:
          "Cloud walk-in QR queue, advance pre-booking, live barber status, DuitNow QR checkout, and TV Queue Board for Malaysian barbershops.",
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "MYR",
          lowPrice: "0",
          highPrice: "199",
          offerCount: "4",
        },
      },
    ],
  };

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#F7F6F2] text-stone-900 flex flex-col selection:bg-[#113C2D] selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
