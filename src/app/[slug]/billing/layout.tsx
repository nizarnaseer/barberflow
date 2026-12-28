import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Subscription & Billing",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ShopBillingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
