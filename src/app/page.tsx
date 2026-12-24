"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Check,
  Lock,
  Minus,
  Monitor,
  Scissors,
  Search,
  SlidersHorizontal,
  Smartphone,
  ExternalLink,
} from "lucide-react";
import type { SaasPlanConfig, ShopSummary } from "@/lib/types";

const HERO_PREVIEWS = [
  {
    id: "checkin",
    label: "Customer QR Check-In",
    url: "www.barbers.com.my/s/crown-blade",
    href: "/s/crown-blade",
    image: "/demo/03-checkin.png",
    caption:
      "Customers scan your door QR or tap your IG bio link — they instantly see which barber is Available, Busy, or Off.",
  },
  {
    id: "booking",
    label: "Pre-Book & AI Style",
    url: "www.barbers.com.my/s/crown-blade#book-now",
    href: "/s/crown-blade#book-now",
    image: "/demo/03b-booking-form.png",
    caption:
      "Walk-in or book a future slot with conflict protection, automatic WhatsApp reminders, and AI haircut suggestions.",
  },
  {
    id: "display",
    label: "Lobby TV Queue Board",
    url: "www.barbers.com.my/s/crown-blade/display",
    href: "/s/crown-blade/display",
    image: "/demo/04-display.png",
    caption:
      "Open on any Smart TV browser to display Now Serving, Up Next, optional voice call-out, and background YouTube music.",
  },
  {
    id: "ranking",
    label: "Owner Sales & Commission",
    url: "www.barbers.com.my/s/crown-blade/admin",
    href: "/s/crown-blade/admin",
    image: "/demo/06-owner-ranking.png",
    caption:
      "Only the shop owner sees daily & monthly Cash vs DuitNow QR totals, #1/#2/#3 top barbers, and 1-click CSV / PDF reports.",
  },
] as const;

const SHOWCASES = [
  {
    eyebrow: "01 • Own Booking Link & Door QR",
    title: "Let customers see who's free and join the queue themselves.",
    desc: "Stop stopping mid-haircut just to answer 'what time is free?' on WhatsApp. Every barbershop gets its own branded link ready for Instagram bio, TikTok bio, Google Maps, and a printable counter QR.",
    points: [
      "Live Available, Busy (+ remaining mins), and Off status automatically",
      "No app download — works smoothly on iPhone, Android, and iPad",
      "Customers track their own ticket position live on their phone",
    ],
    image: "/demo/03-checkin.png",
    url: "www.barbers.com.my/s/crown-blade",
    href: "/s/crown-blade",
    cta: "Try Live Check-In Page",
  },
  {
    eyebrow: "02 • Advance Booking & Reminders",
    title: "Fill future slots without double-booking or no-shows.",
    desc: "Customers can pick a service, preferred barber, and future date & time within your shop's opening hours. Double-booking the same barber at the same slot is blocked automatically.",
    points: [
      "Automatic 3-hour, 1-hour & 30-minute reminders before every slot",
      "Built-in AI Haircut & Beard Style notes sent straight to the barber",
      "30-day 'hair getting long enough' win-back alerts & AI WhatsApp promos",
    ],
    image: "/demo/03b-booking-form.png",
    url: "www.barbers.com.my/s/crown-blade#book-now",
    href: "/s/crown-blade#book-now",
    cta: "Try 3-Step Booking Form",
  },
  {
    eyebrow: "03 • Lobby Smart TV Screen",
    title: "Turn any Smart TV into a clean, modern queue board.",
    desc: "No expensive TV box or installation team needed. Open your queue board link in fullscreen on any Smart TV browser — complete with Now Serving, Up Next, optional voice call-out, and YouTube ambience music.",
    points: [
      "Updates automatically in real time as barbers start and finish cuts",
      "Optional voice call-out announces queue number, name & barber chair",
      "Staff can play YouTube ambience straight from the console",
    ],
    image: "/demo/04-display.png",
    url: "www.barbers.com.my/s/crown-blade/display",
    href: "/s/crown-blade/display",
    cta: "Open Live TV Queue Board",
  },
  {
    eyebrow: "04 • Direct Payment & Owner Reports",
    title: "Keep 100% of your sales and know your top barbers daily.",
    desc: "Barbers tap once to complete a cut and record Cash or your shop's own DuitNow QR — zero commission taken by us. At closing time, owners unlock full sales and barber commission breakdowns with one PIN.",
    points: [
      "0% commission — money goes directly to your shop bank account",
      "Daily & monthly #1, #2, #3 top barber revenue rankings",
      "Adjustable commission % with 1-click CSV & PDF closing reports",
    ],
    image: "/demo/06-owner-ranking.png",
    url: "www.barbers.com.my/s/crown-blade/admin",
    href: "/s/crown-blade/admin",
    cta: "View Owner Console (PIN: 0000)",
  },
] as const;

