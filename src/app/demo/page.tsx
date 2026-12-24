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
  Video,
  Download,
} from "lucide-react";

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
      "barbers.com.my runs 100% in any web browser on phones, iPads, laptops, and Smart TVs you already own.",
    image: "/demo/01-home.png",
    hotspotX: "22%",
    hotspotY: "46%",
    hotspotLabel: "Start 7-Day Free Trial",
    bullets: [
      "No expensive iPad POS or proprietary TV box required",
      "7-Day Free Trial (RM 0) to test everything risk-free",
      "Starter (RM 49), Pro (RM 99), & Enterprise (RM 199)",
    ],
    liveHref: "/onboarding?plan=trial",
    liveLabel: "Open Registration",
  },
  {
    id: "checkin",
    step: "02",
    title: "Customer Scans QR — Sees Live Busy & Available Barbers",
    subtitle:
      "No app download needed. Customers see real-time chair availability, queue count, and estimated wait time.",
    image: "/demo/03-checkin.png",
    hotspotX: "28%",
    hotspotY: "72%",
    hotspotLabel: "Live Chair Status",
    bullets: [
      "Barbers with active cuts automatically show Busy + remaining mins",
      "Outside working hours, barbers automatically show Off",
      "Works smoothly on iPhone, Android, iPad, and desktop",
    ],
    liveHref: "/s/amigos5",
    liveLabel: "Try Live Check-In",
  },
  {
    id: "booking",
    step: "03",
    title: "3-Step Booking + AI Haircut & Beard Style Recommender",
    subtitle:
      "Customers pick their service, choose a barber (or fastest available), and optionally get AI style suggestions sent to the barber.",
    image: "/demo/03b-booking-form.png",
    hotspotX: "72%",
    hotspotY: "20%",
    hotspotLabel: "Walk-In or Pre-Book Slot",
    bullets: [
      "Custom duration per service (default 30 mins, editable by owner)",
      "Advance Pre-Booking with automatic 3h, 1h & 30m WhatsApp reminders",
      "AI Style note attaches directly to the barber's Floor card",
    ],
    liveHref: "/s/amigos5#book-now",
    liveLabel: "Try 3-Step Booking",
  },
  {
    id: "display",
    step: "04",
    title: "Lobby TV Queue Board + Built-In Ambience Music",
    subtitle:
      "Open on any Smart TV browser in fullscreen. Displays Now Serving, Up Next, Walk-In QR, and auto-playing YouTube ambience.",
    image: "/demo/04-display.png",
    hotspotX: "74%",
    hotspotY: "74%",
    hotspotLabel: "YouTube TV Ambience",
    bullets: [
      "Live sync updates the TV automatically when barbers start or finish",
      "Fullscreen TV mode with zero clutter",
      "Staff can search & queue songs from the Console — auto-plays next related track",
    ],
    liveHref: "/s/amigos5/display",
    liveLabel: "Open Live TV Board",
  },
  {
    id: "console",
    step: "05",
    title: "Operations Console + Cash & DuitNow QR Checkout",
    subtitle:
      "Barbers start cuts in one tap, view customer Style Notes, and complete payment via Cash or the shop's own DuitNow QR.",
    image: "/demo/05-console.png",
    hotspotX: "36%",
    hotspotY: "24%",
    hotspotLabel: "Daily Cash vs QR Totals",
    bullets: [
      "PIN-locked Staff Console (default 1234) + separate Owner PIN (0000)",
      "Instant Cash vs DuitNow QR revenue tracking — 0% commission taken by Barbers",
      "1-Month Inactive & AI-drafted WhatsApp promo campaigns",
    ],
    liveHref: "/s/amigos5/admin",
    liveLabel: "Open Console (PIN: 1234)",
  },
  {
    id: "ranking",
    step: "06",
    title: "Owner-Only Top Barbers, Commission & CSV / PDF Export",
    subtitle:
      "Only the shop owner can unlock monthly sales, #1/#2/#3 barber revenue rankings, commission calculations, and one-click reports.",
    image: "/demo/06-owner-ranking.png",
    hotspotX: "78%",
    hotspotY: "22%",
    hotspotLabel: "Export CSV & Print PDF",
    bullets: [
      "Daily & Monthly sales totals reset accurately at midnight Malaysia time",
      "Ranks #1 Top Barber, #2 Second Barber, #3 Third Barber automatically",
      "Adjustable Commission % with instant Barber Payout & Shop Net",
    ],
    liveHref: "/s/amigos5/admin",
    liveLabel: "View Owner Reports (PIN: 0000)",
  },
  {
    id: "onboarding",
    step: "07",
    title: "1-Minute Shop Setup + Instant Email Onboarding",
    subtitle:
      "Barbershops upload their logo, SSM details, phone, and email — and receive their workspace links & PINs automatically.",
    image: "/demo/02-onboarding.png",
    hotspotX: "50%",
    hotspotY: "38%",
    hotspotLabel: "Logo, SSM & Email Verification",
    bullets: [
      "Strict validation on phone numbers, SSM format, and email",
      "Automatic Welcome Email + Links & PINs Email after activation",
      "Automatic Google SEO & LocalBusiness BarberShop schema per shop",
    ],
    liveHref: "/onboarding",
    liveLabel: "Register a Shop",
  },
];

