import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Queue Board",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ShopDisplayLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
