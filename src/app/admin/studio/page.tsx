"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Copy,
  Check,
  Image as ImageIcon,
  Square,
  Lock,
  ShieldCheck,
} from "lucide-react";
import {
  AD_CAMPAIGNS,
  getVoiceoverUrl,
  type AdCampaignId,
  type AdLang,
} from "@/lib/adCampaigns";
import { FEATURE_ADS, type FeatureAdItem } from "@/lib/featureAds";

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
    liveHref: "/crown-blade",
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
      "Conflict-proof Advance Pre-Booking with 3h, 1h & 30m WhatsApp reminders",
      "AI Style note attaches directly to the barber's Floor card",
    ],
    liveHref: "/crown-blade#book-now",
    liveLabel: "Try 3-Step Booking",
  },
  {
    id: "display",
    step: "04",
    title: "Lobby TV Queue Board + Voice Call-Out & Ambience Music",
    subtitle:
      "Open on any Smart TV browser in fullscreen. Displays Now Serving, Up Next, optional voice call-out, Walk-In QR, and YouTube ambience.",
    image: "/demo/04-display.png",
    hotspotX: "74%",
    hotspotY: "74%",
    hotspotLabel: "YouTube TV Ambience",
    bullets: [
      "Live sync updates the TV automatically when barbers start or finish",
      "Optional voice call-out announces queue number, customer name & barber",
      "Staff can search & queue songs from the Console — auto-plays next track",
    ],
    liveHref: "/crown-blade/display",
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
    liveHref: "/crown-blade/admin",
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
    liveHref: "/crown-blade/admin",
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
  const [pin, setPin] = useState("");
  const [unlockedPin, setUnlockedPin] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = sessionStorage.getItem("barbers_platform_pin");
        if (saved) setUnlockedPin(saved);
      } catch {
        // Ignore storage error
      }
    });
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setVerifying(true);
    try {
      const res = await fetch("/api/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify_pin", pin }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setAuthError(data.error ?? "Invalid Super-Admin PIN.");
        return;
      }
      sessionStorage.setItem("barbers_platform_pin", pin);
      setUnlockedPin(pin);
      setPin("");
    } catch {
      setAuthError("Network error.");
    } finally {
      setVerifying(false);
    }
  };

  const [studioTab, setStudioTab] = useState<"ads" | "features" | "deck">("ads");
  const [featureFormat, setFeatureFormat] = useState<"9x16" | "4x5">("9x16");
  const [featureBusyId, setFeatureBusyId] = useState<string | null>(null);
  const [featureBusyKind, setFeatureBusyKind] = useState<"photo" | "video" | null>(null);
  const [copiedFeatureId, setCopiedFeatureId] = useState<string | null>(null);

  // Interactive Walkthrough Deck state
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Voice-Over Video Ad Studio state
  const [campaignId, setCampaignId] = useState<AdCampaignId>("soft-launch");
  const [adAspect, setAdAspect] = useState<"9x16" | "16x9">("9x16");
  const [adLang, setAdLang] = useState<AdLang>("en");
  const [includeVoiceover, setIncludeVoiceover] = useState(true);
  const [includeMusic, setIncludeMusic] = useState(true);
  const [adWhatsapp, setAdWhatsapp] = useState("");
  const [recordingAd, setRecordingAd] = useState(false);
  const [adProgress, setAdProgress] = useState(0);
  const [adStatus, setAdStatus] = useState("");
  const [adVideoUrl, setAdVideoUrl] = useState<string | null>(null);
  const [adExt, setAdExt] = useState<"mp4" | "webm">("mp4");
  const [adError, setAdError] = useState<string | null>(null);

  // Live audio preview state
  const [previewPlayingIdx, setPreviewPlayingIdx] = useState<number | "outro" | null>(null);
  const previewAbortRef = useRef(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const slide = SLIDES[index];
  const activeCampaign =
    AD_CAMPAIGNS.find((c) => c.id === campaignId) ?? AD_CAMPAIGNS[0];
  const campaignMeta = activeCampaign.meta[adLang];

  const stopPreview = useCallback(() => {
    previewAbortRef.current = true;
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.src = "";
      previewAudioRef.current = null;
    }
    setPreviewPlayingIdx(null);
  }, []);

  useEffect(() => {
    return () => {
      stopPreview();
    };
  }, [stopPreview, campaignId, adLang]);

  const handlePlayVoicePreview = async () => {
    if (previewPlayingIdx !== null) {
      stopPreview();
      return;
    }
    previewAbortRef.current = false;
    const keys: Array<number | "outro"> = [
      ...activeCampaign.scenes.map((_, i) => i),
      "outro",
    ];
    for (const key of keys) {
      if (previewAbortRef.current) break;
      setPreviewPlayingIdx(key);
      const url = getVoiceoverUrl(activeCampaign.id, adLang, key);
      await new Promise<void>((resolve) => {
        const audio = new Audio(url);
        previewAudioRef.current = audio;
        audio.onended = () => resolve();
        audio.onerror = () => resolve();
        void audio.play().catch(() => resolve());
      });
    }
    setPreviewPlayingIdx(null);
    previewAudioRef.current = null;
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(campaignMeta.socialCaption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const drawFeatureCanvasFrame = (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    item: FeatureAdItem,
    lang: AdLang,
    img: HTMLImageElement,
    animT = 1
  ) => {
    const copy = item.copy[lang];
    const isTall = h > 1500;
    const pad = 56;
    const rightSafe = isTall ? 120 : 56;
    const contentW = w - pad - rightSafe;

    // Warm cream background
    ctx.fillStyle = "#F7F6F2";
    ctx.fillRect(0, 0, w, h);

    // Top emerald header banner (positioned below TikTok/Reels top UI bar in 9:16)
    const topOffset = isTall ? 210 : 42;
    const headerH = isTall ? 535 : 335;
    ctx.fillStyle = "#113C2D";
    ctx.fillRect(0, 0, w, headerH);

    // Brand + Badge pill
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.roundRect(pad, topOffset, Math.min(500, contentW), 42, 21);
    ctx.fill();
    ctx.fillStyle = "#A7F3D0";
    ctx.font = "700 19px system-ui, -apple-system, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(copy.badge, pad + 18, topOffset + 21);

    // Headline (word-wrapped)
    ctx.fillStyle = "#FFFFFF";
    ctx.font = isTall
      ? "800 42px system-ui, -apple-system, sans-serif"
      : "800 38px system-ui, -apple-system, sans-serif";
    ctx.textBaseline = "top";
    const words = copy.headline.split(" ");
    let line = "";
    let yPos = topOffset + 62;
    const lineH = isTall ? 50 : 46;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > contentW && line) {
        ctx.fillText(line, pad, yPos);
        line = word;
        yPos += lineH;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, pad, yPos);
      yPos += lineH;
    }

    // Subline
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "500 23px system-ui, -apple-system, sans-serif";
    const subWords = copy.subline.split(" ");
    let subLine = "";
    let subY = yPos + 10;
    for (const sw of subWords) {
      const test = subLine ? `${subLine} ${sw}` : sw;
      if (ctx.measureText(test).width > contentW && subLine) {
        ctx.fillText(subLine, pad, subY);
        subLine = sw;
        subY += 30;
      } else {
        subLine = test;
      }
    }
    if (subLine) ctx.fillText(subLine, pad, subY);

    // Screenshot card with subtle zoom (kept inside TikTok/Reels safe area)
    const cardTop = headerH + 28;
    const cardW = w - pad - (isTall ? 110 : pad);
    const cardH = isTall ? 520 : 470;
    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    ctx.shadowColor = "rgba(0,0,0,0.12)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.beginPath();
    ctx.roundRect(pad, cardTop, cardW, cardH, 24);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pad, cardTop, cardW, cardH, 24);
    ctx.clip();
    const scaleBase = Math.max(cardW / img.width, cardH / img.height);
    const zoom = 1 + 0.05 * Math.sin(animT * Math.PI);
    const drawW = img.width * scaleBase * zoom;
    const drawH = img.height * scaleBase * zoom;
    ctx.drawImage(
      img,
      pad + (cardW - drawW) / 2,
      cardTop + (cardH - drawH) / 2,
      drawW,
      drawH
    );
    ctx.restore();

    ctx.strokeStyle = "#E7E5E4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(pad, cardTop, cardW, cardH, 24);
    ctx.stroke();

    // 3 Feature Bullets (above bottom CTA & TikTok caption safe zone)
    let bulletY = cardTop + cardH + (isTall ? 34 : 26);
    const bulletStep = isTall ? 64 : 58;
    copy.bullets.forEach((b, idx) => {
      const revealThreshold = idx * 0.14;
      const alpha =
        animT >= 1
          ? 1
          : Math.min(1, Math.max(0.25, (animT - revealThreshold) / 0.16));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#113C2D";
      ctx.beginPath();
      ctx.arc(pad + 16, bulletY + 16, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 17px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✓", pad + 16, bulletY + 16);

      ctx.textAlign = "left";
      ctx.fillStyle = "#1C1917";
      ctx.font = isTall
        ? "600 24px system-ui, -apple-system, sans-serif"
        : "600 23px system-ui, -apple-system, sans-serif";
      ctx.fillText(b, pad + 44, bulletY + 16);
      ctx.restore();
      bulletY += bulletStep;
    });

    // Bottom CTA bar — lifted up to clear TikTok/IG Reels bottom caption & nav safe zone
    const footerH = isTall ? 132 : 116;
    const footerY = isTall ? bulletY + 18 : h - footerH - 36;
    ctx.fillStyle = "#113C2D";
    ctx.beginPath();
    ctx.roundRect(pad, footerY, cardW, footerH, 22);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = isTall
      ? "800 30px system-ui, -apple-system, sans-serif"
      : "800 28px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "Start 7-Day Free Trial • RM 0 Upfront",
      pad + cardW / 2,
      footerY + footerH * 0.36
    );
    ctx.fillStyle = "#A7F3D0";
    ctx.font = "700 24px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText("www.barbers.com.my", pad + cardW / 2, footerY + footerH * 0.72);
    ctx.textAlign = "left";
  };

  const loadFeatureImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Failed to load screenshot"));
      img.src = src;
    });

  const handleDownloadFeaturePhoto = async (item: FeatureAdItem) => {
    setFeatureBusyId(item.id);
    setFeatureBusyKind("photo");
    try {
      const img = await loadFeatureImage(item.image);
      const w = 1080;
      const h = featureFormat === "9x16" ? 1920 : 1350;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      drawFeatureCanvasFrame(ctx, w, h, item, adLang, img, 1);
      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `barbers-feature-${item.id}-${adLang}-${featureFormat}.png`;
      a.click();
    } finally {
      setFeatureBusyId(null);
      setFeatureBusyKind(null);
    }
  };

  const handleDownloadFeatureVideo = async (item: FeatureAdItem) => {
    if (typeof MediaRecorder === "undefined") return;
    setFeatureBusyId(item.id);
    setFeatureBusyKind("video");
    try {
      const img = await loadFeatureImage(item.image);
      const w = 1080;
      const h = featureFormat === "9x16" ? 1920 : 1350;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const stream = canvas.captureStream(30);
      const mimeType =
        [
          "video/mp4;codecs=avc1",
          "video/mp4",
          "video/webm;codecs=vp9",
          "video/webm",
        ].find((m) => MediaRecorder.isTypeSupported(m)) ?? "video/webm";
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 6_000_000,
      });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const done = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });

      const durationMs = 7000;
      const start = performance.now();
      recorder.start(250);

      await new Promise<void>((resolve) => {
        const tick = (now: number) => {
          const elapsed = now - start;
          const t = Math.min(1, elapsed / durationMs);
          drawFeatureCanvasFrame(ctx, w, h, item, adLang, img, t);
          if (t < 1) {
            requestAnimationFrame(tick);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(tick);
      });

      recorder.stop();
      await done;
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const ext = mimeType.includes("mp4") ? "mp4" : "webm";
      const a = document.createElement("a");
      a.href = url;
      a.download = `barbers-feature-${item.id}-${adLang}-${featureFormat}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } finally {
      setFeatureBusyId(null);
      setFeatureBusyKind(null);
    }
  };

  const nextSlide = useCallback(() => {
    setIndex((i) => (i + 1) % SLIDES.length);
    setProgress(0);
  }, []);

  const prevSlide = useCallback(() => {
    setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length);
    setProgress(0);
  }, []);

  useEffect(() => {
    if (!playing || studioTab !== "deck") return;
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
  }, [playing, studioTab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (studioTab !== "deck") return;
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
  }, [nextSlide, prevSlide, studioTab]);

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
    stopPreview();
    setRecordingAd(true);
    setAdProgress(0);
    setAdError(null);
    setAdStatus("Loading screenshots & voice-over tracks...");
    if (adVideoUrl) {
      URL.revokeObjectURL(adVideoUrl);
      setAdVideoUrl(null);
    }

    let audioCtx: AudioContext | null = null;
    try {
      const width = adAspect === "9x16" ? 1080 : 1920;
      const height = adAspect === "9x16" ? 1920 : 1080;
      const isPortrait = height > width;
      const cleanWa = adWhatsapp.replace(/[^0-9]/g, "");

      const drawWrappedText = (
        context: CanvasRenderingContext2D,
        text: string,
        x: number,
        y: number,
        maxWidth: number,
        lineHeight: number,
        maxLines: number
      ) => {
        const words = text.split(" ");
        let line = "";
        let drawn = 0;
        for (let n = 0; n < words.length; n++) {
          const testLine = line ? `${line} ${words[n]}` : words[n];
          if (context.measureText(testLine).width > maxWidth && line) {
            context.fillText(line, x, y + drawn * lineHeight);
            drawn++;
            line = words[n];
            if (drawn >= maxLines - 1) {
              break;
            }
          } else {
            line = testLine;
          }
        }
        if (drawn < maxLines && line) {
          context.fillText(line, x, y + drawn * lineHeight);
        }
      };

      // Load all campaign scene images
      const loadedScenes = await Promise.all(
        activeCampaign.scenes.map(
          (s) =>
            new Promise<typeof s & { el: HTMLImageElement }>((res, rej) => {
              const im = new Image();
              im.onload = () => res({ ...s, el: im });
              im.onerror = () => rej(new Error(`Failed to load ${s.image}`));
              im.src = s.image;
            })
        )
      );

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const canvasStream = canvas.captureStream(30);
      let combinedStream: MediaStream = canvasStream;
      let dest: MediaStreamAudioDestinationNode | null = null;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;

      if ((includeVoiceover || includeMusic) && AudioCtx) {
        audioCtx = new AudioCtx();
        if (audioCtx.state === "suspended") {
          await audioCtx.resume().catch(() => {});
        }
        dest = audioCtx.createMediaStreamDestination();
      }

      // Decode voice-over tracks when enabled
      const voBuffers: Array<AudioBuffer | null> = [];
      let outroBuffer: AudioBuffer | null = null;

      if (includeVoiceover && audioCtx) {
        const keys: Array<number | "outro"> = [
          ...loadedScenes.map((_, i) => i),
          "outro",
        ];
        const decoded = await Promise.all(
          keys.map(async (key) => {
            try {
              const res = await fetch(
                getVoiceoverUrl(activeCampaign.id, adLang, key)
              );
              if (!res.ok) return null;
              const arr = await res.arrayBuffer();
              return await audioCtx!.decodeAudioData(arr);
            } catch {
              return null;
            }
          })
        );
        for (let i = 0; i < loadedScenes.length; i++) {
          voBuffers.push(decoded[i]);
        }
        outroBuffer = decoded[loadedScenes.length] ?? null;
      }

      // Build exact timeline locked to voice-over durations
      const sceneRanges: Array<{ startMs: number; endMs: number; durMs: number }> = [];
      let cursorMs = 0;
      for (let i = 0; i < loadedScenes.length; i++) {
        const buf = voBuffers[i];
        const durMs = buf
          ? Math.max(3000, Math.ceil(buf.duration * 1000) + 550)
          : 2800;
        sceneRanges.push({ startMs: cursorMs, endMs: cursorMs + durMs, durMs });
        cursorMs += durMs;
      }
      const outroStartMs = cursorMs;
      const outroDurMs = outroBuffer
        ? Math.max(3200, Math.ceil(outroBuffer.duration * 1000) + 750)
        : 3200;
      const totalMs = outroStartMs + outroDurMs;
      const totalSec = totalMs / 1000;

      // Connect audio destination stream
      let audioStartTime = 0;
      if (audioCtx && dest) {
        audioStartTime = audioCtx.currentTime + 0.08;

        // Schedule voice-over clips
        if (includeVoiceover) {
          const voGain = audioCtx.createGain();
          voGain.gain.value = 1.0;
          voGain.connect(dest);

          for (let i = 0; i < voBuffers.length; i++) {
            const buf = voBuffers[i];
            if (!buf) continue;
            const src = audioCtx.createBufferSource();
            src.buffer = buf;
            src.connect(voGain);
            src.start(audioStartTime + sceneRanges[i].startMs / 1000 + 0.18);
          }
          if (outroBuffer) {
            const src = audioCtx.createBufferSource();
            src.buffer = outroBuffer;
            src.connect(voGain);
            src.start(audioStartTime + outroStartMs / 1000 + 0.22);
          }
        }

        // Schedule subtle lo-fi barbershop music (ducked softly under voice-over)
        if (includeMusic) {
          const master = audioCtx.createGain();
          master.gain.value = includeVoiceover ? 0.036 : 0.08;
          master.connect(dest);

          const chords = [
            [261.63, 329.63, 392.0, 493.88],
            [220.0, 261.63, 329.63, 392.0],
            [174.61, 220.0, 261.63, 329.63],
            [196.0, 246.94, 293.66, 329.63],
          ];
          for (let t = 0; t < totalSec; t += 2) {
            const chord = chords[Math.floor(t / 2) % chords.length];
            for (const freq of chord) {
              const osc = audioCtx.createOscillator();
              const g = audioCtx.createGain();
              osc.type = "triangle";
              osc.frequency.setValueAtTime(freq, audioStartTime + t);
              g.gain.setValueAtTime(0.001, audioStartTime + t);
              g.gain.linearRampToValueAtTime(0.18, audioStartTime + t + 0.25);
              g.gain.exponentialRampToValueAtTime(
                0.001,
                audioStartTime + t + 1.95
              );
              osc.connect(g);
              g.connect(master);
              osc.start(audioStartTime + t);
              osc.stop(audioStartTime + t + 2.0);
            }
          }
          for (let t = 0; t < totalSec; t += 0.5) {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(
              t % 1 === 0 ? 110 : 165,
              audioStartTime + t
            );
            g.gain.setValueAtTime(0.001, audioStartTime + t);
            g.gain.linearRampToValueAtTime(0.24, audioStartTime + t + 0.015);
            g.gain.exponentialRampToValueAtTime(
              0.001,
              audioStartTime + t + 0.16
            );
            osc.connect(g);
            g.connect(master);
            osc.start(audioStartTime + t);
            osc.stop(audioStartTime + t + 0.18);
          }
        }

        combinedStream = new MediaStream([
          ...canvasStream.getVideoTracks(),
          ...dest.stream.getAudioTracks(),
        ]);
      }

      const candidates =
        combinedStream.getAudioTracks().length > 0
          ? [
              "video/mp4;codecs=avc1,mp4a.40.2",
              "video/mp4",
              "video/webm;codecs=vp9,opus",
              "video/webm",
            ]
          : ["video/mp4;codecs=avc1", "video/mp4", "video/webm"];

      let mime =
        candidates.find((c) => MediaRecorder.isTypeSupported(c)) ?? "video/webm";
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(combinedStream, {
          mimeType: mime,
          videoBitsPerSecond: 16_000_000,
        });
      } catch {
        combinedStream = canvasStream;
        mime =
          ["video/mp4;codecs=avc1", "video/mp4", "video/webm"].find((c) =>
            MediaRecorder.isTypeSupported(c)
          ) ?? "video/webm";
        recorder = new MediaRecorder(combinedStream, {
          mimeType: mime,
          videoBitsPerSecond: 16_000_000,
        });
      }
      setAdExt(mime.includes("mp4") ? "mp4" : "webm");

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise<void>((res) => {
        recorder.onstop = () => res();
      });

      setAdStatus(
        `Recording ${Math.round(totalSec)}s ${includeVoiceover ? "voice-over " : ""}video...`
      );
      recorder.start(100);
      const perfStart = performance.now();

      const drawSubtitlePill = (text: string, centerY: number) => {
        const clean = text
          .replace(/w w w dot barbers dot com dot m y/gi, "www.barbers.com.my")
          .replace(/\bQ R\b/g, "QR")
          .replace(/\bA I\b/g, "AI")
          .replace(/\bT V\b/g, "TV")
          .replace(/\bU R L\b/g, "URL")
          .replace(/\bS E O\b/g, "SEO")
          .replace(/\bC S V\b/g, "CSV")
          .replace(/\bP D F\b/g, "PDF")
          .replace(/\bP O S\b/g, "POS")
          .replace(/\bF P X\b/g, "FPX")
          .replace(/\bP I Ns\b/g, "PINs")
          .replace(/\bP I N\b/g, "PIN")
          .replace(/\bD M s\b/g, "DMs");

        ctx.save();
        const boxW = canvas.width - 112;
        const boxH = isPortrait ? 148 : 88;
        const bx = 56;
        const by = centerY - boxH / 2;
        ctx.fillStyle = "rgba(28, 25, 23, 0.88)";
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 16);
        ctx.fill();

        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.font = isPortrait
          ? "600 28px system-ui, sans-serif"
          : "600 23px system-ui, sans-serif";
        drawWrappedText(
          ctx,
          clean,
          canvas.width / 2,
          by + (isPortrait ? 52 : 36),
          boxW - 60,
          isPortrait ? 38 : 30,
          3
        );
        ctx.restore();
      };

      while (true) {
        const elapsed = audioCtx
          ? Math.max(0, (audioCtx.currentTime - audioStartTime) * 1000)
          : performance.now() - perfStart;
        if (elapsed >= totalMs) break;
        setAdProgress(Math.min(99, Math.round((elapsed / totalMs) * 100)));

        const isOutro = elapsed >= outroStartMs;

        if (isOutro) {
          const outroT = Math.min(1, (elapsed - outroStartMs) / outroDurMs);
          const alpha = Math.min(1, outroT / 0.14);

          ctx.fillStyle = "#113C2D";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.textAlign = "center";
          const cx = canvas.width / 2;
          const cy = canvas.height / 2;

          ctx.fillStyle = "rgba(255,255,255,0.14)";
          ctx.beginPath();
          ctx.roundRect(cx - 260, cy - (isPortrait ? 310 : 210), 520, 62, 31);
          ctx.fill();
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "bold 28px system-ui, sans-serif";
          ctx.fillText(
            "BARBERS  •  www.barbers.com.my",
            cx,
            cy - (isPortrait ? 270 : 170)
          );

          ctx.font = isPortrait
            ? "bold 68px system-ui, sans-serif"
            : "bold 60px system-ui, sans-serif";
          drawWrappedText(
            ctx,
            campaignMeta.outroTitle,
            cx,
            cy - (isPortrait ? 130 : 75),
            canvas.width - 140,
            isPortrait ? 78 : 70,
            2
          );

          ctx.fillStyle = "rgba(255,255,255,0.85)";
          ctx.font = isPortrait
            ? "32px system-ui, sans-serif"
            : "28px system-ui, sans-serif";
          drawWrappedText(
            ctx,
            campaignMeta.outroSub,
            cx,
            cy + (isPortrait ? 30 : 30),
            canvas.width - 140,
            42,
            2
          );

          const btnW = isPortrait ? 680 : 620;
          const btnH = 88;
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.roundRect(
            cx - btnW / 2,
            cy + (isPortrait ? 115 : 95),
            btnW,
            btnH,
            20
          );
          ctx.fill();
          ctx.fillStyle = "#113C2D";
          ctx.font = "bold 32px system-ui, sans-serif";
          ctx.fillText(campaignMeta.outroCta, cx, cy + (isPortrait ? 170 : 150));

          if (cleanWa) {
            ctx.fillStyle = "#E7E5E4";
            ctx.font = "bold 30px monospace";
            ctx.fillText(
              `WhatsApp: ${cleanWa}`,
              cx,
              cy + (isPortrait ? 268 : 235)
            );
          }

          ctx.restore();
          ctx.textAlign = "left";

          if (includeVoiceover) {
            drawSubtitlePill(
              campaignMeta.outroVoiceover,
              canvas.height - (isPortrait ? 220 : 110)
            );
          }
        } else {
          let idx = 0;
          for (let i = 0; i < sceneRanges.length; i++) {
            if (elapsed >= sceneRanges[i].startMs && elapsed < sceneRanges[i].endMs) {
              idx = i;
              break;
            }
          }
          const range = sceneRanges[idx];
          const localT = (elapsed - range.startMs) / range.durMs;
          const fadeIn = Math.min(1, localT / 0.1);
          const sc = loadedScenes[idx];
          const copy = sc.copy[adLang];

          ctx.fillStyle = "#F7F6F2";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          ctx.fillStyle = "#113C2D";
          ctx.fillRect(0, 0, canvas.width, isPortrait ? 128 : 84);

          ctx.fillStyle = "#FFFFFF";
          ctx.font = isPortrait
            ? "bold 38px system-ui, sans-serif"
            : "bold 30px system-ui, sans-serif";
          ctx.fillText(
            "Barbers  •  www.barbers.com.my",
            isPortrait ? 54 : 56,
            isPortrait ? 76 : 53
          );

          ctx.fillStyle = "rgba(255,255,255,0.18)";
          ctx.beginPath();
          ctx.roundRect(
            canvas.width - (isPortrait ? 220 : 200),
            isPortrait ? 40 : 22,
            156,
            42,
            21
          );
          ctx.fill();
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "bold 21px monospace";
          ctx.fillText(
            `0${idx + 1} / 0${loadedScenes.length}`,
            canvas.width - (isPortrait ? 186 : 166),
            isPortrait ? 69 : 51
          );

          ctx.save();
          ctx.globalAlpha = fadeIn;
          const slideOffset = (1 - fadeIn) * 16;

          const textTop = isPortrait ? 190 : 138;
          ctx.fillStyle = "#113C2D";
          ctx.font = "bold 23px system-ui, sans-serif";
          ctx.fillText(copy.tag.toUpperCase(), 56, textTop + slideOffset);

          ctx.fillStyle = "#1C1917";
          ctx.font = isPortrait
            ? "bold 48px system-ui, sans-serif"
            : "bold 40px system-ui, sans-serif";
          drawWrappedText(
            ctx,
            copy.title,
            56,
            textTop + (isPortrait ? 56 : 44) + slideOffset,
            canvas.width - 112,
            isPortrait ? 54 : 44,
            2
          );

          ctx.fillStyle = "#57534E";
          ctx.font = isPortrait
            ? "27px system-ui, sans-serif"
            : "22px system-ui, sans-serif";
          drawWrappedText(
            ctx,
            copy.sub,
            56,
            textTop + (isPortrait ? 132 : 96) + slideOffset,
            canvas.width - 112,
            isPortrait ? 33 : 28,
            2
          );

          const frameX = 56;
          const frameY = isPortrait ? 400 : 268;
          const frameW = canvas.width - 112;
          const frameH = isPortrait
            ? includeVoiceover
              ? 1005
              : 1150
            : includeVoiceover
              ? 595
              : 675;

          ctx.save();
          ctx.shadowColor = "rgba(0,0,0,0.12)";
          ctx.shadowBlur = 28;
          ctx.shadowOffsetY = 10;
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.roundRect(frameX, frameY, frameW, frameH, 24);
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.beginPath();
          ctx.roundRect(frameX, frameY, frameW, frameH, 24);
          ctx.clip();

          const zoom = 1 + 0.045 * Math.sin(localT * Math.PI);
          const imgAspect = sc.el.width / sc.el.height;
          const boxAspect = frameW / frameH;
          const hxNum = parseFloat(sc.hotspotX) / 100;
          const hyNum = parseFloat(sc.hotspotY) / 100;
          let drawW = 0;
          let drawH = 0;
          let dx = 0;
          let dy = 0;
          if (isPortrait) {
            // Portrait: fill the frame (cover) and pan toward the hotspot so UI text stays large & sharp
            if (imgAspect > boxAspect) {
              drawH = frameH * zoom;
              drawW = drawH * imgAspect;
            } else {
              drawW = frameW * zoom;
              drawH = drawW / imgAspect;
            }
            const panEase = 0.5 - 0.5 * Math.cos(Math.min(1, localT * 1.6) * Math.PI);
            const focusX = 0.5 + (hxNum - 0.5) * panEase;
            const focusY = 0.5 + (hyNum - 0.5) * panEase;
            dx = frameX + frameW / 2 - drawW * focusX;
            dy = frameY + frameH / 2 - drawH * focusY;
            dx = Math.min(frameX, Math.max(frameX + frameW - drawW, dx));
            dy = Math.min(frameY, Math.max(frameY + frameH - drawH, dy));
          } else {
            if (imgAspect > boxAspect) {
              drawW = frameW * zoom;
              drawH = drawW / imgAspect;
            } else {
              drawH = frameH * zoom;
              drawW = drawH * imgAspect;
            }
            dx = frameX + (frameW - drawW) / 2;
            dy = frameY + (frameH - drawH) / 2;
          }
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(frameX, frameY, frameW, frameH);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(sc.el, dx, dy, drawW, drawH);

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
          ctx.restore();

          if (includeVoiceover) {
            drawSubtitlePill(
              copy.voiceover,
              isPortrait ? canvas.height - 340 : canvas.height - 148
            );
          }

          const ctaY = canvas.height - (isPortrait ? 215 : 88);
          ctx.fillStyle = "#113C2D";
          ctx.beginPath();
          ctx.roundRect(56, ctaY, canvas.width - 112, isPortrait ? 114 : 62, 18);
          ctx.fill();
          ctx.fillStyle = "#FFFFFF";
          ctx.font = isPortrait
            ? "bold 30px system-ui, sans-serif"
            : "bold 23px system-ui, sans-serif";
          const barText = cleanWa
            ? `${campaignMeta.barCta}   •   WA: ${cleanWa}`
            : campaignMeta.barCta;
          ctx.textAlign = "center";
          ctx.fillText(barText, canvas.width / 2, ctaY + (isPortrait ? 68 : 40));
          ctx.textAlign = "left";
        }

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
      setAdStatus("");
    } catch (err) {
      setAdError(
        err instanceof Error ? err.message : "Failed to generate video."
      );
    } finally {
      if (audioCtx) {
        await audioCtx.close().catch(() => {});
      }
      setRecordingAd(false);
    }
  };

  if (!unlockedPin) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] px-4 py-12 text-stone-900">
        <div className="mx-auto max-w-md space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Barbers
          </Link>

          <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#113C2D] text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-semibold text-stone-900">
                  Private Marketing Studio
                </h1>
                <p className="text-xs text-stone-500">
                  Owner-only video ad studio, voice-overs &amp; brand assets.
                </p>
              </div>
            </div>

            <form onSubmit={handleUnlock} className="space-y-4">
              <input
                type="password"
                inputMode="numeric"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter Super-Admin PIN"
                className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-center font-mono text-lg tracking-[0.3em] text-stone-900 focus:border-[#113C2D] focus:outline-none"
              />
              {authError && (
                <div className="text-center text-xs text-rose-600">
                  {authError}
                </div>
              )}
              <button
                type="submit"
                disabled={verifying}
                className="w-full rounded-lg bg-[#113C2D] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
              >
                {verifying ? "Verifying..." : "Unlock Marketing Studio"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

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
                  Barbers — Private Marketing Studio
                </div>
                <div className="text-[10px] text-stone-500">
                  Private Marketing Studio • Owner Only
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-stone-200 bg-stone-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setStudioTab("ads")}
                className={`rounded-md px-3 py-1 font-semibold transition ${
                  studioTab === "ads"
                    ? "bg-white text-[#113C2D] shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Voice-Over Ads (5)
              </button>
              <button
                type="button"
                onClick={() => setStudioTab("features")}
                className={`rounded-md px-3 py-1 font-semibold transition ${
                  studioTab === "features"
                    ? "bg-white text-[#113C2D] shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Feature Ads ({FEATURE_ADS.length})
              </button>
              <button
                type="button"
                onClick={() => setStudioTab("deck")}
                className={`rounded-md px-3 py-1 font-semibold transition ${
                  studioTab === "deck"
                    ? "bg-white text-[#113C2D] shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Client Deck
              </button>
            </div>
            <Link
              href="/admin"
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              Admin
            </Link>
            <button
              type="button"
              onClick={() => {
                stopPreview();
                sessionStorage.removeItem("barbers_platform_pin");
                setUnlockedPin(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-600 hover:text-stone-900"
            >
              <Lock className="h-3.5 w-3.5" />
              Lock
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* IG & TikTok PNG Brand Logo Kit */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#113C2D] text-white">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-stone-900">
                Instagram &amp; TikTok Profile Logos (1080×1080 PNG)
              </div>
              <div className="text-[11px] text-stone-500">
                Full-bleed square PNGs — accepted directly by Instagram, TikTok, WhatsApp Business &amp; Google Maps.
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/brand/logo?variant=icon&download=1"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
            >
              <Download className="h-3.5 w-3.5 text-[#113C2D]" />
              Icon PNG
            </a>
            <a
              href="/api/brand/logo?variant=full&download=1"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0C2C21]"
            >
              <Download className="h-3.5 w-3.5" />
              Full Logo PNG
            </a>
          </div>
        </section>

        {studioTab === "features" && (
          <div className="space-y-6">
            <section className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#113C2D]">
                  TikTok • Instagram Reels • Threads
                </div>
                <h1 className="text-xl font-bold text-stone-900">
                  Individual Feature Ads (Photo &amp; Video)
                </h1>
                <p className="mt-0.5 text-xs text-stone-500">
                  Download a ready-to-post PNG poster or animated 7s video + copy the caption for each feature individually.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={adLang}
                  onChange={(e) => setAdLang(e.target.value as AdLang)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800"
                >
                  <option value="en">English</option>
                  <option value="bm">Bahasa Melayu</option>
                  <option value="manglish">Manglish</option>
                </select>
                <select
                  value={featureFormat}
                  onChange={(e) =>
                    setFeatureFormat(e.target.value as "9x16" | "4x5")
                  }
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800"
                >
                  <option value="9x16">9:16 Vertical (1080×1920 TikTok / Reels)</option>
                  <option value="4x5">4:5 Portrait (1080×1350 IG / Threads)</option>
                </select>
              </div>
            </section>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {FEATURE_ADS.map((item) => {
                const c = item.copy[adLang];
                const isBusy = featureBusyId === item.id;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs"
                  >
                    <div>
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image}
                          alt={c.headline}
                          className="h-full w-full object-cover object-top"
                        />
                        <span className="absolute left-3 top-3 rounded-full bg-[#113C2D] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white shadow-xs">
                          #{item.num}
                        </span>
                      </div>
                      <div className="space-y-2 p-4">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#113C2D]">
                          {c.badge}
                        </div>
                        <h3 className="text-sm font-bold leading-snug text-stone-900">
                          {c.headline}
                        </h3>
                        <p className="text-xs text-stone-600">{c.subline}</p>
                        <ul className="space-y-1 pt-1 text-[11px] text-stone-600">
                          {c.bullets.map((b) => (
                            <li key={b} className="flex items-start gap-1.5">
                              <span className="mt-0.5 text-[#113C2D]">✓</span>
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-stone-100 bg-stone-50/70 p-3.5">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={featureBusyId !== null}
                          onClick={() => void handleDownloadFeaturePhoto(item)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-100 disabled:opacity-50"
                        >
                          <ImageIcon className="h-3.5 w-3.5 text-[#113C2D]" />
                          {isBusy && featureBusyKind === "photo"
                            ? "Saving..."
                            : "Photo PNG"}
                        </button>
                        <button
                          type="button"
                          disabled={featureBusyId !== null}
                          onClick={() => void handleDownloadFeatureVideo(item)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#113C2D] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
                        >
                          <Video className="h-3.5 w-3.5" />
                          {isBusy && featureBusyKind === "video"
                            ? "Rendering..."
                            : "Video 7s"}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(c.caption);
                            setCopiedFeatureId(item.id);
                            setTimeout(() => setCopiedFeatureId(null), 2000);
                          } catch {
                            // Ignore clipboard error
                          }
                        }}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
                      >
                        {copiedFeatureId === item.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                            Caption Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy TikTok / IG / Threads Caption
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {studioTab === "ads" && (
          <div className="space-y-6">
            {/* Campaign Selector */}
            <section className="space-y-3">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#113C2D]">
                    Choose Advertisement Campaign
                  </div>
                  <h1 className="text-xl font-bold text-stone-900">
                    Voice-Over Promo Video Studio
                  </h1>
                </div>
                <div className="text-xs text-stone-500">
                  Real English (Daniel), Bahasa Melayu (Amira) &amp; Manglish voice-over built in.
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {AD_CAMPAIGNS.map((camp, i) => {
                  const m = camp.meta[adLang];
                  const selected = camp.id === campaignId;
                  return (
                    <button
                      key={camp.id}
                      type="button"
                      disabled={recordingAd}
                      onClick={() => {
                        setCampaignId(camp.id);
                        setAdVideoUrl(null);
                        setAdProgress(0);
                      }}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition disabled:opacity-50 ${
                        selected
                          ? "border-[#113C2D] bg-[#113C2D]/5 ring-2 ring-[#113C2D]/20"
                          : "border-stone-200 bg-white hover:border-stone-300"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-1">
                          <span className="rounded bg-[#113C2D]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#113C2D]">
                            {m.badge}
                          </span>
                          <span className="font-mono text-[10px] text-stone-400">
                            0{i + 1}
                          </span>
                        </div>
                        <div className="text-sm font-bold leading-snug text-stone-900">
                          {m.name}
                        </div>
                        <p className="text-[11px] leading-relaxed text-stone-500">
                          {m.summary}
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-stone-100 text-[10px] font-mono text-stone-500">
                        {camp.scenes.length} scenes + CTA outro
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Controls & Generator */}
            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#113C2D] text-white">
                    <Video className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-stone-900">
                      {campaignMeta.name} — Export with Voice-Over &amp; Subtitles
                    </h2>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {campaignMeta.summary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePlayVoicePreview}
                    disabled={recordingAd}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-50"
                  >
                    {previewPlayingIdx !== null ? (
                      <>
                        <Square className="h-3.5 w-3.5 text-rose-600" />
                        Stop Preview
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 text-[#113C2D]" />
                        Play Voice Preview
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyCaption}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                  >
                    {copiedCaption ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                        Caption Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#113C2D]" />
                        Copy IG / TikTok Caption
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 border-t border-stone-100 pt-4">
                <select
                  value={adAspect}
                  onChange={(e) => setAdAspect(e.target.value as "9x16" | "16x9")}
                  disabled={recordingAd}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800 focus:border-[#113C2D] focus:outline-none"
                >
                  <option value="9x16">9:16 Vertical (TikTok / IG Reels)</option>
                  <option value="16x9">16:9 Widescreen (YouTube / FB)</option>
                </select>
                <select
                  value={adLang}
                  onChange={(e) => setAdLang(e.target.value as AdLang)}
                  disabled={recordingAd}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800 focus:border-[#113C2D] focus:outline-none"
                >
                  <option value="en">English (Daniel VO)</option>
                  <option value="bm">Bahasa Melayu (Amira VO)</option>
                  <option value="manglish">Manglish (Daniel VO)</option>
                </select>
                <button
                  type="button"
                  disabled={recordingAd}
                  onClick={() => setIncludeVoiceover((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition disabled:opacity-50 ${
                    includeVoiceover
                      ? "border-[#113C2D] bg-[#113C2D]/5 text-[#113C2D]"
                      : "border-stone-300 bg-white text-stone-500"
                  }`}
                >
                  {includeVoiceover ? (
                    <>
                      <Mic className="h-3.5 w-3.5" />
                      Voice-Over: ON
                    </>
                  ) : (
                    <>
                      <MicOff className="h-3.5 w-3.5" />
                      Voice-Over: OFF
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={recordingAd}
                  onClick={() => setIncludeMusic((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition disabled:opacity-50 ${
                    includeMusic
                      ? "border-[#113C2D] bg-[#113C2D]/5 text-[#113C2D]"
                      : "border-stone-300 bg-white text-stone-500"
                  }`}
                >
                  {includeMusic ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      Music: ON
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      Music: OFF
                    </>
                  )}
                </button>
                <input
                  type="tel"
                  inputMode="numeric"
                  disabled={recordingAd}
                  value={adWhatsapp}
                  onChange={(e) =>
                    setAdWhatsapp(e.target.value.replace(/[^0-9]/g, ""))
                  }
                  placeholder="WhatsApp CTA (optional)"
                  className="w-44 rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  disabled={recordingAd}
                  onClick={handleGenerateAdVideo}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
                >
                  <Video className="h-3.5 w-3.5" />
                  {recordingAd
                    ? `Rendering (${adProgress}%)...`
                    : "Generate Voice-Over Video"}
                </button>
              </div>

              {adStatus && (
                <div className="text-xs font-medium text-[#113C2D]">{adStatus}</div>
              )}

              {recordingAd && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full bg-[#113C2D] transition-all duration-200"
                    style={{ width: `${adProgress}%` }}
                  />
                </div>
              )}

              {adError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {adError}
                </div>
              )}

              {adVideoUrl && (
                <div className="flex flex-col items-start gap-4 border-t border-stone-200 pt-5 sm:flex-row sm:items-center">
                  <video
                    src={adVideoUrl}
                    controls
                    className="max-h-80 rounded-xl border border-stone-200 bg-black"
                  />
                  <div className="space-y-2.5">
                    <div className="text-sm font-semibold text-emerald-700">
                      Your {campaignMeta.name} Video is Ready!
                    </div>
                    <p className="max-w-md text-xs leading-relaxed text-stone-500">
                      Includes {includeVoiceover ? "synced voice-over + live captions" : "animated slides"}
                      {includeMusic ? " + ducked background music" : ""}. Upload directly to Instagram Reels, TikTok, Facebook Ads, or WhatsApp Status.
                    </p>
                    <a
                      href={adVideoUrl}
                      download={`barbers-${activeCampaign.id}-${adLang}-${adAspect}.${adExt}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download {adAspect.toUpperCase()} Video (.{adExt})
                    </a>
                  </div>
                </div>
              )}
            </section>

            {/* Scene-by-Scene Script */}
            <section className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Scene-by-Scene Voice-Over Script ({activeCampaign.scenes.length} Scenes + Outro)
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeCampaign.scenes.map((sc, i) => {
                  const copy = sc.copy[adLang];
                  const isActive = previewPlayingIdx === i;
                  return (
                    <div
                      key={`${activeCampaign.id}-${i}`}
                      className={`overflow-hidden rounded-xl border bg-white transition ${
                        isActive
                          ? "border-[#113C2D] ring-2 ring-[#113C2D]/25"
                          : "border-stone-200"
                      }`}
                    >
                      <div className="relative aspect-[16/9] overflow-hidden bg-stone-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={sc.image}
                          alt={copy.title}
                          className="h-full w-full object-cover object-top"
                        />
                        <span className="absolute left-2.5 top-2.5 rounded bg-[#113C2D] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          SCENE 0{i + 1}
                        </span>
                      </div>
                      <div className="space-y-1.5 p-3.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#113C2D]">
                          {copy.tag}
                        </div>
                        <div className="text-xs font-bold text-stone-900">
                          {copy.title}
                        </div>
                        <p className="rounded-lg bg-stone-50 p-2 text-[11px] leading-relaxed text-stone-600">
                          &ldquo;{copy.voiceover
                            .replace(/w w w dot barbers dot com dot m y/gi, "www.barbers.com.my")
                            .replace(/\bQ R\b/g, "QR")
                            .replace(/\bA I\b/g, "AI")
                            .replace(/\bT V\b/g, "TV")
                            .replace(/\bU R L\b/g, "URL")
                            .replace(/\bS E O\b/g, "SEO")
                            .replace(/\bC S V\b/g, "CSV")
                            .replace(/\bP D F\b/g, "PDF")
                            .replace(/\bP O S\b/g, "POS")
                            .replace(/\bF P X\b/g, "FPX")
                            .replace(/\bP I Ns\b/g, "PINs")
                            .replace(/\bD M s\b/g, "DMs")}&rdquo;
                        </p>
                      </div>
                    </div>
                  );
                })}

                <div
                  className={`flex flex-col justify-between rounded-xl border p-4 text-white transition ${
                    previewPlayingIdx === "outro"
                      ? "border-[#113C2D] bg-[#0C2C21] ring-2 ring-[#113C2D]/30"
                      : "border-[#113C2D] bg-[#113C2D]"
                  }`}
                >
                  <div className="space-y-2">
                    <span className="inline-block rounded bg-white/15 px-2 py-0.5 font-mono text-[10px] font-bold">
                      CLOSING CTA
                    </span>
                    <div className="text-sm font-bold">{campaignMeta.outroTitle}</div>
                    <div className="text-[11px] text-white/80">
                      {campaignMeta.outroSub}
                    </div>
                  </div>
                  <p className="mt-3 rounded-lg bg-white/10 p-2.5 text-[11px] leading-relaxed text-white/95">
                    &ldquo;{campaignMeta.outroVoiceover.replace(
                      /w w w dot barbers dot com dot m y/gi,
                      "www.barbers.com.my"
                    )}&rdquo;
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}
        {studioTab === "deck" && (
          /* Interactive Client Walkthrough Deck */
          <div className="space-y-6">
            <div className="flex justify-end gap-2">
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
                {isFullscreen ? "Exit" : "Present"}
              </button>
            </div>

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

              <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#113C2D]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#113C2D]">
                    <Sparkles className="h-3 w-3" />
                    Step {slide.step} of 0{SLIDES.length}
                  </div>
                  <h2 className="text-xl font-bold leading-snug text-stone-900">
                    {slide.title}
                  </h2>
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
          </div>
        )}

        {/* Quick Live Sandbox Links */}
        <div className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-4">
          <Link
            href="/crown-blade"
            className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs font-semibold text-stone-900 transition hover:border-[#113C2D]"
          >
            <QrCode className="h-4 w-4 text-[#113C2D]" />
            Crown &amp; Blade Check-In
          </Link>
          <Link
            href="/crown-blade/display"
            className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs font-semibold text-stone-900 transition hover:border-[#113C2D]"
          >
            <Monitor className="h-4 w-4 text-[#113C2D]" />
            Lobby TV Queue Board
          </Link>
          <Link
            href="/crown-blade/admin"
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