export default function HomePage() {
  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [showActiveShops, setShowActiveShops] = useState(false);
  const [activePreview, setActivePreview] = useState<string>("checkin");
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
      desc: "Full barbershop suite for busy shops — run on your own devices.",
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
        "Up to 5 shop branches",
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

  const currentPreview =
    HERO_PREVIEWS.find((p) => p.id === activePreview) ?? HERO_PREVIEWS[0];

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
            <span className="hidden rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-stone-500 sm:inline">
              www.barbers.com.my
            </span>
          </Link>

          <nav className="flex items-center gap-5">
            <a
              href="#how-it-works"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 md:inline"
            >
              How It Works
            </a>
            <a
              href="#features"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 sm:inline"
            >
              Features
            </a>
            <a
              href="#examples"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 sm:inline"
            >
              Examples
            </a>
            <a
              href="#pricing"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 sm:inline"
            >
              Pricing
            </a>
            <Link
              href="/onboarding?plan=trial"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
            >
              Start Free Trial
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-24 px-4 py-14 sm:px-6 sm:py-20">
        {/* Centered Editorial Hero + Interactive Live Preview (Pixieset style) */}
        <section className="space-y-10">
          <div className="mx-auto max-w-3xl space-y-5 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#113C2D]">
              Crafted for Barbershop Owners
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-5xl sm:leading-[1.12]">
              Your barbershop&apos;s own booking link, QR queue &amp; TV board —
              in one place.
            </h1>
            <p className="mx-auto max-w-2xl text-base leading-relaxed text-stone-600">
              No special hardware to buy. No commission per haircut. Customers
              scan your door QR or tap your Instagram bio link to see live{" "}
              <span className="font-semibold text-emerald-700">Available</span>{" "}
              &amp; <span className="font-semibold text-rose-700">Busy</span>{" "}
              barbers and book in seconds.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/onboarding?plan=trial"
                className="inline-flex items-center gap-2 rounded-lg bg-[#113C2D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0C2C21]"
              >
                Start 7-Day Free Trial (RM 0)
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#examples"
                className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
              >
                Explore Live Examples
              </a>
            </div>
          </div>

          {/* Interactive Browser Frame */}
          <div className="space-y-4">
            <div className="flex flex-wrap justify-center gap-2">
              {HERO_PREVIEWS.map((tab) => {
                const active = tab.id === activePreview;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActivePreview(tab.id)}
                    className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-[#113C2D] bg-[#113C2D] text-white shadow-xs"
                        : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-lg shadow-stone-900/5">
              <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <div className="truncate rounded-md border border-stone-200 bg-white px-3 py-0.5 font-mono text-[11px] text-stone-500">
                  {currentPreview.url}
                </div>
                <Link
                  href={currentPreview.href}
                  className="hidden items-center gap-1 text-[11px] font-semibold text-[#113C2D] hover:underline sm:inline-flex"
                >
                  Open Live
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
              <div className="aspect-[16/9] w-full overflow-hidden bg-stone-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={currentPreview.id}
                  src={currentPreview.image}
                  alt={currentPreview.label}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="flex flex-col items-start justify-between gap-3 border-t border-stone-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
                <p className="text-xs leading-relaxed text-stone-600">
                  {currentPreview.caption}
                </p>
                <Link
                  href={currentPreview.href}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
                >
                  Open Live Example
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 3 Simple Steps */}
        <section id="how-it-works" className="space-y-8">
          <div className="mx-auto max-w-2xl text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#113C2D]">
              How It Works
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              Live for your barbershop in 3 simple steps.
            </h2>
            <p className="mt-2 text-sm text-stone-500">
              No IT setup, no waiting for hardware delivery, and no complicated
              training.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                num: "01",
                title: "Register in 1 Minute",
                desc: "Enter your shop name, logo, SSM details, phone, email, opening hours, and services. Your own page is created automatically.",
              },
              {
                num: "02",
                title: "Share Your Link & Door QR",
                desc: "Put www.barbers.com.my/s/yourshop in your Instagram & TikTok bio, Google Maps, and print your door QR code straight from your dashboard.",
              },
              {
                num: "03",
                title: "Cut Hair & Track Every Ringgit",
                desc: "Customers queue or book themselves. Your barbers tap Start & Complete, collect Cash or DuitNow QR, and you see every sale live.",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs"
              >
                <div className="font-mono text-xs font-bold tracking-wider text-[#113C2D]">
                  STEP {step.num}
                </div>
                <h3 className="mt-2 text-base font-bold text-stone-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-stone-600">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Alternating Visual Feature Showcases (Pixieset Style) */}
        <section id="features" className="space-y-20">
          {SHOWCASES.map((item, idx) => {
            const reverse = idx % 2 === 1;
            return (
              <div
                key={item.eyebrow}
                className="grid items-center gap-10 lg:grid-cols-12"
              >
                <div
                  className={`lg:col-span-7 ${reverse ? "lg:order-2" : ""}`}
                >
                  <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-3.5 py-2">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-stone-300" />
                        <span className="h-2 w-2 rounded-full bg-stone-300" />
                        <span className="h-2 w-2 rounded-full bg-stone-300" />
                      </div>
                      <span className="truncate font-mono text-[10px] text-stone-500">
                        {item.url}
                      </span>
                      <span className="w-8" />
                    </div>
                    <div className="aspect-[16/10] w-full overflow-hidden bg-stone-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                  </div>
                </div>

                <div
                  className={`space-y-4 lg:col-span-5 ${reverse ? "lg:order-1" : ""}`}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#113C2D]">
                    {item.eyebrow}
                  </div>
                  <h2 className="text-2xl font-bold leading-snug tracking-tight text-stone-900">
                    {item.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-stone-600">
                    {item.desc}
                  </p>
                  <ul className="space-y-2.5 pt-1">
                    {item.points.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-stone-700"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#113C2D]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-2">
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#113C2D] hover:underline"
                    >
                      {item.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Compact Trust Strip */}
          <div className="grid gap-4 rounded-2xl border border-stone-200 bg-white p-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Smartphone,
                title: "Zero Hardware Cost",
                desc: "Runs on any phone, iPad, laptop, or Smart TV you already own.",
              },
              {
                icon: Banknote,
                title: "0% Commission",
                desc: "Customers pay you directly via Cash or your own DuitNow QR.",
              },
              {
                icon: Lock,
                title: "Staff & Owner PINs",
                desc: "Separate PINs keep your prices, staff, and sales private.",
              },
              {
                icon: Search,
                title: "Auto Google SEO",
                desc: "Your shop page is automatically ready to appear on Google.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#113C2D]/10 text-[#113C2D]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-stone-900">
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-stone-500">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Live Example Gallery (Pixieset-style "See a real example") */}
        <section id="examples" className="space-y-8">
          <div className="flex flex-col items-start justify-between gap-3 border-b border-stone-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#113C2D]">
                Live Example Shop
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                Try Crown &amp; Blade Barbershop live.
              </h2>
              <p className="mt-1 text-sm text-stone-500">
                Click any screen below to experience exactly what your customers
                and staff will see.
              </p>
            </div>
            <Link
              href="/demo"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50"
            >
              Guided 7-Step Walkthrough
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                title: "Customer Booking & QR Page",
                subtitle: "What your customers see on their phone",
                image: "/demo/03-checkin.png",
                href: "/s/crown-blade",
                badge: "Customer View",
                note: "Try selecting a service, barber & pre-book slot.",
              },
              {
                title: "Lobby Smart TV Queue Board",
                subtitle: "What plays on your waiting-area TV",
                image: "/demo/04-display.png",
                href: "/s/crown-blade/display",
                badge: "TV Display",
                note: "Includes Now Serving, call chime, voice & music.",
              },
              {
                title: "Staff & Owner Operations Console",
                subtitle: "What your team uses every day",
                image: "/demo/05-console.png",
                href: "/s/crown-blade/admin",
                badge: "Admin View",
                note: "Demo Staff PIN: 1234 • Owner PIN: 0000",
              },
            ].map((ex) => (
              <Link
                key={ex.title}
                href={ex.href}
                className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs transition hover:border-[#113C2D] hover:shadow-md"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ex.image}
                    alt={ex.title}
                    className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#113C2D] shadow-xs">
                    {ex.badge}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900">
                      {ex.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {ex.subtitle}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
                    <span className="text-[11px] text-stone-500">{ex.note}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#113C2D]">
                      Open
                      <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Active Barbershop Directory (Controlled from /admin) */}
        {showActiveShops && shops.length > 0 && (
          <section id="workspaces" className="space-y-6">
            <div className="flex flex-col justify-between gap-2 border-b border-stone-200 pb-4 sm:flex-row sm:items-end">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone-500">
                  Shop Directory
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
              Simple Monthly Plans
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-900">
              Transparent Monthly Plans
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              No iPad, TV, or special hardware supplied. Run on any phone,
              tablet, laptop, or Smart TV browser you already own.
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
                    ["Shop Branches", "1 Shop", "1 Shop", "1 Shop", "Up to 5 Branches"],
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
                        <td className="bg-[#113C2D]/[0.02] px-5 py-3">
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
                      text: "Barbers is an online booking, walk-in QR queue, Lobby TV board, and sales tracking system built specifically for Malaysian barbershops.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "Do I need to buy an iPad or TV hardware from Barbers?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "No. You don't need to buy any special machine — just open Barbers on any smartphone, iPad, laptop, or Smart TV you already own.",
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
                a: "An online booking, walk-in QR queue, Lobby TV board, and sales tracking system built for Malaysian barbershops.",
              },
              {
                q: "Do I need to buy an iPad or TV hardware?",
                a: "No. You don't need to buy any special machine — just open Barbers on any smartphone, iPad, laptop, or Smart TV you already own.",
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

        {/* Closing Editorial CTA */}
        <section className="rounded-2xl bg-[#113C2D] px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Ready to make your barbershop easier to run?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/80">
            Get your own booking link, door QR queue, and Lobby TV screen live
            in 1 minute. Try free for 7 days — RM 0 upfront.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/onboarding?plan=trial"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#113C2D] transition hover:bg-stone-100"
            >
              Start 7-Day Free Trial
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#examples"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/10"
            >
              Try Live Examples First
            </a>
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
