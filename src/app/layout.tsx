import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Barbers | Walk-In QR Queue & Barbershop SaaS",
  description:
    "barbers.com.my — Modern walk-in QR queue, pre-booking, and live barber chair management for Malaysian barbershops.",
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
