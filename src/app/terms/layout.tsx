import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms of service for barbershop owners and customers on www.barbers.com.my.",
  alternates: {
    canonical: "https://www.barbers.com.my/terms",
  },
};

export default function TermsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
