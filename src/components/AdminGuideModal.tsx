"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  MessageCircle,
  Music,
  Scissors,
  Settings,
  Trophy,
  Users,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export type GuideTargetTab =
  | "floor"
  | "music"
  | "services"
  | "customers"
  | "reports"
  | "branches"
  | "barbers";

interface GuideStep {
  tab: GuideTargetTab;
  targetKey: string;
  icon: typeof Users;
  titleEn: string;
  titleBm: string;
  descEn: string;
  descBm: string;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function AdminGuideModal({
  open,
  isProPlan,
  onClose,
  onJumpTab,
}: {
  open: boolean;
  isProPlan: boolean;
  onClose: () => void;
  onJumpTab?: (tab: GuideTargetTab) => void;
}) {
  const { t } = useLanguage();
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState({ w: 1280, h: 720 });

  const steps: GuideStep[] = useMemo(
    () => [
      {
        tab: "floor",
        targetKey: "floor",
        icon: Users,
        titleEn: "Floor & Live Queue",
        titleBm: "Lantai & Giliran Langsung",
        descEn:
          "Manage walk-ins and active barber chairs in real time. Customers scan your shop QR code to join from their phone.",
        descBm:
          "Urus pelanggan walk-in dan kerusi barber secara langsung. Pelanggan imbas kod QR kedai anda untuk masuk giliran dari telefon mereka.",
      },
      ...(isProPlan
        ? [
            {
              tab: "music" as GuideTargetTab,
              targetKey: "music",
              icon: Music,
              titleEn: "TV Music & Ambience",
              titleBm: "Muzik TV & Suasana",
              descEn:
                "Control YouTube ambience music for your Lobby TV Queue Board — pick any track and it auto-plays related songs.",
              descBm:
                "Kawal muzik YouTube untuk Papan Giliran TV Lobi anda — pilih satu lagu dan ia auto-main lagu berkaitan seterusnya.",
            },
          ]
        : []),
      {
        tab: "services",
        targetKey: "services",
        icon: Scissors,
        titleEn: "Services & Pricing",
        titleBm: "Servis & Harga",
        descEn:
          "View your full service menu, prices, and durations. Unlock Owner Controls to add, edit, or toggle services.",
        descBm:
          "Lihat senarai penuh servis, harga, dan tempoh masa. Buka Kawalan Pemilik untuk tambah, ubah, atau aktif/nyahaktif servis.",
      },
      {
        tab: "customers",
        targetKey: "customers",
        icon: MessageCircle,
        titleEn: "Customers & Loyalty",
        titleBm: "Pelanggan & Kesetiaan",
        descEn:
          "View customer visit history, digital loyalty stamps, 30-day win-back reminders, and AI WhatsApp promos.",
        descBm:
          "Lihat sejarah lawatan pelanggan, cop kesetiaan digital, peringatan 30 hari, dan draf promo WhatsApp AI.",
      },
      {
        tab: "reports",
        targetKey: "reports",
        icon: Trophy,
        titleEn: "Sales & Barber Ranking",
        titleBm: "Jualan & Ranking Barber",
        descEn:
          "Track Top Barbers, daily & monthly sales (Cash vs DuitNow QR), AI Daily Closing Summary, and CSV/PDF commission exports.",
        descBm:
          "Pantau Barber Terbaik, jualan harian & bulanan (Tunai vs DuitNow QR), Ringkasan Harian AI, dan eksport komisen CSV/PDF.",
      },
      {
        tab: "barbers",
        targetKey: "barbers",
        icon: Settings,
        titleEn: "Settings & Owner Controls",
        titleBm: "Tetapan & Kawalan Pemilik",
        descEn:
          "Unlock Owner Controls with your Owner PIN to manage staff, Digital Loyalty Stamp Card, Smart Upsells, Voice Call-Out, and PINs.",
        descBm:
          "Buka Kawalan Pemilik dengan PIN Pemilik untuk urus staf, Kad Kesetiaan Digital, Upsell Pintar, Panggilan Suara, dan PIN.",
      },
    ],
    [isProPlan]
  );

  const safeIndex = Math.min(step, steps.length - 1);
  const current = steps[safeIndex];
  const Icon = current.icon;
  const isLast = safeIndex === steps.length - 1;

  const measureTarget = useCallback(
    (targetKey: string, shouldScroll = false) => {
      if (typeof window === "undefined") return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewport({ w, h });
      const el = document.querySelector<HTMLElement>(
        `[data-guide-target="${targetKey}"]`
      );
      if (!el) {
        setRect(null);
        return;
      }
      if (shouldScroll) {
        const rCheck = el.getBoundingClientRect();
        if (rCheck.top < 64 || rCheck.bottom > h - 220) {
          el.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
      }
      const r = el.getBoundingClientRect();
      setRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      });
    },
    []
  );

  useEffect(() => {
    if (!open) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      measureTarget(current.targetKey, true);
      // Re-measure one frame later in case scrolling or tab layout shifted
      raf2 = requestAnimationFrame(() => {
        measureTarget(current.targetKey, false);
      });
    });

