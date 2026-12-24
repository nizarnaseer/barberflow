"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Monitor,
  Scissors,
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
  icon: typeof Users;
  titleEn: string;
  titleBm: string;
  descEn: string;
  descBm: string;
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

  if (!open) return null;

  const steps: GuideStep[] = [
    {
      tab: "floor",
      icon: Users,
      titleEn: "Live Queue & Floor",
      titleBm: "Giliran Langsung & Lantai",
      descEn:
        "Manage walk-ins and active barber chairs in real time. Customers scan your shop QR code to join the queue from their phone.",
      descBm:
        "Urus pelanggan walk-in dan kerusi barber secara langsung. Pelanggan imbas kod QR kedai anda untuk masuk giliran dari telefon mereka.",
    },
    {
      tab: "barbers",
      icon: Scissors,
      titleEn: "Services, Barbers & Owner Controls",
      titleBm: "Servis, Barber & Kawalan Pemilik",
      descEn:
        "Unlock Owner Controls with your Owner PIN to add barbers, upload profile photos, toggle duty status, and customize service prices & durations.",
      descBm:
        "Buka Kawalan Pemilik dengan PIN Pemilik untuk tambah barber, muat naik gambar profil, tukar status bertugas, dan ubah harga serta tempoh servis.",
    },
    ...(isProPlan
      ? [
          {
            tab: "music" as GuideTargetTab,
            icon: Monitor,
            titleEn: "Lobby TV Queue Board & Music",
            titleBm: "Papan Giliran TV Lobi & Muzik",
            descEn:
              "Open your TV Display link on any Smart TV browser for Now Serving, optional voice call-outs, and YouTube ambience music controlled from here.",
            descBm:
              "Buka pautan Paparan TV di mana-mana pelayar Smart TV untuk Sedang Dilayan, panggilan suara pilihan, dan muzik YouTube yang dikawal dari sini.",
          },
          {
            tab: "barbers" as GuideTargetTab,
            icon: Award,
            titleEn: "Digital Loyalty Card & AI Tools",
            titleBm: "Kad Kesetiaan Digital & Alat AI",
            descEn:
              "Turn on Digital Loyalty Stamp Cards (auto-detected by phone number), Smart Service Upsells, AI Style Recommender, and AI WhatsApp Promos.",
            descBm:
              "Aktifkan Kad Kesetiaan Digital (kesan nombor telefon automatik), Upsell Servis Pintar, Cadangan Gaya AI, dan Promo WhatsApp AI.",
          },
        ]
      : []),
    {
      tab: "customers",
      icon: BarChart3,
      titleEn: "Checkout, Sales & Closing Reports",
      titleBm: "Bayaran, Jualan & Laporan Penutupan",
      descEn:
        "Record Cash or DuitNow QR payments, view customer visit & stamp history, track top barbers, and export CSV/PDF closing reports anytime.",
      descBm:
        "Rekod bayaran Tunai atau DuitNow QR, semak sejarah lawatan & cop pelanggan, pantau barber terbaik, dan eksport laporan CSV/PDF bila-bila masa.",
    },
  ];

  const safeIndex = Math.min(step, steps.length - 1);
  const current = steps[safeIndex];
  const Icon = current.icon;
  const isLast = safeIndex === steps.length - 1;

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, nextIdx));
    setStep(clamped);
    onJumpTab?.(steps[clamped].tab);
  };

  const handleSkipOrFinish = () => {
    setStep(0);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={t("Console Quick Guide", "Panduan Ringkas Konsol")}
    >
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#113C2D]">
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
        <div className="mt-4 flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#113C2D]/10 text-[#113C2D]">
            <Icon className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-stone-900">
              {t(current.titleEn, current.titleBm)}
            </h3>
            <p className="text-sm leading-relaxed text-stone-600">
              {t(current.descEn, current.descBm)}
            </p>
          </div>
        </div>

        {/* Footer: progress dots + navigation */}
        <div className="mt-6 flex items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-1.5">
            {steps.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`${t("Go to step", "Pergi ke langkah")} ${idx + 1}`}
                onClick={() => goTo(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === safeIndex
                    ? "w-5 bg-[#113C2D]"
                    : "w-1.5 bg-stone-300 hover:bg-stone-400"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {safeIndex > 0 && (
              <button
                type="button"
                onClick={() => goTo(safeIndex - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
            >
              {isLast
                ? t("Start Using Console", "Mula Guna Konsol")
                : t("Next", "Seterusnya")}
              {!isLast && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
