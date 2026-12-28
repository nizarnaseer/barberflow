import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Register Your Barbershop — 7-Day Free Trial",
  description:
    "Set up your barbershop booking link, Counter QR queue, Lobby TV Queue Board, and DuitNow QR checkout in 1 minute on www.barbers.com.my.",
  alternates: {
    canonical: "https://www.barbers.com.my/onboarding",
  },
};

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
