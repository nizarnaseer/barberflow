"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Monitor,
  QrCode,
  Scissors,
  SlidersHorizontal,
  Users,
  Sparkles,
  Banknote,
  Trophy,
  MessageCircle,
  Lock,
  Minus,
} from "lucide-react";
import type { SaasPlanConfig, ShopSummary } from "@/lib/types";

export default function SaasLandingPage() {
  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [showActiveShops, setShowActiveShops] = useState(false);
  const [plans, setPlans] = useState<
    {
      id: string;
      name: string;
      price: string;
      period: string;
      desc: string;
      features: string[];
      highlight: boolean;
    }[]
  >([
    {
      id: "trial",
      name: "7-Day Free Trial",
      price: "RM 0",
      period: "/ 7 days",
      desc: "Try all Pro features free for 7 days — no payment required upfront.",
      features: [
        "Full Pro features for 7 days",
        "Unlimited barbers & services",
        "TV Queue Board & QR check-in",
        "Upgrade anytime when ready",
      ],
      highlight: false,
    },
    {
      id: "starter",
      name: "Starter",
      price: "RM 49",
      period: "/mo",
      desc: "Essential walk-in queue for independent 1–3 chair shops.",
      features: [
        "Dedicated QR check-in page",
        "Up to 3 barbers",
        "Live Busy / Available chair status",
        "Configurable service durations",
      ],
      highlight: false,
    },
    {
      id: "pro",
      name: "Pro",
      price: "RM 99",
      period: "/mo",
      desc: "Full software suite for high-volume shops — run on your own devices.",
      features: [
        "Unlimited barbers & services",
        "Web Operations Console (any phone/tablet/PC)",
        "Lobby Queue Board view (any smart TV/browser)",
        "3h / 1h / 30m & monthly auto-reminders",
      ],
      highlight: true,
    },
    {
      id: "enterprise",
      name: "Enterprise",
      price: "RM 199",
      period: "/mo",
      desc: "Multi-location management for barbershop groups.",
      features: [
        "Up to 5 branch workspaces",
        "Brand logo & DuitNow QR controls",
        "Centralized floor oversight",
        "Priority onboarding & support",
      ],
      highlight: false,
    },
  ]);

  useEffect(() => {
    fetch("/api/shops", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setShops(d.shops ?? []);
        setShowActiveShops(Boolean(d.showActiveShops));
        if (Array.isArray(d.plans) && d.plans.length > 0) {
          setPlans(
            (d.plans as SaasPlanConfig[]).map((p) => ({
              id: p.id,
              name: p.name,
              price: `RM ${p.priceMyr}`,
              period: p.id === "trial" ? "/ 7 days" : "/mo",
              desc: p.description,
              features: p.features,
              highlight: p.highlight,
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#113C2D] text-white">
              <Scissors className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-stone-900">
              Barbers
            </span>
            <span className="rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-stone-500">
              www.barbers.com.my
            </span>
          </Link>

          <nav className="flex items-center gap-5">
            <a
              href="#features"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 sm:inline"
            >
              Features
            </a>
            {showActiveShops && shops.length > 0 && (
              <a
                href="#workspaces"
                className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 sm:inline"
              >
                Live Shops
              </a>
            )}
            <a
              href="#pricing"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 sm:inline"
            >
              Pricing
            </a>
            <Link
              href="/demo"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 sm:inline"
            >
              Client Demo
            </Link>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
            >
              Create Shop
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-20 px-4 py-14 sm:px-6 sm:py-20">
        {/* Hero */}
        <section className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-md border border-stone-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#113C2D]">
            Barbershop Queue &amp; Booking Platform
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-5xl sm:leading-[1.12]">
            Modern walk-in queue &amp; booking software for barbershops.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-stone-600">
            Replace counter bottlenecks and static booking links. Customers scan
            your QR on entry, view live{" "}
            <span className="font-semibold text-emerald-700">Available</span>{" "}
            and <span className="font-semibold text-rose-700">Busy</span> barber
            statuses, pick services with custom durations, and pay directly via
            Cash or DuitNow QR.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 rounded-lg bg-[#113C2D] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0C2C21]"
            >
              Register Your Barbershop
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
            >
              Interactive Client Demo
            </Link>
          </div>
        </section>

        {/* What We Provide */}
        <section id="features" className="space-y-6">
          <div className="border-b border-stone-200 pb-4">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone-500">
              Everything Your Barbershop Needs
            </div>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">
              What Barbers Provides
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              Built for Malaysian barbershops — zero hardware supplied, works
              instantly on any phone, iPad, laptop, or Smart TV.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: QrCode,
                title: "QR Walk-In & Pre-Book",
                desc: "Customers scan your counter QR on entry or book future time slots within your shop's open/close hours.",
              },
              {
                icon: Users,
                title: "Live Busy / Available Status",
                desc: "Barbers with an active cut automatically show Busy with remaining minutes; off-duty or closed hours show Off.",
              },
              {
                icon: Monitor,
                title: "TV Queue Board + Music",
                desc: "Full-screen lobby TV display showing Now Serving, Up Next, QR check-in, and built-in YouTube ambience music.",
              },
              {
                icon: Banknote,
                title: "Cash & DuitNow QR Checkout",
                desc: "Record every ticket as Cash or DuitNow QR on completion for clean daily and monthly sales tracking.",
              },
              {
                icon: Trophy,
                title: "Top Barbers & Commission",
                desc: "Owner-only daily & monthly sales breakdown, #1/#2/#3 barber rankings, commission %, and CSV/PDF export.",
              },
              {
                icon: Sparkles,
                title: "AI Style Recommender",
                desc: "Customers can pick face shape / hair type or upload a selfie to get AI style suggestions sent to the barber.",
              },
              {
                icon: MessageCircle,
                title: "WhatsApp Auto-Reminders & AI",
                desc: "Automatic 3h, 1h & 30m pre-book reminders, 1-month inactive alerts, plus AI-drafted BM / Manglish / EN promos.",
              },
              {
                icon: Lock,
                title: "Staff & Owner PIN Control",
                desc: "Staff PIN for daily floor operations; separate Owner PIN to protect services, staff, settings, and revenue.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-stone-200 bg-white p-5"
                >
                  <div className="mb-3.5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#113C2D]/10 text-[#113C2D]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-stone-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-500">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Tenant Workspaces (Controlled from /admin) */}
        {showActiveShops && shops.length > 0 && (
        <section id="workspaces" className="space-y-6">
          <div className="flex flex-col justify-between gap-2 border-b border-stone-200 pb-4 sm:flex-row sm:items-end">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone-500">
                Multi-Tenant Directory
              </div>
              <h2 className="mt-1 text-xl font-semibold text-stone-900">
                Active Barbershops on Barbers
              </h2>
            </div>
            <Link
              href="/onboarding"
              className="text-xs font-semibold text-[#113C2D] hover:underline"
            >
              + Register new barbershop
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {shops.map((shop) => (
              <div
                key={shop.id}
                className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {shop.logoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={shop.logoUrl}
                        alt={shop.shopName}
                        className="h-10 w-10 shrink-0 rounded-lg border border-stone-200 object-cover"
                      />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-stone-900">
                          {shop.shopName}
                        </h3>
                        <span className="rounded border border-stone-200 bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-stone-600">
                          {shop.plan}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-xs text-stone-500">
                        /s/{shop.slug}
                        {shop.ssmNumber ? ` • SSM ${shop.ssmNumber}` : ""}
                      </div>
                      {shop.address && (
                        <div className="mt-1 text-xs text-stone-500">
                          {shop.address}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs tabular-nums text-stone-500">
                    <div>{shop.barberCount} barbers</div>
                    <div>{shop.queueCount} queued</div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
                  <Link
                    href={`/s/${shop.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    Customer QR
                  </Link>
                  <Link
                    href={`/s/${shop.slug}/admin`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-stone-500" />
                    Console
                  </Link>
                  <Link
                    href={`/s/${shop.slug}/display`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
                  >
                    <Monitor className="h-3.5 w-3.5 text-stone-500" />
                    Queue Board
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
        )}

        {/* Pricing */}
        <section id="pricing" className="space-y-8">
          <div className="border-b border-stone-200 pb-4">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone-500">
              Software-Only Subscriptions
            </div>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">
              Transparent Monthly Plans
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              100% cloud software — no iPad, TV, or hardware supplied. Run on any
              device with a web browser.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-xl border p-6 ${
                  plan.highlight
                    ? "border-[#113C2D] bg-white shadow-sm"
                    : "border-stone-200 bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-stone-900">
                      {plan.name}
                    </h3>
                    {plan.highlight && (
                      <span className="rounded bg-[#113C2D]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#113C2D]">
                        Recommended
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-bold tracking-tight tabular-nums text-stone-900">
                      {plan.price}
                    </span>
                    <span className="text-xs text-stone-500">{plan.period}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-stone-500">
                    {plan.desc}
                  </p>

                  <ul className="mt-5 space-y-2.5 border-t border-stone-100 pt-5">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-center gap-2 text-xs text-stone-700"
                      >
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#113C2D]" />
                        {feat}
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/onboarding?plan=${plan.id}`}
                  className={`mt-6 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
                    plan.highlight
                      ? "bg-[#113C2D] text-white hover:bg-[#0C2C21]"
                      : "border border-stone-300 bg-stone-50 text-stone-800 hover:bg-stone-100"
                  }`}
                >
                  {plan.id === "trial"
                    ? "Start 7-Day Free Trial"
                    : `Select ${plan.name}`}
                </Link>
              </div>
            ))}
          </div>

          {/* Package Comparison Table */}
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
            <div className="border-b border-stone-200 bg-stone-50 px-5 py-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                Compare Packages — What&apos;s Different
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    <th className="px-5 py-3">Feature</th>
                    <th className="px-5 py-3">7-Day Trial</th>
                    <th className="px-5 py-3">Starter</th>
                    <th className="px-5 py-3 text-[#113C2D]">Pro</th>
                    <th className="px-5 py-3">Enterprise</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  {[
                    ["Duration / Billing", "7 Days Free", "Monthly", "Monthly", "Monthly"],
                    ["Active Barbers", "Unlimited", "Up to 3", "Unlimited", "Unlimited"],
                    ["Branch Workspaces", "1 Shop", "1 Shop", "1 Shop", "Up to 5 Branches"],
                    ["Customer QR Walk-In & Busy Status", true, true, true, true],
                    ["Custom Service Durations & Working Hours", true, true, true, true],
                    ["Cash & DuitNow QR Checkout", true, true, true, true],
                    ["Advance Pre-Booking (Future Slots)", true, false, true, true],
                    ["TV Queue Board + YouTube Ambience", true, false, true, true],
                    ["3h / 1h / 30m & 1-Month Auto-Reminders", true, false, true, true],
                    ["AI Style Recommender & AI WhatsApp Drafts", true, false, true, true],
                    ["Owner Top Barbers & CSV/PDF Commission Report", true, false, true, true],
                    ["Priority Onboarding & Support", false, false, false, true],
                  ].map(([label, trial, starter, pro, ent]) => {
                    const renderVal = (v: string | boolean) =>
                      v === true ? (
                        <Check className="h-4 w-4 text-emerald-700" />
                      ) : v === false ? (
                        <Minus className="h-4 w-4 text-stone-300" />
                      ) : (
                        <span className="font-medium text-stone-900">{v}</span>
                      );
                    return (
                      <tr key={String(label)}>
                        <td className="px-5 py-3 font-medium text-stone-900">
                          {label}
                        </td>
                        <td className="px-5 py-3">{renderVal(trial)}</td>
                        <td className="px-5 py-3">{renderVal(starter)}</td>
                        <td className="px-5 py-3 bg-[#113C2D]/[0.02]">
                          {renderVal(pro)}
                        </td>
                        <td className="px-5 py-3">{renderVal(ent)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* FAQ (SEO & GEO) */}
        <section id="faq" className="space-y-6">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: [
                  {
                    "@type": "Question",
                    name: "What is Barbers (www.barbers.com.my)?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Barbers is a cloud walk-in QR queue, advance booking, TV Queue Board, and sales & commission management SaaS built specifically for Malaysian barbershops.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "Do I need to buy an iPad or TV hardware from Barbers?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "No. Barbers is 100% cloud software and runs in any browser on phones, tablets, laptops, or Smart TVs you already own.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "Does Barbers support Cash and DuitNow QR payments?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Yes. Barbershops can display their own DuitNow QR code on checkout and track Cash vs DuitNow QR revenue per barber daily and monthly.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "Does my barbershop get its own SEO and Google-ready page?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Yes. Every registered barbershop automatically receives a public QR check-in page with LocalBusiness BarberShop schema, service catalog pricing, and automatic sitemap indexing.",
                    },
                  },
                ],
              }),
            }}
          />
          <div className="border-b border-stone-200 pb-4">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone-500">
              Frequently Asked Questions
            </div>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">
              About Barbers Malaysia
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                q: "What is Barbers (www.barbers.com.my)?",
                a: "A cloud walk-in QR queue, advance pre-booking, TV Queue Board, and barber commission platform built for Malaysian barbershops.",
              },
              {
                q: "Do I need to buy an iPad or TV hardware?",
                a: "No. Barbers is 100% software-only — run it on any smartphone, iPad, laptop, or Smart TV browser you already own.",
              },
              {
                q: "How do customers pay for their haircut?",
                a: "Customers pay your barbershop directly via Cash or your shop's DuitNow QR, while the Operations Console tracks daily, monthly, and per-barber revenue.",
              },
              {
                q: "Does my barbershop get Google SEO automatically?",
                a: "Yes. Every newly registered barbershop automatically gets its own indexed page (/s/your-shop) with BarberShop LocalBusiness schema, opening hours, and service pricing.",
              },
            ].map((item) => (
              <div
                key={item.q}
                className="rounded-xl border border-stone-200 bg-white p-5"
              >
                <h3 className="text-sm font-semibold text-stone-900">
                  {item.q}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-500">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-stone-500 sm:flex-row sm:px-6">
          <span>
            © {new Date().getFullYear()} www.barbers.com.my. All rights reserved.
          </span>
          <a
            href="mailto:barbersinfosys@gmail.com"
            className="font-medium text-stone-600 transition hover:text-[#113C2D]"
          >
            Support: barbersinfosys@gmail.com
          </a>
        </div>
      </footer>
    </div>
  );
}
