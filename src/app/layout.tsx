import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Barbers | Walk-In QR Queue & Barbershop SaaS",
  description:
    "barbers.com.my — Modern walk-in QR queue, pre-booking, and live barber chair management for Malaysian barbershops.",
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
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#F7F6F2] text-stone-900 flex flex-col selection:bg-[#113C2D] selection:text-white">
        {children}
      </body>
    </html>
  );
}
