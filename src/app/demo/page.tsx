"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Play,
  QrCode,
  Scissors,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/lib/i18n";

interface DemoSlide {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  image: string;
  hotspotX: string;
  hotspotY: string;
  hotspotLabel: string;
  bullets: string[];
  liveHref: string;
  liveLabel: string;
}

const SLIDES: DemoSlide[] = [
  {
    id: "home",
    step: "01",
    title: "Built for Malaysian Barbershops — Zero Hardware Cost",
    subtitle:
      "www.barbers.com.my runs 100% in any web browser on phones, iPads, laptops, and Smart TVs you already own.",
    image: "/demo/01-home.png?v=2",
    hotspotX: "22%",
    hotspotY: "46%",
    hotspotLabel: "Start 7-Day Free Trial",
    bullets: [
      "No expensive iPad POS or special TV box required",
      "7-Day Free Trial (RM 0) to test everything risk-free",
      "Starter (RM 49), Pro (RM 99), & Enterprise (RM 199)",
    ],
    liveHref: "/onboarding?plan=trial",
    liveLabel: "Start Free Trial",
  },
  {
    id: "checkin",
    step: "02",
    title: "Customer Scans QR — Sees Live Busy & Available Barbers",
    subtitle:
      "No app download needed. Customers see real-time chair availability, queue count, and estimated wait time.",
    image: "/demo/03-checkin.png?v=2",
    hotspotX: "28%",
    hotspotY: "72%",
    hotspotLabel: "Live Chair Status",
    bullets: [
      "Barbers with active cuts automatically show Busy + remaining mins",
      "Outside working hours, barbers automatically show Off",
      "Works smoothly on iPhone, Android, iPad, and desktop",
    ],
    liveHref: "/s/crown-blade",
    liveLabel: "Try Live Check-In",
  },
  {
    id: "booking",
    step: "03",
    title: "3-Step Booking + AI Haircut & Beard Style Recommender",
    subtitle:
      "Customers pick their service, choose a barber (or fastest available), and optionally get AI style suggestions sent to the barber.",
    image: "/demo/03b-booking-form.png?v=2",
    hotspotX: "72%",
    hotspotY: "20%",
    hotspotLabel: "Walk-In or Pre-Book Slot",
    bullets: [
      "Custom duration per service (default 30 mins, editable by owner)",
      "Advance Pre-Booking with conflict protection & 3h, 1h & 30m reminders",
      "AI Style note attaches directly to the barber's Floor card",
    ],
    liveHref: "/s/crown-blade#book-now",
    liveLabel: "Try 3-Step Booking",
  },
  {
    id: "display",
    step: "04",
    title: "Lobby TV Queue Board + Voice Call-Out & Ambience Music",
    subtitle:
      "Open on any Smart TV browser in fullscreen. Displays Now Serving, Up Next, optional voice call-out, Walk-In QR, and YouTube ambience.",
    image: "/demo/04-display.png?v=2",
    hotspotX: "74%",
    hotspotY: "74%",
    hotspotLabel: "YouTube TV Ambience",
    bullets: [
      "Live sync updates the TV automatically when barbers start or finish",
      "Optional voice call-out announces queue number, customer name & barber",
      "Staff can search & queue songs from the Console — auto-plays next track",
    ],
    liveHref: "/s/crown-blade/display",
    liveLabel: "Open Live TV Board",
  },
  {
    id: "console",
    step: "05",
    title: "Operations Console + Cash & DuitNow QR Checkout",
    subtitle:
      "Barbers start cuts in one tap, view customer Style Notes, and complete payment via Cash or the shop's own DuitNow QR.",
    image: "/demo/05-console.png?v=2",
    hotspotX: "36%",
    hotspotY: "24%",
    hotspotLabel: "Daily Cash vs QR Totals",
    bullets: [
      "PIN-locked Staff Console (default 1234) + separate Owner PIN (0000)",
      "Instant Cash vs DuitNow QR revenue tracking — 0% commission taken",
      "1-Month Inactive & AI-drafted WhatsApp promo messages",
    ],
    liveHref: "/s/crown-blade/admin",
    liveLabel: "Open Console (PIN: 1234)",
  },
  {
    id: "ranking",
    step: "06",
    title: "Owner-Only Top Barbers, Commission & CSV / PDF Export",
    subtitle:
      "Only the shop owner can unlock monthly sales, #1/#2/#3 barber revenue rankings, commission calculations, and one-click reports.",
    image: "/demo/06-owner-ranking.png?v=2",
    hotspotX: "78%",
    hotspotY: "22%",
    hotspotLabel: "Export CSV & Print PDF",
    bullets: [
      "Daily & Monthly sales totals reset accurately at midnight Malaysia time",
      "Ranks #1 Top Barber, #2 Second Barber, #3 Third Barber automatically",
      "Adjustable Commission % with instant Barber Payout & Shop Net",
    ],
    liveHref: "/s/crown-blade/admin",
    liveLabel: "View Owner Reports (PIN: 0000)",
  },
  {
    id: "onboarding",
    step: "07",
    title: "1-Minute Shop Setup + Automatic Email & Google SEO",
    subtitle:
      "Upload your logo, SSM details, phone, and email — and receive your shop booking link, TV board link & PINs automatically.",
    image: "/demo/02-onboarding.png?v=2",
    hotspotX: "50%",
    hotspotY: "38%",
    hotspotLabel: "Logo, SSM & Email Setup",
    bullets: [
      "Strict validation on phone numbers, SSM format, and email",
      "Automatic Welcome Email + Shop Links & PINs Email after activation",
      "Automatic Google SEO so nearby customers find your barbershop",
    ],
    liveHref: "/onboarding",
    liveLabel: "Register Your Barbershop",
  },
];