export default function ClientDemoPage() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [adAspect, setAdAspect] = useState<"9x16" | "16x9">("9x16");
  const [recordingAd, setRecordingAd] = useState(false);
  const [adProgress, setAdProgress] = useState(0);
  const [adVideoUrl, setAdVideoUrl] = useState<string | null>(null);
  const [adExt, setAdExt] = useState<"mp4" | "webm">("mp4");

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

  const handleGenerateAdVideo = async () => {
    if (recordingAd) return;
    setRecordingAd(true);
    setAdProgress(0);
    if (adVideoUrl) {
      URL.revokeObjectURL(adVideoUrl);
      setAdVideoUrl(null);
    }

    try {
      const width = adAspect === "9x16" ? 1080 : 1920;
      const height = adAspect === "9x16" ? 1920 : 1080;
      const isPortrait = height > width;

      const loaded = await Promise.all(
        SLIDES.map(
          (s) =>
            new Promise<DemoSlide & { el: HTMLImageElement }>((res, rej) => {
              const im = new Image();
              im.onload = () => res({ ...s, el: im });
              im.onerror = rej;
              im.src = s.image;
            })
        )
      );

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const mime = MediaRecorder.isTypeSupported("video/mp4;codecs=avc1")
        ? "video/mp4;codecs=avc1"
        : MediaRecorder.isTypeSupported("video/mp4")
          ? "video/mp4"
          : "video/webm";
      setAdExt(mime.includes("mp4") ? "mp4" : "webm");

      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 4_000_000,
      });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise<void>((res) => {
        recorder.onstop = () => res();
      });

      const sceneMs = 2600;
      const totalMs = loaded.length * sceneMs;
      recorder.start(100);
      const start = performance.now();

      while (true) {
        const elapsed = performance.now() - start;
        if (elapsed >= totalMs) break;
        setAdProgress(Math.min(99, Math.round((elapsed / totalMs) * 100)));

        const idx = Math.min(loaded.length - 1, Math.floor(elapsed / sceneMs));
        const localT = (elapsed % sceneMs) / sceneMs;
        const sc = loaded[idx];

        ctx.fillStyle = "#F7F6F2";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#113C2D";
        ctx.fillRect(0, 0, canvas.width, isPortrait ? 130 : 88);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = isPortrait
          ? "bold 40px system-ui, sans-serif"
          : "bold 32px system-ui, sans-serif";
        ctx.fillText(
          "Barbers  •  barbers.com.my",
          isPortrait ? 54 : 56,
          isPortrait ? 78 : 56
        );

        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.beginPath();
        ctx.roundRect(
          canvas.width - (isPortrait ? 230 : 210),
          isPortrait ? 40 : 24,
          160,
          44,
          22
        );
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 22px monospace";
        ctx.fillText(
          `STEP ${sc.step} / 0${loaded.length}`,
          canvas.width - (isPortrait ? 210 : 190),
          isPortrait ? 70 : 54
        );

        const textTop = isPortrait ? 215 : 155;
        ctx.fillStyle = "#113C2D";
        ctx.font = "bold 24px system-ui, sans-serif";
        ctx.fillText(sc.hotspotLabel.toUpperCase(), 56, textTop);

        ctx.fillStyle = "#1C1917";
        ctx.font = isPortrait
          ? "bold 48px system-ui, sans-serif"
          : "bold 40px system-ui, sans-serif";
        ctx.fillText(sc.title.slice(0, 42), 56, textTop + (isPortrait ? 64 : 50));

        ctx.fillStyle = "#57534E";
        ctx.font = isPortrait
          ? "28px system-ui, sans-serif"
          : "24px system-ui, sans-serif";
        ctx.fillText(sc.bullets[0] ?? sc.subtitle, 56, textTop + (isPortrait ? 112 : 90));

        const frameX = 56;
        const frameY = isPortrait ? 390 : 275;
        const frameW = canvas.width - 112;
        const frameH = isPortrait ? 1170 : 670;

        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.12)";
        ctx.shadowBlur = 32;
        ctx.shadowOffsetY = 12;
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(frameX, frameY, frameW, frameH, 24);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(frameX, frameY, frameW, frameH, 24);
        ctx.clip();

        const zoom = 1 + 0.05 * Math.sin(localT * Math.PI);
        const imgAspect = sc.el.width / sc.el.height;
        const boxAspect = frameW / frameH;
        let drawW = 0;
        let drawH = 0;
        if (imgAspect > boxAspect) {
          drawW = frameW * zoom;
          drawH = drawW / imgAspect;
        } else {
          drawH = frameH * zoom;
          drawW = drawH * imgAspect;
        }
        const dx = frameX + (frameW - drawW) / 2;
        const dy = frameY + (frameH - drawH) / 2;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(frameX, frameY, frameW, frameH);
        ctx.drawImage(sc.el, dx, dy, drawW, drawH);

        const hxNum = parseFloat(sc.hotspotX) / 100;
        const hyNum = parseFloat(sc.hotspotY) / 100;
        const px = dx + drawW * hxNum;
        const py = dy + drawH * hyNum;
        const pulse = 18 + 14 * Math.abs(Math.sin(localT * Math.PI * 3));
        ctx.beginPath();
        ctx.arc(px, py, pulse, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(17, 60, 45, 0.25)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.fillStyle = "#113C2D";
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#FFFFFF";
        ctx.stroke();

        ctx.restore();

        const ctaY = canvas.height - (isPortrait ? 250 : 96);
        ctx.fillStyle = "#113C2D";
        ctx.beginPath();
        ctx.roundRect(56, ctaY, canvas.width - 112, isPortrait ? 130 : 68, 18);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = isPortrait
          ? "bold 36px system-ui, sans-serif"
          : "bold 26px system-ui, sans-serif";
        ctx.fillText(
          "Start 7-Day Free Trial  →  barbers.com.my",
          isPortrait ? 145 : 88,
          ctaY + (isPortrait ? 78 : 44)
        );

        ctx.fillStyle = "#E7E5E4";
        ctx.fillRect(0, canvas.height - 10, canvas.width, 10);
        ctx.fillStyle = "#113C2D";
        ctx.fillRect(0, canvas.height - 10, canvas.width * (elapsed / totalMs), 10);

        await new Promise((r) => setTimeout(r, 33));
      }

      recorder.stop();
      await done;
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      setAdVideoUrl(url);
      setAdProgress(100);
    } finally {
      setRecordingAd(false);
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
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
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
                  Barbers — Interactive Client Presentation
                </div>
                <div className="text-[10px] text-stone-500">
                  barbers.com.my • Real Screenshots &amp; Animated Walkthrough
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Auto-Play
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
                {isFullscreen ? "Exit" : "Present"}
              </span>
            </button>
            <Link
              href="/onboarding?plan=trial"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0C2C21]"
            >
              Start Free Trial
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Main Animated Stage */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Animated Screen Player */}
          <div className="lg:col-span-8 flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            {/* Browser Top Bar */}
            <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </div>
              <div className="rounded-md border border-stone-200 bg-white px-3 py-0.5 font-mono text-[11px] text-stone-500">
                barbers.com.my{slide.liveHref.split("#")[0]}
              </div>
              <div className="font-mono text-[11px] font-semibold text-[#113C2D]">
                {slide.step} / 0{SLIDES.length}
              </div>
            </div>

            {/* Real Screenshot + Animated Pan/Zoom + Hotspot */}
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={slide.id}
                src={slide.image}
                alt={slide.title}
                className="demo-ken-burns h-full w-full object-cover object-top transition-opacity duration-500"
              />

              {/* Animated Hotspot Pointer */}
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

            {/* Progress Bar */}
            <div className="h-1 w-full bg-stone-100">
              <div
                className="h-full bg-[#113C2D] transition-all duration-100"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Player Controls */}
            <div className="flex items-center justify-between px-4 py-3">
              <button
                type="button"
                onClick={prevSlide}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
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
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Client Explanation Panel */}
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

        {/* Export Promo Ad Video (TikTok / Reels / YouTube / FB Ads) */}
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#113C2D] text-white">
                <Video className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-stone-900">
                  Export Promo Ad Video (For TikTok, Reels &amp; Facebook Ads)
                </h2>
                <p className="mt-0.5 text-xs text-stone-500">
                  Generate an 18-second animated MP4 video using your real
                  screenshots — ready to post as an ad to gain barbershop clients.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={adAspect}
                onChange={(e) => setAdAspect(e.target.value as "9x16" | "16x9")}
                disabled={recordingAd}
                className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800 focus:border-[#113C2D] focus:outline-none"
              >
                <option value="9x16">9:16 Vertical (TikTok / Reels / Shorts)</option>
                <option value="16x9">16:9 Widescreen (FB Feed / YouTube)</option>
              </select>
              <button
                type="button"
                disabled={recordingAd}
                onClick={handleGenerateAdVideo}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
              >
                <Video className="h-3.5 w-3.5" />
                {recordingAd ? `Rendering Video (${adProgress}%)...` : "Generate Ad Video"}
              </button>
            </div>
          </div>

          {recordingAd && (
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                className="h-full bg-[#113C2D] transition-all duration-200"
                style={{ width: `${adProgress}%` }}
              />
            </div>
          )}

          {adVideoUrl && (
            <div className="mt-5 flex flex-col items-start gap-4 border-t border-stone-200 pt-5 sm:flex-row sm:items-center">
              <video
                src={adVideoUrl}
                controls
                className="max-h-72 rounded-xl border border-stone-200 bg-black"
              />
              <div className="space-y-2">
                <div className="text-xs font-semibold text-emerald-700">
                  Your Ad Video is Ready!
                </div>
                <p className="text-xs text-stone-500">
                  Download this {adAspect === "9x16" ? "1080×1920 vertical" : "1920×1080 widescreen"}{" "}
                  video and upload it directly to TikTok Ads, Meta Ads Manager, or
                  WhatsApp Status.
                </p>
                <a
                  href={adVideoUrl}
                  download={`barbers-ad-${adAspect}.${adExt}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download {adAspect.toUpperCase()} Video (.{adExt})
                </a>
              </div>
            </div>
          )}
        </section>

        {/* Quick Live Sandbox Links */}
        <div className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-4">
          <Link
            href="/s/amigos5"
            className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs font-semibold text-stone-900 transition hover:border-[#113C2D]"
          >
            <QrCode className="h-4 w-4 text-[#113C2D]" />
            Customer QR Check-In
          </Link>
          <Link
            href="/s/amigos5/display"
            className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs font-semibold text-stone-900 transition hover:border-[#113C2D]"
          >
            <Monitor className="h-4 w-4 text-[#113C2D]" />
            Lobby TV Queue Board
          </Link>
          <Link
            href="/s/amigos5/admin"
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
