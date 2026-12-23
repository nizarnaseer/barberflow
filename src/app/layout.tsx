import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Crown & Blade | Walk-In QR Queue & Barber Booking",
  description:
    "Scan QR, choose your service and barber, see live Busy/Available status, and skip the counter wait.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full dark antialiased">
      <body className="min-h-full bg-[#0B0D10] text-zinc-100 flex flex-col selection:bg-amber-400 selection:text-zinc-950">
        {children}
      </body>
    </html>
  );
}
