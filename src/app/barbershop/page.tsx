import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPin, Scissors } from "lucide-react";
import { MALAYSIA_BARBERSHOP_CITIES } from "@/lib/malaysiaCities";

export const metadata: Metadata = {
  title:
    "Sistem Barbershop Malaysia — Queue QR, TV Board & Booking Online | Barbers",
  description:
    "Sistem pengurusan barbershop & kedai gunting rambut di seluruh Malaysia — Kuala Lumpur, Shah Alam, Ipoh, Penang, Johor Bahru, Melaka, Kuantan, Kuching & Kota Kinabalu.",
  alternates: {
    canonical: "https://www.barbers.com.my/barbershop",
  },
};

const REGIONS = [
  "Central",
  "Northern",
  "Southern",
  "East Coast",
  "East Malaysia",
] as const;

export default function BarbershopMalaysiaDirectoryPage() {
  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
      <header className="border-b border-stone-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#113C2D] text-white">
              <Scissors className="h-4 w-4" />
            </span>
            <span className="text-sm font-bold tracking-tight text-stone-900">
              Barbers Malaysia
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
            >
              Start 7-Day Free Trial
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
        <section className="space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#113C2D]">
            <MapPin className="h-3.5 w-3.5" />
            Malaysia Barbershop Software Coverage
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
            Sistem Barbershop &amp; Queue QR di Seluruh Malaysia
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-stone-600">
            Select your city to see how barbershops across Malaysia use{" "}
            <strong>www.barbers.com.my</strong> for walk-in QR queues, Lobby TV
            Queue Boards with voice call-outs, DuitNow QR &amp; Cash POS, barber
            commission payouts, and AI tools.
          </p>
        </section>

        <div className="space-y-8">
          {REGIONS.map((region) => {
            const items = MALAYSIA_BARBERSHOP_CITIES.filter(
              (c) => c.region === region
            );
            return (
              <section key={region} className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  {region} Malaysia
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((c) => (
                    <Link
                      key={c.slug}
                      href={`/barbershop/${c.slug}`}
                      className="group rounded-xl border border-stone-200 bg-white p-4 shadow-xs transition hover:border-[#113C2D]/40"
                    >
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-semibold text-stone-900 group-hover:text-[#113C2D]">
                          Sistem Barbershop {c.city}
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-[#113C2D]" />
                      </div>
                      <div className="mt-0.5 text-xs font-medium text-stone-500">
                        {c.state}
                      </div>
                      <div className="mt-2 text-[11px] leading-relaxed text-stone-500">
                        {c.areas}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