export default function PublicServiceDemoPage() {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const slide = SLIDES[index];

  const nextSlide = useCallback(() => {
    setIndex((i) => (i + 1) % SLIDES.length);
    setProgress(0);
  }, []);

  const prevSlide = useCallback(() => {
    setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length);
    setProgress(0);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const tick = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setIndex((i) => (i + 1) % SLIDES.length);
          return 0;
        }
        return p + 2;
      });
    }, 110);
    return () => clearInterval(tick);
  }, [playing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") nextSlide();
      else if (e.key === "ArrowLeft") prevSlide();
      else if (e.key === " ") {
        e.preventDefault();
        setPlaying((v) => !v);
      }
    };
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [nextSlide, prevSlide]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
      <style>{`
        @keyframes demoKenBurns {
          0% { transform: scale(1) translate3d(0, 0, 0); }
          50% { transform: scale(1.035) translate3d(-0.8%, -0.8%, 0); }
          100% { transform: scale(1) translate3d(0, 0, 0); }
        }
        .demo-ken-burns {
          animation: demoKenBurns 11s ease-in-out infinite;
        }
      `}</style>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#113C2D] text-white">
                <Scissors className="h-3.5 w-3.5" />
              </div>
              <div>
                <div className="text-xs font-bold text-stone-900">
                  {t("Barbers — How It Works", "Barbers — Cara Ia Berfungsi")}
                </div>
                <div className="text-[10px] text-stone-500">
                  www.barbers.com.my •{" "}
                  {t(
                    "Interactive Walkthrough (Crown & Blade Demo)",
                    "Panduan Interaktif (Demo Crown & Blade)"
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  {t("Pause", "Jeda")}
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  {t("Auto-Play", "Main Auto")}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {isFullscreen
                  ? t("Exit", "Keluar")
                  : t("Fullscreen", "Skrin Penuh")}
              </span>
            </button>
            <Link
              href="/onboarding?plan=trial"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0C2C21]"
            >
              {t("Start Free Trial", "Cuba Percuma")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Main Animated Stage */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-8 flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </div>
              <div className="rounded-md border border-stone-200 bg-white px-3 py-0.5 font-mono text-[11px] text-stone-500">
                www.barbers.com.my{slide.liveHref.split("#")[0]}
              </div>
              <div className="font-mono text-[11px] font-semibold text-[#113C2D]">
                {slide.step} / 0{SLIDES.length}
              </div>
            </div>

            <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={slide.id}
                src={slide.image}
                alt={slide.title}
                className="demo-ken-burns h-full w-full object-cover object-top transition-opacity duration-500"
              />
              <div
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-700"
                style={{ left: slide.hotspotX, top: slide.hotspotY }}
              >
                <div className="relative flex items-center gap-2">
                  <span className="relative flex h-5 w-5 items-center justify-center">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#113C2D] opacity-60" />
                    <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-[#113C2D] shadow-md" />
                  </span>
                  <span className="whitespace-nowrap rounded-lg bg-[#113C2D]/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-md backdrop-blur-xs">
                    {slide.hotspotLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="h-1 w-full bg-stone-100">
              <div
                className="h-full bg-[#113C2D] transition-all duration-100"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="flex items-center justify-between px-4 py-3">
              <button
                type="button"
                onClick={prevSlide}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {t("Previous", "Sebelumnya")}
              </button>
              <div className="flex items-center gap-1.5">
                {SLIDES.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setIndex(i);
                      setProgress(0);
                    }}
                    aria-label={`Slide ${i + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      i === index
                        ? "w-6 bg-[#113C2D]"
                        : "w-2 bg-stone-300 hover:bg-stone-400"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={nextSlide}
                className="inline-flex items-center gap-1 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0C2C21]"
              >
                {t("Next", "Seterusnya")}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#113C2D]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#113C2D]">
                <Sparkles className="h-3 w-3" />
                Step {slide.step} of 0{SLIDES.length}
              </div>
              <h1 className="text-xl font-bold leading-snug text-stone-900">
                {slide.title}
              </h1>
              <p className="text-xs leading-relaxed text-stone-600">
                {slide.subtitle}
              </p>
              <div className="space-y-2.5 border-t border-stone-100 pt-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  Key Benefits for Your Shop
                </div>
                <ul className="space-y-2">
                  {slide.bullets.map((b) => (
                    <li
                      key={b}
                      className="flex items-start gap-2 text-xs text-stone-700"
                    >
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#113C2D]" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-6 space-y-2.5 border-t border-stone-100 pt-4">
              <Link
                href={slide.liveHref}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#113C2D] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
              >
                {slide.liveLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <div className="text-center text-[11px] text-stone-400">
                Tip: Use ← → arrow keys or Space to pause
              </div>
            </div>
          </div>
        </div>

        {/* Storyboard Thumbnails */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setIndex(i);
                setProgress(0);
              }}
              className={`group overflow-hidden rounded-xl border bg-white text-left transition ${
                i === index
                  ? "border-[#113C2D] ring-2 ring-[#113C2D]/20"
                  : "border-stone-200 hover:border-stone-300"
              }`}
            >
              <div className="aspect-[16/10] overflow-hidden bg-stone-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.image}
                  alt={s.title}
                  className="h-full w-full object-cover object-top transition group-hover:scale-105"
                />
              </div>
              <div className="p-2">
                <div className="font-mono text-[10px] font-bold text-[#113C2D]">
                  STEP {s.step}
                </div>
                <div className="line-clamp-1 text-[11px] font-medium text-stone-800">
                  {s.hotspotLabel}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Quick Live Sandbox Links */}
        <div className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-4">
          <Link
            href="/s/crown-blade"
            className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs font-semibold text-stone-900 transition hover:border-[#113C2D]"
          >
            <QrCode className="h-4 w-4 text-[#113C2D]" />
            Crown &amp; Blade Check-In
          </Link>
          <Link
            href="/s/crown-blade/display"
            className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs font-semibold text-stone-900 transition hover:border-[#113C2D]"
          >
            <Monitor className="h-4 w-4 text-[#113C2D]" />
            Lobby TV Queue Board
          </Link>
          <Link
            href="/s/crown-blade/admin"
            className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs font-semibold text-stone-900 transition hover:border-[#113C2D]"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#113C2D]" />
            Operations Console (1234)
          </Link>
          <Link
            href="/onboarding?plan=trial"
            className="flex items-center gap-3 rounded-xl bg-[#113C2D] p-3.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
          >
            <Scissors className="h-4 w-4" />
            Start 7-Day Free Trial
          </Link>
        </div>
      </main>
    </div>
  );
}
