import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Private Marketing Studio",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminStudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