    const onResizeOrScroll = () => {
      measureTarget(current.targetKey, false);
    };
    window.addEventListener("resize", onResizeOrScroll);
    window.addEventListener("scroll", onResizeOrScroll, true);

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.removeEventListener("resize", onResizeOrScroll);
      window.removeEventListener("scroll", onResizeOrScroll, true);
    };
  }, [open, current.targetKey, measureTarget]);

  const handleSkipOrFinish = useCallback(() => {
    setStep(0);
    setRect(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleSkipOrFinish();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, handleSkipOrFinish]);

  if (!open) return null;

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, nextIdx));
    setStep(clamped);
    onJumpTab?.(steps[clamped].tab);
  };

  // Spotlight & popover geometry
  const pad = 6;
  const cardWidth = Math.min(360, Math.max(280, viewport.w - 32));
  const estCardHeight = 206;
  const gap = 16;

  const hasRect = rect !== null && rect.width > 0 && rect.height > 0;
  const spotTop = hasRect ? rect.top - pad : viewport.h / 2 - 20;
  const spotLeft = hasRect ? rect.left - pad : viewport.w / 2 - 40;
  const spotWidth = hasRect ? rect.width + pad * 2 : 0;
  const spotHeight = hasRect ? rect.height + pad * 2 : 0;

  let cardTop = Math.round(viewport.h / 2 - estCardHeight / 2);
  let cardLeft = Math.round((viewport.w - cardWidth) / 2);
  let placeAbove = false;
  let arrowLeft = Math.round(cardWidth / 2);

  if (hasRect) {
    const targetCenterX = rect.left + rect.width / 2;
    const belowTop = rect.top + rect.height + pad + gap;
    const fitsBelow = belowTop + estCardHeight <= viewport.h - 16;

    if (fitsBelow) {
      cardTop = belowTop;
      placeAbove = false;
    } else {
      cardTop = Math.max(16, rect.top - pad - gap - estCardHeight);
      placeAbove = true;
    }

    cardLeft = Math.round(
      Math.max(16, Math.min(viewport.w - cardWidth - 16, targetCenterX - cardWidth / 2))
    );
    arrowLeft = Math.round(
      Math.max(24, Math.min(cardWidth - 24, targetCenterX - cardLeft))
    );
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={t("Console Quick Guide", "Panduan Ringkas Konsol")}
    >
      {/* Click-blocking transparent layer (dims via spotlight box-shadow when anchored) */}
      <div
        className={`fixed inset-0 transition-opacity duration-300 ${
          hasRect ? "bg-transparent" : "bg-stone-950/55 backdrop-blur-[2px]"
        }`}
        onClick={handleSkipOrFinish}
      />

      {/* Gliding Spotlight Cutout + Pulsing Emerald Ring */}
      {hasRect && (
        <div
          style={{
            top: spotTop,
            left: spotLeft,
            width: spotWidth,
            height: spotHeight,
            boxShadow: "0 0 0 9999px rgba(12, 10, 9, 0.56)",
          }}
          className="pointer-events-none fixed rounded-xl border-2 border-emerald-400 transition-all duration-300 ease-out"
        >
          <span className="absolute -inset-1.5 rounded-[14px] border-2 border-emerald-400/70 animate-pulse" />
        </div>
      )}

      {/* Anchored Coachmark Card */}
      <div
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
        }}
        className="fixed z-10 rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl transition-all duration-300 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pointer Arrow pointing straight at the highlighted button */}
        {hasRect && (
          <span
            style={{ left: arrowLeft }}
            className={`pointer-events-none absolute h-3 w-3 -translate-x-1/2 rotate-45 bg-white ${
              placeAbove
                ? "-bottom-[7px] border-b border-r border-stone-200"
                : "-top-[7px] border-l border-t border-stone-200"
            }`}
          />
        )}

        <div key={safeIndex} className="guide-step-enter">
          {/* Top bar */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#113C2D]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {t("STEP", "LANGKAH")} {safeIndex + 1}/{steps.length}
            </span>
            <button
              type="button"
              onClick={handleSkipOrFinish}
              className="rounded-md px-2 py-1 text-xs font-medium text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
            >
              {t("Skip", "Langkau")}
            </button>
          </div>

          {/* Content */}
          <div className="mt-3.5 flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#113C2D]/10 text-[#113C2D]">
              <Icon className="h-4.5 w-4.5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-stone-900">
                {t(current.titleEn, current.titleBm)}
              </h3>
              <p className="text-xs leading-relaxed text-stone-600">
                {t(current.descEn, current.descBm)}
              </p>
            </div>
          </div>

          {/* Footer: progress dots + navigation */}
          <div className="mt-5 flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              {steps.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`${t("Go to step", "Pergi ke langkah")} ${idx + 1}`}
                  onClick={() => goTo(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === safeIndex
                      ? "w-5 bg-[#113C2D]"
                      : "w-1.5 bg-stone-300 hover:bg-stone-400"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {safeIndex > 0 && (
                <button
                  type="button"
                  onClick={() => goTo(safeIndex - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {t("Back", "Balik")}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (isLast) {
                    handleSkipOrFinish();
                  } else {
                    goTo(safeIndex + 1);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
              >
                {isLast
                  ? t("Done", "Selesai")
                  : t("Next", "Seterusnya")}
                {!isLast && <ArrowRight className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
