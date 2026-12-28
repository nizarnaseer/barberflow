import type { Metadata, Viewport } from "next";
import { LanguageProvider } from "@/lib/i18n";
import { VisitTracker } from "@/components/VisitTracker";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.barbers.com.my"),
  title: {
    default: "Barbers Malaysia | Online Booking & QR Queue System for Barbershops",
    template: "%s | Barbers Malaysia",
  },
  description:
    "Give your barbershop its own booking link and door QR queue. Customers see live Available & Busy barbers, book online, and pay Cash or DuitNow QR. 7-day free trial.",
  keywords: [
    "barber",
    "barbers",
    "barbers malaysia",
    "barbershop malaysia",
    "kedai gunting rambut",
    "barbershop queue system malaysia",
    "sistem giliran kedai gunting rambut",
    "barber booking system malaysia",
    "QR walk-in barbershop",
    "kedai gunting rambut online booking",
    "www.barbers.com.my",
    "duitnow qr barbershop",
  ],
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  alternates: {
    canonical: "https://www.barbers.com.my",
  },
  openGraph: {
    type: "website",
    locale: "en_MY",
    url: "https://www.barbers.com.my",
    siteName: "Barbers Malaysia",
    title: "Barbers Malaysia | Online Booking & QR Queue System for Barbershops",
    description:
      "Give your barbershop its own booking link, door QR queue, Lobby TV screen, and daily sales tracking — runs on your own phone, iPad, or TV. Try free for 7 days.",
    images: [
      {
        url: "https://www.barbers.com.my/brand/barbers-logo-icon.png",
        secureUrl: "https://www.barbers.com.my/brand/barbers-logo-icon.png",
        width: 1080,
        height: 1080,
        type: "image/png",
        alt: "Barbers Malaysia",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Barbers Malaysia | Online Booking & QR Queue System for Barbershops",
    description:
      "Online booking, QR walk-in queue, Lobby TV board & sales tracking for Malaysian barbershops. Try free for 7 days.",
    images: ["https://www.barbers.com.my/brand/barbers-logo-icon.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/icon", sizes: "96x96", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    shortcut: ["/icon"],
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
        "@type": "WebSite",
        name: "Barbers",
        alternateName: ["Barbers Malaysia", "barbers.com.my", "www.barbers.com.my"],
        url: "https://www.barbers.com.my",
        inLanguage: ["en-MY", "ms-MY", "ta-MY"],
      },
      {
        "@type": "Organization",
        name: "Barbers Malaysia",
        url: "https://www.barbers.com.my",
        logo: "https://www.barbers.com.my/brand/barbers-logo-icon.png",
        email: "barbersinfosys@gmail.com",
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: "barbersinfosys@gmail.com",
          areaServed: "MY",
          availableLanguage: ["English", "Malay", "Tamil"],
        },
        areaServed: "MY",
      },
      {
        "@type": "SoftwareApplication",
        name: "Barbers",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: "https://www.barbers.com.my",
        inLanguage: ["en-MY", "ms-MY", "ta-MY"],
        description:
          "Cloud walk-in QR queue, advance pre-booking, live barber status, adaptive wait time estimation, DuitNow QR checkout, and TV Queue Board for Malaysian barbershops.",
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
      <head>
        <link
          rel="alternate"
          type="text/markdown"
          href="/llms.txt"
          title="Barbers AI Summary"
        />
      </head>
      <body className="min-h-full bg-[#F7F6F2] text-stone-900 flex flex-col selection:bg-[#113C2D] selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <LanguageProvider>
          <VisitTracker />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
