import type { Metadata } from "next";
import { DemoWatermark } from "@/components/DemoWatermark";

export const metadata: Metadata = {
  title: "Live Demo — How Barbers Works for Your Barbershop",
  description:
    "See how your barbershop gets its own booking link, QR walk-in queue, Lobby TV board, DuitNow QR checkout, and top barber reports on www.barbers.com.my.",
  alternates: {
    canonical: "https://www.barbers.com.my/demo",
  },
};

export default function DemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <DemoWatermark />
    </>
  );
}
