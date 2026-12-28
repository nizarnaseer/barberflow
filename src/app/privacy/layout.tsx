import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Notice (PDPA)",
  description:
    "Personal Data Protection Act (PDPA) privacy notice for barbershops and customers using www.barbers.com.my.",
  alternates: {
    canonical: "https://www.barbers.com.my/privacy",
  },
};

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
