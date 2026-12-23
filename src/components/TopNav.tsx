"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Scissors,
  SlidersHorizontal,
  Monitor,
  QrCode,
  ChevronLeft,
} from "lucide-react";
import { hasProFeatures } from "@/lib/plans";

interface TopNavProps {
  slug: string;
  shopName?: string;
  logoUrl?: string;
  plan?: string;
  connected?: boolean;
  onOpenQr?: () => void;
}

export function TopNav({
  slug,
  shopName = "Barbershop",
  logoUrl,
  plan,
  connected = false,
  onOpenQr,
}: TopNavProps) {
  const pathname = usePathname();
  const base = `/s/${slug}`;

  const navItems = [
    { href: base, label: "Check-In", icon: Scissors },
    { href: `${base}/admin`, label: "Console", icon: SlidersHorizontal },
    ...(plan && !hasProFeatures(plan)
      ? []
      : [{ href: `${base}/display`, label: "Queue Board", icon: Monitor }]),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            title="Barbers Platform"
            className="hidden items-center gap-1 rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] font-medium text-stone-600 transition hover:border-stone-300 hover:text-stone-900 sm:inline-flex"
          >
            <ChevronLeft className="h-3 w-3" />
            Barbers
          </Link>
          <Link href={base} className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-100 text-[#113C2D]">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={shopName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Scissors className="h-4 w-4" />
              )}
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-stone-900">
                {shopName}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                <span
                  className={`inline-block h-1.5 w-1.5 rounded-full ${
                    connected ? "bg-emerald-600" : "bg-stone-400"
                  }`}
                />
                <span>{connected ? "Connected" : "Reconnecting"}</span>
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex items-center gap-1 overflow-x-auto sm:gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition sm:gap-1.5 sm:px-3 sm:text-xs ${
                  active
                    ? "bg-[#113C2D] text-white"
                    : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          {onOpenQr && (
            <button
              type="button"
              onClick={onOpenQr}
              className="ml-0.5 flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-[11px] font-medium text-stone-700 transition hover:bg-stone-50 sm:ml-1 sm:px-3 sm:text-xs"
            >
              <QrCode className="h-3.5 w-3.5 text-[#113C2D]" />
              <span className="hidden sm:inline">Counter QR</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
