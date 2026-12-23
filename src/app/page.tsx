"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock,
  Monitor,
  QrCode,
  Scissors,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import type { ShopSummary } from "@/lib/types";

export default function SaasLandingPage() {
  const [shops, setShops] = useState<ShopSummary[]>([]);

  useEffect(() => {
    fetch("/api/shops", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setShops(d.shops ?? []))
      .catch(() => {});
  }, []);

  const plans = [
    {
      name: "Starter",
      price: "RM 49",
      period: "/mo",
      desc: "Essential walk-in queue for independent 1–3 chair shops.",
      features: [
        "Dedicated QR check-in page",
        "Up to 3 active barbers",
        "Live Busy / Available chair status",
        "Configurable service durations",
      ],
      highlight: false,
    },
    {
      name: "Pro",
      price: "RM 99",
      period: "/mo",
      desc: "Full software suite for high-volume shops — run on your own devices.",
      features: [
        "Unlimited barbers & services",
        "Web Operations Console (any phone/tablet/PC)",
        "Lobby Queue Board view (any smart TV/browser)",
        "Real-time SSE state synchronization",
      ],
      highlight: true,
    },
    {
      name: "Enterprise",
      price: "RM 199",
      period: "/mo",
      desc: "Multi-location management for barbershop groups.",
      features: [
        "Up to 5 branch workspaces",
        "Custom domain & brand controls",
        "Centralized floor oversight",
        "Priority onboarding & support",
      ],
      highlight: false,
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-[#C8A45D]">
              <Scissors className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-white">
              BarberFlow
            </span>
            <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
              Platform
            </span>
          </Link>

          <nav className="flex items-center gap-5">
            <a
              href="#workspaces"
              className="hidden text-xs font-medium text-zinc-400 transition hover:text-zinc-100 sm:inline"
            >
              Live Workspaces
            </a>
            <a
              href="#pricing"
              className="hidden text-xs font-medium text-zinc-400 transition hover:text-zinc-100 sm:inline"
            >
              Pricing
            </a>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              Create Workspace
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-24 px-4 py-14 sm:px-6 sm:py-20">
        {/* Hero */}
        <section className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/80 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.1em] text-[#C8A45D]">
            Queue & Chair Management SaaS
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
            Modern walk-in queue infrastructure for barbershops.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-zinc-400">
            Eliminate counter bottlenecks and static booking links. Customers
            scan a QR code on entry, view real-time{" "}
            <span className="text-zinc-200">Available</span> and{" "}
            <span className="text-zinc-200">Busy</span> barber statuses, select
            services with custom durations, and track their turn from their
            phone.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              Deploy Your Shop
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/s/amigos5"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-5 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
            >
              View Live Demo (Amigos 5)
            </Link>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="grid gap-px overflow-hidden rounded-xl border border-zinc-800 bg-zinc-800 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: QrCode,
              title: "QR Walk-In Entry",
              desc: "Instant browser check-in at the door. Zero app downloads or counter queues.",
            },
            {
              icon: Users,
              title: "Real-Time Chair Status",
              desc: "Active cuts automatically mark barbers as Busy with live remaining-time estimates.",
            },
            {
              icon: Clock,
              title: "Per-Service Durations",
              desc: "30-minute standard default, with granular admin control over every service.",
            },
            {
              icon: Monitor,
              title: "Browser-Based Sync",
              desc: "Works on any phone, tablet, laptop, or screen you already own — no hardware required.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-zinc-950 p-6">
                <Icon className="mb-4 h-5 w-5 text-[#C8A45D]" />
                <h3 className="text-sm font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>

        {/* Active Tenant Workspaces */}
        <section id="workspaces" className="space-y-6">
          <div className="flex flex-col justify-between gap-2 border-b border-zinc-800 pb-4 sm:flex-row sm:items-end">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
                Multi-Tenant Directory
              </div>
              <h2 className="mt-1 text-xl font-semibold text-white">
                Active Barbershop Workspaces
              </h2>
            </div>
            <Link
              href="/onboarding"
              className="text-xs font-medium text-[#C8A45D] hover:underline"
            >
              + Provision new workspace
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {shops.map((shop) => (
              <div
                key={shop.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {shop.logoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={shop.logoUrl}
                        alt={shop.shopName}
                        className="h-10 w-10 shrink-0 rounded-lg border border-zinc-800 object-cover"
                      />
                    )}
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h3 className="text-base font-semibold text-white">
                          {shop.shopName}
                        </h3>
                        <span className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-300">
                          {shop.plan}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-xs text-zinc-500">
                        /s/{shop.slug}
                        {shop.ssmNumber ? ` • SSM ${shop.ssmNumber}` : ""}
                      </div>
                      {shop.address && (
                        <div className="mt-1 text-xs text-zinc-400">
                          {shop.address}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs tabular-nums text-zinc-400">
                    <div>{shop.barberCount} barbers</div>
                    <div>{shop.queueCount} queued</div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-zinc-800/80 pt-4">
                  <Link
                    href={`/s/${shop.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    Customer QR
                  </Link>
                  <Link
                    href={`/s/${shop.slug}/admin`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" />
                    Console
                  </Link>
                  <Link
                    href={`/s/${shop.slug}/display`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
                  >
                    <Monitor className="h-3.5 w-3.5 text-zinc-400" />
                    Queue Board
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="space-y-8">
          <div className="border-b border-zinc-800 pb-4">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
              Software-Only Subscriptions
            </div>
            <h2 className="mt-1 text-xl font-semibold text-white">
              Transparent Monthly Plans
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              100% cloud software — no iPad, TV, or hardware supplied. Run on any
              device with a web browser.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col justify-between rounded-xl border p-6 ${
                  plan.highlight
                    ? "border-[#C8A45D]/60 bg-zinc-900/80"
                    : "border-zinc-800 bg-zinc-900/40"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-white">
                      {plan.name}
                    </h3>
                    {plan.highlight && (
                      <span className="rounded border border-[#C8A45D]/40 bg-[#C8A45D]/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#C8A45D]">
                        Recommended
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-semibold tracking-tight tabular-nums text-white">
                      {plan.price}
                    </span>
                    <span className="text-xs text-zinc-500">{plan.period}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                    {plan.desc}
                  </p>

                  <ul className="mt-5 space-y-2.5 border-t border-zinc-800 pt-5">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-center gap-2 text-xs text-zinc-300"
                      >
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#C8A45D]" />
                        {feat}
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/onboarding?plan=${plan.name.toLowerCase()}`}
                  className={`mt-6 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
                    plan.highlight
                      ? "bg-white text-zinc-950 hover:bg-zinc-200"
                      : "border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                  }`}
                >
                  Select {plan.name}
                </Link>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
