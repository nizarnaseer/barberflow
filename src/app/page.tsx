"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Award,
  Banknote,
  Check,
  Lock,
  Minus,
  Monitor,
  Scissors,
  Search,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/lib/i18n";
import {
  computeYearlySavings,
  getMaxYearlyDiscountPercent,
  type BillingCycle,
} from "@/lib/plans";
import type { SaasPlanConfig, ShopSummary } from "@/lib/types";

export default function HomePage() {
  const { lang, t } = useLanguage();
  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [showActiveShops, setShowActiveShops] = useState(false);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [plans, setPlans] = useState<
    {
      id: string;
      name: string;
      priceMyr: number;
      yearlyPriceMyr: number;
      desc: string;
      features: string[];
      highlight: boolean;
    }[]
  >([
    {
      id: "trial",
      name: "7-Day Free Trial",
      priceMyr: 0,
      yearlyPriceMyr: 0,
      desc: "Try all Pro features free for 7 days — no payment required upfront.",
      features: [
        "All Pro features free for 7 days",
        "Unlimited barbers & services",
        "TV Queue Board, Pre-Booking & AI tools",
        "1 free trial per SSM registration",
      ],
      highlight: false,
    },
    {
      id: "starter",
      name: "Starter",
      priceMyr: 49,
      yearlyPriceMyr: 490,
      desc: "Essential walk-in queue for independent 1–3 chair shops.",
      features: [
        "Dedicated QR walk-in check-in page",
        "Up to 3 active barbers",
        "Live Busy / Available chair status",
        "Cash & DuitNow QR checkout",
      ],
      highlight: false,
    },
    {
      id: "pro",
      name: "Pro",
      priceMyr: 99,
      yearlyPriceMyr: 990,
      desc: "Full barbershop suite for busy shops — run on your own devices.",
      features: [
        "Unlimited barbers & services",
        "Advance Pre-Booking & auto-reminders",
        "Lobby TV Queue Board, Voice & Music",
        "AI Style, AI WhatsApp & Sales Reports",
      ],
      highlight: true,
    },
    {
      id: "enterprise",
      name: "Enterprise",
      priceMyr: 199,
      yearlyPriceMyr: 1990,
      desc: "Multi-branch management for growing barbershop groups.",
      features: [
        "Everything included in Pro",
        "Up to 5 shop branches under 1 SSM",
        "Brand logo & DuitNow QR per branch",
        "Priority onboarding & WhatsApp support",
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
              priceMyr: Number(p.priceMyr ?? 0),
              yearlyPriceMyr: Number(p.yearlyPriceMyr ?? 0),
              desc: p.description,
              features: p.features,
              highlight: p.highlight,
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const showcases = [
    {
      eyebrow: t("01 • Own Booking Link & Door QR", "01 • Pautan Tempahan & QR Pintu"),
      title: t(
        "Let customers see who's free and join the queue themselves.",
        "Biarkan pelanggan lihat siapa kosong dan masuk giliran sendiri."
      ),
      desc: t(
        "Stop stopping mid-haircut just to answer 'what time is free?' on WhatsApp. Every barbershop gets its own branded link ready for Instagram bio, TikTok bio, Google Maps, and a printable counter QR.",
        "Tak perlu berhenti menggunting semata-mata nak balas WhatsApp tanya slot kosong. Setiap kedai dapat pautan sendiri untuk bio IG, TikTok, Google Maps & QR kaunter."
      ),
      points: [
        t(
          "Live Available, Busy (+ remaining mins), and Off status automatically",
          "Status Tersedia, Sibuk (+ baki minit) & Tutup secara automatik"
        ),
        t(
          "No app download — works smoothly on iPhone, Android, and iPad",
          "Tak perlu muat turun aplikasi — lancar di iPhone, Android & iPad"
        ),
        t(
          "Customers track their own ticket position live on their phone",
          "Pelanggan pantau kedudukan tiket sendiri secara langsung di telefon"
        ),
      ],
      image: "/demo/03-checkin.png",
      imgWidth: 1440,
      imgHeight: 900,
      url: "www.barbers.com.my/crown-blade",
      href: "/crown-blade",
      cta: t("Try Live Check-In Page", "Cuba Halaman Daftar Masuk"),
    },
    {
      eyebrow: t("02 • Pre-Book, Loyalty & AI Stylist", "02 • Tempahan, Kesetiaan & Gaya AI"),
      title: t(
        "Fill future slots, reward regulars, and upsell automatically.",
        "Penuhkan slot, ganjar pelanggan tetap & tambah jualan automatik."
      ),
      desc: t(
        "Customers pick a service, barber, and future slot with double-booking blocked automatically. Regulars auto-detect their Digital Loyalty Stamp Card by phone number — plus optional AI Style suggestions and smart add-ons.",
        "Pelanggan pilih servis, barber & slot masa tanpa pertindihan tempahan. Pelanggan tetap dapat mengesan Kad Kesetiaan Digital automatik melalui nombor telefon — lengkap dengan cadangan gaya AI & upsell pintar."
      ),
      points: [
        t(
          "Digital Loyalty Stamp Card (auto-detects stamps & unlocks rewards by phone)",
          "Kad Kesetiaan Digital (kesan cop & buka ganjaran automatik ikut telefon)"
        ),
        t(
          "AI Haircut & Beard Style notes sent straight to the barber's floor card",
          "Nota gaya rambut & jambang AI dihantar terus ke kad barber"
        ),
        t(
          "Automatic 3h / 1h / 30m slot reminders & AI Smart Service Upsells",
          "Peringatan automatik 3j / 1j / 30m & Upsell Servis Pintar AI"
        ),
      ],
      image: "/demo/03b-booking-form.png",
      imgWidth: 1440,
      imgHeight: 900,
      url: "www.barbers.com.my/crown-blade#book-now",
      href: "/crown-blade#book-now",
      cta: t("Try 3-Step Booking Form", "Cuba Borang Tempahan 3-Langkah"),
    },
    {
      eyebrow: t("03 • Lobby Smart TV Screen", "03 • Skrin Smart TV Lobi"),
      title: t(
        "Turn any Smart TV into a modern, animated queue board.",
        "Tukar mana-mana Smart TV jadi papan giliran moden & beranimasi."
      ),
      desc: t(
        "Edge-to-edge widescreen design built for 1080p & 4K Smart TVs. Displays live Time & Date, animated Now Calling banners, chair progress bars, rotating Signature Services & Loyalty showcase, voice call-out, and YouTube ambience music.",
        "Reka bentuk skrin penuh untuk Smart TV 1080p & 4K. Lengkap dengan masa & tarikh langsung, sepanduk Panggilan Giliran beranimasi, bar kemajuan kerusi, paparan servis & kesetiaan, panggilan suara & muzik YouTube."
      ),
      points: [
        t(
          "Full-width live Time & Date bar, Now Calling banner & cut progress bars",
          "Masa & tarikh langsung, sepanduk panggilan & bar kemajuan guntingan"
        ),
        t(
          "Optional voice call-out announces queue number, name & barber chair",
          "Panggilan suara pilihan menyebut nombor giliran, nama & kerusi barber"
        ),
        t(
          "Staff can play YouTube ambience straight from the console",
          "Staf boleh mainkan muzik YouTube terus dari Konsol"
        ),
      ],
      image: "/demo/04-display.png",
      imgWidth: 1600,
      imgHeight: 900,
      url: "www.barbers.com.my/crown-blade/display",
      href: "/crown-blade/display",
      cta: t("Open Live TV Queue Board", "Buka Papan Giliran TV"),
    },
    {
      eyebrow: t("04 • Direct Payment & Owner Reports", "04 • Bayaran Terus & Laporan Pemilik"),
      title: t(
        "Keep 100% of your sales and know your top barbers daily.",
        "Simpan 100% jualan anda & pantau prestasi barber setiap hari."
      ),
      desc: t(
        "Barbers tap once to complete a cut and record Cash or your shop's own DuitNow QR — zero commission taken by us. At closing time, owners unlock full sales, AI daily closing summaries, and barber commission breakdowns with one PIN.",
        "Barber tekan sekali untuk lengkapkan bayaran Tunai atau DuitNow QR kedai anda — 0% komisen diambil. Pemilik buka laporan jualan, ringkasan harian AI & komisen dengan satu PIN."
      ),
      points: [
        t(
          "0% commission — money goes directly to your shop bank account",
          "0% komisen — duit masuk terus ke akaun bank kedai anda"
        ),
        t(
          "Daily & monthly #1, #2, #3 top barber revenue rankings",
          "Ranking jualan barber #1, #2, #3 harian & bulanan"
        ),
        t(
          "Adjustable commission % with 1-click CSV & PDF closing reports",
          "Peratus komisen boleh laras dengan eksport CSV & PDF 1-klik"
        ),
      ],
      image: "/demo/06-owner-ranking.png",
      imgWidth: 1440,
      imgHeight: 900,
      url: "www.barbers.com.my/crown-blade/admin",
      href: "/crown-blade/admin",
      cta: t("View Owner Console (PIN: 0000)", "Lihat Konsol Pemilik (PIN: 0000)"),
    },
  ];

  const planPeriodLabel = (id: string) =>
    id === "trial" ? t("/ 7 days", "/ 7 hari") : t("/mo", "/bln");

  const translatedPlanName = (plan: { id: string; name: string }) => {
    if (lang !== "bm") return plan.name;
    if (plan.id === "trial") return "Percubaan Percuma 7 Hari";
    return plan.name;
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#113C2D] text-white">
              <Scissors className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-stone-900">
              Barbers
            </span>
            <span className="hidden rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-stone-600 sm:inline">
              www.barbers.com.my
            </span>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-5">
            <a
              href="#how-it-works"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 lg:inline"
            >
              {t("How It Works", "Cara Berfungsi")}
            </a>
            <a
              href="#ai"
              className="hidden text-xs font-medium text-[#113C2D] transition hover:text-[#0C2C21] lg:inline"
            >
              {t("AI Tools", "Alat AI")}
            </a>
            <a
              href="#features"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 md:inline"
            >
              {t("Features", "Ciri-Ciri")}
            </a>
            <a
              href="#examples"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 md:inline"
            >
              {t("Examples", "Contoh")}
            </a>
            <a
              href="#pricing"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-stone-900 sm:inline"
            >
              {t("Pricing", "Harga")}
            </a>
            <LanguageToggle />
            <Link
              href="/onboarding?plan=trial"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
            >
              <span className="hidden sm:inline">
                {t("Start Free Trial", "Cuba Percuma")}
              </span>
              <span className="sm:hidden">{t("Try Free", "Percuma")}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-24 px-4 py-14 sm:px-6 sm:py-20">
        {/* Centered Editorial Hero + Interactive Live Preview */}
        <section className="space-y-10">
          <div className="mx-auto max-w-3xl space-y-5 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#113C2D]/20 bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#113C2D]">
              <Sparkles className="h-3.5 w-3.5" />
              {t(
                "AI-Powered Barbershop System",
                "Sistem Kedai Gunting Berkuasa AI"
              )}
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-5xl sm:leading-[1.12]">
              {t(
                "Your barbershop's AI-powered booking link, QR queue & TV board — in one place.",
                "Pautan tempahan berkuasa AI, giliran QR & papan TV kedai gunting anda — dalam satu sistem."
              )}
            </h1>
            <p className="mx-auto max-w-2xl text-base leading-relaxed text-stone-600">
              {lang === "bm" ? (
                <>
                  Tiada perkakasan khas perlu dibeli. Tiada komisen setiap
                  potongan. Pelanggan imbas QR pintu atau klik bio Instagram
                  untuk lihat barber{" "}
                  <span className="font-semibold text-emerald-700">
                    Tersedia
                  </span>{" "}
                  &amp;{" "}
                  <span className="font-semibold text-rose-700">Sibuk</span>{" "}
                  serta terus tempah.
                </>
              ) : (
                <>
                  No special hardware to buy. No commission per haircut.
                  Customers scan your door QR or tap your Instagram bio link to
                  see live{" "}
                  <span className="font-semibold text-emerald-700">
                    Available
                  </span>{" "}
                  &amp;{" "}
                  <span className="font-semibold text-rose-700">Busy</span>{" "}
                  barbers and book in seconds.
                </>
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/onboarding?plan=trial"
                className="inline-flex items-center gap-2 rounded-lg bg-[#113C2D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0C2C21]"
              >
                {t(
                  "Start 7-Day Free Trial (RM 0)",
                  "Mula Percubaan 7 Hari (RM 0)"
                )}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#examples"
                className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
              >
                {t("Explore Live Examples", "Lihat Contoh Langsung")}
              </a>
            </div>
          </div>

          {/* Compact Trust Strip */}
          <div className="grid gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Smartphone,
                title: t("Zero Hardware Cost", "Tiada Kos Perkakasan"),
                desc: t(
                  "Runs on any phone, iPad, laptop, or Smart TV you already own.",
                  "Berfungsi di telefon, iPad, komputer riba atau Smart TV sedia ada."
                ),
              },
              {
                icon: Banknote,
                title: t("0% Commission", "0% Komisen"),
                desc: t(
                  "Customers pay you directly via Cash or your own DuitNow QR.",
                  "Pelanggan bayar terus melalui Tunai atau DuitNow QR kedai anda."
                ),
              },
              {
                icon: Lock,
                title: t("Staff & Owner PINs", "PIN Staf & Pemilik"),
                desc: t(
                  "Separate PINs keep your prices, staff, and sales private.",
                  "PIN berasingan melindungi harga, staf & laporan jualan anda."
                ),
              },
              {
                icon: Search,
                title: t("Auto Google SEO", "SEO Google Automatik"),
                desc: t(
                  "Your shop page is automatically ready to appear on Google.",
                  "Halaman kedai anda sedia diindeks & muncul di Google."
                ),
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
                    <p className="mt-0.5 text-[11px] leading-relaxed text-stone-600">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3 Simple Steps */}
        <section id="how-it-works" className="space-y-8">
          <div className="mx-auto max-w-2xl text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#113C2D]">
              {t("How It Works", "Cara Berfungsi")}
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              {t(
                "Live for your barbershop in 3 simple steps.",
                "Aktifkan kedai gunting anda dalam 3 langkah mudah."
              )}
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              {t(
                "No IT setup, no waiting for hardware delivery, and no complicated training.",
                "Tiada pemasangan IT, tak perlu tunggu penghantaran mesin, dan sangat mudah digunakan."
              )}
            </p>
          </div>

          <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0">
            {[
              {
                num: "01",
                title: t("Register in 1 Minute", "Daftar dalam 1 Minit"),
                desc: t(
                  "Enter your shop name, logo, SSM details, phone, email, opening hours, and services. Your own page is created automatically.",
                  "Masukkan nama kedai, logo, maklumat SSM, telefon, emel & waktu operasi. Halaman kedai anda terus tersedia."
                ),
              },
              {
                num: "02",
                title: t(
                  "Share Your Link & Door QR",
                  "Kongsi Pautan & QR Pintu"
                ),
                desc: t(
                  "Put www.barbers.com.my/yourshop in your Instagram & TikTok bio, Google Maps, and print your door QR code straight from your dashboard.",
                  "Letakkan www.barbers.com.my/kedaianda di bio IG, TikTok & Google Maps, dan cetak QR pintu terus dari konsol."
                ),
              },
              {
                num: "03",
                title: t(
                  "Cut Hair & Track Every Ringgit",
                  "Gunting Rambut & Jejak Setiap Ringgit"
                ),
                desc: t(
                  "Customers queue or book themselves. Your barbers tap Start & Complete, collect Cash or DuitNow QR, and you see every sale live.",
                  "Pelanggan masuk giliran sendiri. Barber tekan Mula & Selesai, terima Tunai atau DuitNow QR, dan anda pantau jualan secara langsung."
                ),
              },
            ].map((step) => (
              <div
                key={step.num}
                className="w-[78vw] shrink-0 snap-start rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:w-[300px] md:w-auto"
              >
                <div className="font-mono text-xs font-bold tracking-wider text-[#113C2D]">
                  {t("STEP", "LANGKAH")} {step.num}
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

        {/* Built-In Barbershop AI Showcase */}
        <section
          id="ai"
          className="overflow-hidden rounded-2xl bg-[#113C2D] p-7 text-white shadow-sm sm:p-10"
        >
          <div className="flex flex-col items-start justify-between gap-4 border-b border-white/15 pb-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-200">
                <Sparkles className="h-3 w-3" />
                {t("Built-In Barbershop AI", "AI Binaan Dalaman Kedai Gunting")}
              </div>
              <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                {t(
                  "Smart AI tools that help every barber sell more & save time.",
                  "Alat AI pintar yang bantu setiap barber tambah jualan & jimat masa."
                )}
              </h2>
              <p className="mt-2 text-sm text-white/75">
                {t(
                  "No extra plugins or separate AI subscriptions needed — included on 7-Day Trial, Pro, and Enterprise plans.",
                  "Tiada plugin tambahan atau langganan AI berasingan — terus termasuk dalam Percubaan 7 Hari, Pro & Enterprise."
                )}
              </p>
            </div>
            <Link
              href="/crown-blade#book-now"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-[#113C2D] transition hover:bg-stone-100"
            >
              {t("Try AI Demo Live", "Cuba Demo AI")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 flex items-center justify-between text-[11px] font-medium text-emerald-200/90 md:hidden">
            <span>{t("Swipe to explore all 8 AI tools →", "Leret untuk lihat semua 8 alat AI →")}</span>
          </div>

          <div className="-mx-3 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-2 md:mx-0 md:mt-7 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4">
            {[
              {
                num: "AI 01",
                title: t(
                  "Style & Beard Recommender",
                  "Cadangan Gaya & Jambang"
                ),
                desc: t(
                  "Customers pick face shape & hair type (or upload a selfie). AI suggests 3 tailored styles and sends the reference note straight to the barber's Floor card.",
                  "Pelanggan pilih bentuk muka & jenis rambut (atau muat naik swafoto). AI cadangkan 3 gaya sesuai & hantar nota terus ke kad barber."
                ),
              },
              {
                num: "AI 02",
                title: t("Smart Service Upsell", "Upsell Servis Pintar"),
                desc: t(
                  "Automatically recommends quick add-ons (e.g. Hot Towel Beard Trim +RM 15) on check-in. Owners control ON/OFF toggle and prices anytime.",
                  "Cadang servis tambahan pantas secara automatik semasa daftar masuk. Pemilik boleh kawal suis ON/OFF & harga bila-bila masa."
                ),
              },
              {
                num: "AI 03",
                title: t(
                  "WhatsApp Promo Drafts",
                  "Draf Promo WhatsApp"
                ),
                desc: t(
                  "Generates personalized English, Bahasa Melayu, or Manglish messages for 30-day inactive regulars, Payday Cuts, and Raya promos in one click.",
                  "Jana mesej peribadi Bahasa Inggeris, Melayu atau Manglish untuk pelanggan 30 hari, Gaji Masuk & promo Raya dengan satu klik."
                ),
              },
              {
                num: "AI 04",
                title: t(
                  "Daily Closing Summary",
                  "Ringkasan Penutupan Harian"
                ),
                desc: t(
                  "One-paragraph end-of-day recap covering total revenue, Cash vs DuitNow QR split, top barber, repeat vs new guests, and no-shows — via WhatsApp or email.",
                  "Ringkasan hujung hari meliputi jumlah jualan, Tunai vs DuitNow QR, barber terbaik, pelanggan berulang & tidak hadir — melalui WhatsApp atau emel."
                ),
              },
              {
                num: "AI 05",
                title: t(
                  "Self-Learning Wait-Time ETA",
                  "Anggaran Masa Tunggu Belajar Sendiri"
                ),
                desc: t(
                  "Learns each barber's real cutting speed day by day from completed tickets to give accurate live wait times on the check-in page & TV board.",
                  "Belajar kelajuan guntingan sebenar setiap barber dari hari ke hari untuk anggaran masa tunggu yang tepat di halaman daftar masuk & TV."
                ),
              },
              {
                num: "AI 06",
                title: t(
                  "Zero-Wait Barber Switch",
                  "Cadangan Tukar Barber Tanpa Tunggu"
                ),
                desc: t(
                  "Automatically detects when a customer's chosen barber has a long queue and suggests an open barber right now for zero wait.",
                  "Kesan automatik apabila barber pilihan beratur panjang dan cadangkan barber yang tersedia sekarang tanpa menunggu."
                ),
              },
              {
                num: "AI 07",
                title: t(
                  "Peak-Hour & Quiet Advisor",
                  "Penasihat Waktu Puncak & Tenang"
                ),
                desc: t(
                  "Analyzes 60-day booking patterns to show customers quiet hours (<10m wait) and sends Peak Rush Alerts to owners in the Console.",
                  "Analisis corak tempahan 60 hari untuk tunjukkan waktu tenang kepada pelanggan serta amaran waktu puncak kepada pemilik di Konsol."
                ),
              },
              {
                num: "AI 08",
                title: t(
                  "Returning-Guest Auto-Fill",
                  "Auto-Isi Pelanggan Tetap"
                ),
                desc: t(
                  "Recognizes repeat customers by phone number, auto-fills their name, and lets them select their usual haircut & barber in one tap.",
                  "Kenal pasti pelanggan berulang melalui nombor telefon, auto-isi nama & pilih servis serta barber biasa dengan satu klik."
                ),
              },
            ].map((card) => (
              <div
                key={card.num}
                className="w-[76vw] shrink-0 snap-start rounded-xl border border-white/15 bg-white/5 p-5 backdrop-blur-xs sm:w-[290px] md:w-auto"
              >
                <div className="font-mono text-[11px] font-bold tracking-wider text-emerald-300">
                  {card.num}
                </div>
                <h3 className="mt-2 text-sm font-bold text-white">
                  {card.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-white/75">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/5 px-5 py-3.5 text-xs text-white/85">
            <div className="flex items-center gap-2.5">
              <Award className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>
                {t(
                  "Plus built-in Digital Loyalty Stamp Cards — auto-detects customer stamps by phone number and unlocks rewards automatically.",
                  "Lengkap dengan Kad Kesetiaan Digital — kesan cop pelanggan automatik melalui nombor telefon & buka ganjaran secara automatik."
                )}
              </span>
            </div>
            <Link
              href="/onboarding?plan=trial"
              className="shrink-0 font-semibold text-emerald-300 hover:text-white"
            >
              {t("Try Free 7 Days →", "Cuba Percuma 7 Hari →")}
            </Link>
          </div>
        </section>

        {/* Alternating Visual Feature Showcases */}
        <section id="features" className="space-y-20">
          {showcases.map((item, idx) => {
            const reverse = idx % 2 === 1;
            return (
              <div
                key={item.url + idx}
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
                      <span className="truncate font-mono text-[10px] text-stone-600">
                        {item.url}
                      </span>
                      <span className="w-8" />
                    </div>
                    <div className="aspect-[16/10] w-full overflow-hidden bg-stone-100">
                      <Image
                        src={item.image}
                        alt={item.title}
                        width={item.imgWidth}
                        height={item.imgHeight}
                        sizes="(max-width: 1024px) 100vw, 660px"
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
        </section>

        {/* Live Example Gallery */}
        <section id="examples" className="space-y-8">
          <div className="flex flex-col items-start justify-between gap-3 border-b border-stone-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#113C2D]">
                {t("Live Example Shop", "Contoh Kedai Langsung")}
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                {t(
                  "Try Crown & Blade Barbershop live.",
                  "Cuba Crown & Blade Barbershop secara langsung."
                )}
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                {t(
                  "Click any screen below to experience exactly what your customers and staff will see.",
                  "Klik mana-mana skrin di bawah untuk mencuba pengalaman pelanggan & staf."
                )}
              </p>
            </div>
            <Link
              href="/demo"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50"
            >
              {t("Guided 7-Step Walkthrough", "Panduan 7 Langkah")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0">
            {[
              {
                title: t(
                  "Customer Booking & QR Page",
                  "Halaman Tempahan & QR Pelanggan"
                ),
                subtitle: t(
                  "What your customers see on their phone",
                  "Paparan pelanggan di telefon pintar"
                ),
                image: "/demo/03-checkin.png",
                imgWidth: 1440,
                imgHeight: 900,
                href: "/crown-blade",
                badge: t("Customer View", "Paparan Pelanggan"),
                note: t(
                  "Try selecting a service, barber & pre-book slot.",
                  "Cuba pilih servis, barber & slot tempahan."
                ),
              },
              {
                title: t(
                  "Lobby Smart TV Queue Board",
                  "Papan Giliran Smart TV Lobi"
                ),
                subtitle: t(
                  "What plays on your waiting-area TV",
                  "Paparan TV di ruang menunggu"
                ),
                image: "/demo/04-display.png",
                imgWidth: 1600,
                imgHeight: 900,
                href: "/crown-blade/display",
                badge: t("TV Display", "Paparan TV"),
                note: t(
                  "Includes Now Serving, call chime, voice & music.",
                  "Lengkap dengan Sedang Dilayan, loceng, suara & muzik."
                ),
              },
              {
                title: t(
                  "Staff & Owner Operations Console",
                  "Konsol Operasi Staf & Pemilik"
                ),
                subtitle: t(
                  "What your team uses every day",
                  "Digunakan oleh pasukan anda setiap hari"
                ),
                image: "/demo/05-console.png",
                imgWidth: 1440,
                imgHeight: 900,
                href: "/crown-blade/admin",
                badge: t("Admin View", "Paparan Admin"),
                note: t(
                  "Demo Staff PIN: 1234 • Owner PIN: 0000",
                  "PIN Staf Demo: 1234 • PIN Pemilik: 0000"
                ),
              },
            ].map((ex) => (
              <Link
                key={ex.href}
                href={ex.href}
                className="group flex w-[82vw] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs transition hover:border-[#113C2D] hover:shadow-md sm:w-[320px] md:w-auto"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
                  <Image
                    src={ex.image}
                    alt={ex.title}
                    width={ex.imgWidth}
                    height={ex.imgHeight}
                    sizes="(max-width: 768px) 100vw, 380px"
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
                    <p className="mt-0.5 text-xs text-stone-600">
                      {ex.subtitle}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
                    <span className="text-[11px] text-stone-600">{ex.note}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#113C2D]">
                      {t("Open", "Buka")}
                      <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Active Barbershop Directory */}
        {showActiveShops && shops.length > 0 && (
          <section id="workspaces" className="space-y-6">
            <div className="flex flex-col justify-between gap-2 border-b border-stone-200 pb-4 sm:flex-row sm:items-end">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone-600">
                  {t("Shop Directory", "Direktori Kedai")}
                </div>
                <h2 className="mt-1 text-xl font-semibold text-stone-900">
                  {t(
                    "Active Barbershops on Barbers",
                    "Kedai Gunting Aktif di Barbers"
                  )}
                </h2>
              </div>
              <Link
                href="/onboarding"
                className="text-xs font-semibold text-[#113C2D] hover:underline"
              >
                {t("+ Register new barbershop", "+ Daftar kedai baharu")}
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
                          width={40}
                          height={40}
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
                        <div className="mt-1 font-mono text-xs text-stone-600">
                          /{shop.slug}
                          {shop.ssmNumber ? ` • SSM ${shop.ssmNumber}` : ""}
                        </div>
                        {shop.address && (
                          <div className="mt-1 text-xs text-stone-600">
                            {shop.address}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums text-stone-600">
                      <div>
                        {shop.barberCount} {t("barbers", "barber")}
                      </div>
                      <div>
                        {shop.queueCount} {t("queued", "giliran")}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
                    <Link
                      href={`/${shop.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
                    >
                      <Scissors className="h-3.5 w-3.5" />
                      {t("Customer QR", "QR Pelanggan")}
                    </Link>
                    <Link
                      href={`/${shop.slug}/admin`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 text-stone-600" />
                      {t("Console", "Konsol")}
                    </Link>
                    <Link
                      href={`/${shop.slug}/display`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
                    >
                      <Monitor className="h-3.5 w-3.5 text-stone-600" />
                      {t("Queue Board", "Papan Giliran")}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Pricing */}
        <section id="pricing" className="space-y-8">
          <div className="flex flex-col items-start justify-between gap-4 border-b border-stone-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone-600">
                {t("Simple Monthly & Yearly Plans", "Pelan Bulanan & Tahunan Ringkas")}
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-900">
                {t("Transparent Pricing Plans", "Pelan Harga Telus")}
              </h2>
              <p className="mt-1 text-xs text-stone-600">
                {t(
                  "No iPad, TV, or special hardware supplied. Run on any phone, tablet, laptop, or Smart TV browser you already own.",
                  "Tiada iPad, TV atau perkakasan khas dibekalkan. Guna telefon, tablet, laptop atau Smart TV sedia ada anda."
                )}
              </p>
            </div>

            {(() => {
              const maxDiscount = getMaxYearlyDiscountPercent(plans);
              return (
                <div className="inline-flex shrink-0 items-center rounded-full border border-stone-200 bg-stone-100 p-1 text-xs font-semibold shadow-xs">
                  <button
                    type="button"
                    onClick={() => setBillingCycle("monthly")}
                    className={`rounded-full px-4 py-1.5 transition ${
                      billingCycle === "monthly"
                        ? "bg-white text-stone-900 shadow-xs"
                        : "text-stone-600 hover:text-stone-800"
                    }`}
                  >
                    {t("Monthly", "Bulanan")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle("yearly")}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition ${
                      billingCycle === "yearly"
                        ? "bg-[#113C2D] text-white shadow-xs"
                        : "text-stone-600 hover:text-stone-800"
                    }`}
                  >
                    {t("Yearly", "Tahunan")}
                    {maxDiscount > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          billingCycle === "yearly"
                            ? "bg-emerald-400 text-[#0C2C21]"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {t(`Save up to ${maxDiscount}%`, `Jimat hingga ${maxDiscount}%`)}
                      </span>
                    )}
                  </button>
                </div>
              );
            })()}
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => {
              const isTrial = plan.id === "trial";
              const savings = computeYearlySavings(
                plan.priceMyr,
                plan.yearlyPriceMyr
              );
              const showYearly = !isTrial && billingCycle === "yearly";

              return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-xl border p-6 ${
                  plan.highlight
                    ? "border-[#113C2D] bg-white shadow-sm ring-1 ring-[#113C2D]/10"
                    : "border-stone-200 bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-stone-900">
                      {translatedPlanName(plan)}
                    </h3>
                    {plan.highlight && (
                      <span className="shrink-0 rounded bg-[#113C2D]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#113C2D]">
                        {t("Recommended", "Disyorkan")}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 min-h-[76px]">
                    {isTrial ? (
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold tracking-tight tabular-nums text-stone-900">
                          RM {plan.priceMyr}
                        </span>
                        <span className="text-xs text-stone-600">
                          {planPeriodLabel(plan.id)}
                        </span>
                      </div>
                    ) : showYearly ? (
                      <div className="space-y-1.5">
                        {savings.hasDiscount && (
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono text-stone-500 line-through">
                              RM {savings.fullAnnualPrice}
                            </span>
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                              {t(
                                `SAVE ${savings.discountPercent}%`,
                                `JIMAT ${savings.discountPercent}%`
                              )}
                            </span>
                          </div>
                        )}
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl font-bold tracking-tight tabular-nums text-stone-900">
                            RM {savings.effectiveYearlyPrice}
                          </span>
                          <span className="text-xs text-stone-600">
                            {t("/yr", "/thn")}
                          </span>
                        </div>
                        {savings.hasDiscount ? (
                          <div className="inline-flex rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                            ≈ RM {savings.monthlyEquivalentRounded}
                            {t("/mo", "/bln")} •{" "}
                            {t(
                              `Save RM ${savings.savingsMyr}`,
                              `Jimat RM ${savings.savingsMyr}`
                            )}
                          </div>
                        ) : (
                          <div className="text-[11px] text-stone-600">
                            ≈ RM {savings.monthlyEquivalentRounded}
                            {t("/mo", "/bln")}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl font-bold tracking-tight tabular-nums text-stone-900">
                            RM {plan.priceMyr}
                          </span>
                          <span className="text-xs text-stone-600">
                            {planPeriodLabel(plan.id)}
                          </span>
                        </div>
                        {savings.hasDiscount && (
                          <button
                            type="button"
                            onClick={() => setBillingCycle("yearly")}
                            className="w-full rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-left text-[11px] leading-snug text-emerald-900 transition hover:bg-emerald-100/70"
                          >
                            {t("Yearly is", "Tahunan cuma")}{" "}
                            <strong className="font-mono">
                              RM {savings.effectiveYearlyPrice}
                            </strong>{" "}
                            (~RM {savings.monthlyEquivalentRounded}
                            {t("/mo", "/bln")}),{" "}
                            <strong>
                              {t(
                                `save RM ${savings.savingsMyr}`,
                                `jimat RM ${savings.savingsMyr}`
                              )}
                            </strong>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-stone-600">
                    {plan.desc}
                  </p>

                  <ul className="mt-5 space-y-2.5 border-t border-stone-100 pt-5">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs text-stone-700"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#113C2D]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/onboarding?plan=${plan.id}${!isTrial ? `&cycle=${billingCycle}` : ""}`}
                  className={`mt-6 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
                    plan.highlight
                      ? "bg-[#113C2D] text-white hover:bg-[#0C2C21]"
                      : "border border-stone-300 bg-stone-50 text-stone-800 hover:bg-stone-100"
                  }`}
                >
                  {plan.id === "trial"
                    ? t("Start 7-Day Free Trial", "Mula Percubaan 7 Hari")
                    : `${t("Select", "Pilih")} ${plan.name}`}
                </Link>
              </div>
              );
            })}
          </div>

          {/* Package Comparison Table */}
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
            <div className="border-b border-stone-200 bg-stone-50 px-5 py-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                {t("Compare Packages", "Bandingkan Pakej")}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-600">
                    <th className="px-5 py-3">{t("Feature", "Ciri")}</th>
                    <th className="px-5 py-3">
                      {t("7-Day Trial", "Percubaan 7 Hari")}
                    </th>
                    <th className="px-5 py-3">Starter</th>
                    <th className="px-5 py-3 text-[#113C2D]">Pro</th>
                    <th className="px-5 py-3">Enterprise</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  {[
                    [
                      t("Duration / Billing", "Tempoh / Bil"),
                      t("7 Days Free", "7 Hari Percuma"),
                      t("Monthly / Yearly", "Bulanan / Tahunan"),
                      t("Monthly / Yearly", "Bulanan / Tahunan"),
                      t("Monthly / Yearly", "Bulanan / Tahunan"),
                    ],
                    [
                      t("Active Barbers", "Barber Aktif"),
                      t("Unlimited", "Tanpa Had"),
                      t("Up to 3", "Hingga 3"),
                      t("Unlimited", "Tanpa Had"),
                      t("Unlimited", "Tanpa Had"),
                    ],
                    [
                      t("Shop Branches", "Cawangan Kedai"),
                      t("1 Shop", "1 Kedai"),
                      t("1 Shop", "1 Kedai"),
                      t("1 Shop", "1 Kedai"),
                      t("Up to 5 Branches", "Hingga 5 Cawangan"),
                    ],
                    [
                      t(
                        "Dedicated Booking Link & Counter QR",
                        "Pautan Tempahan & QR Kaunter"
                      ),
                      true,
                      true,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Live Available / Busy / Off Chair Status",
                        "Status Kerusi Tersedia / Sibuk / Tutup"
                      ),
                      true,
                      true,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Custom Service Durations & Working Hours",
                        "Tempoh Servis & Waktu Operasi"
                      ),
                      true,
                      true,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Cash & DuitNow QR Checkout (0% Commission)",
                        "Bayaran Tunai & DuitNow QR (0% Komisen)"
                      ),
                      true,
                      true,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Staff & Owner PIN Access + Auto Google SEO",
                        "Akses PIN Staf & Pemilik + SEO Google Automatik"
                      ),
                      true,
                      true,
                      true,
                      true,
                    ],
                    [
                      t(
                        "English, Bahasa Melayu & Tamil (EN / BM / தமிழ்) Toggle",
                        "Tukar Bahasa Inggeris, Bahasa Melayu & Tamil"
                      ),
                      true,
                      true,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Returning Customer Phone Auto-Fill (1-Tap Usual)",
                        "Auto-Isi Pelanggan Tetap Ikut Telefon (1-Klik Servis Biasa)"
                      ),
                      true,
                      true,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Turn Chime, Phone Vibration & Save Ticket to WhatsApp",
                        "Bunyi Giliran, Getaran Telefon & Simpan Tiket ke WhatsApp"
                      ),
                      true,
                      true,
                      true,
                      true,
                    ],
                    [
                      t(
                        "1-Click No-Show & Call Next + Repeat No-Show Flag",
                        "1-Klik Tidak Hadir & Panggil Seterusnya + Tanda Ulangan"
                      ),
                      true,
                      true,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Advance Pre-Booking & Slot Conflict Protection",
                        "Tempahan Awal & Sekatan Pertindihan Slot"
                      ),
                      true,
                      false,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Lobby TV Queue Board + Voice Call-Out & YouTube Music",
                        "Papan TV Lobi + Panggilan Suara & Muzik YouTube"
                      ),
                      true,
                      false,
                      true,
                      true,
                    ],
                    [
                      t(
                        "3h / 1h / 30m & 1-Month Auto-Reminders",
                        "Peringatan Auto 3j / 1j / 30m & 1 Bulan"
                      ),
                      true,
                      false,
                      true,
                      true,
                    ],
                    [
                      t(
                        "AI Haircut & Beard Style Recommender",
                        "Cadangan Gaya Rambut & Jambang AI"
                      ),
                      true,
                      false,
                      true,
                      true,
                    ],
                    [
                      t(
                        "AI Smart Service Upsell (Owner Toggle & Pricing)",
                        "Upsell Servis Pintar AI (Suis & Harga Pemilik)"
                      ),
                      true,
                      false,
                      true,
                      true,
                    ],
                    [
                      t(
                        "AI WhatsApp Follow-Up & Promo Drafts",
                        "Draf Follow-Up & Promo WhatsApp AI"
                      ),
                      true,
                      false,
                      true,
                      true,
                    ],
                    [
                      t(
                        "AI Daily Owner Closing Summary (WhatsApp / Email)",
                        "Ringkasan Penutupan Harian Pemilik AI (WhatsApp / Emel)"
                      ),
                      true,
                      false,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Digital Loyalty Stamp Card (Phone Auto-Detect)",
                        "Kad Kesetiaan Digital (Kesan Nombor Telefon Automatik)"
                      ),
                      true,
                      false,
                      true,
                      true,
                    ],
                    [
                      t(
                        "AI Zero-Wait Barber Switch & Peak-Hour Advisor",
                        "Cadangan AI Tukar Barber Tanpa Tunggu & Waktu Puncak"
                      ),
                      true,
                      false,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Per-Barber Commission % & Shop Net Profit Report",
                        "Komisen % Setiap Barber & Laporan Untung Bersih Kedai"
                      ),
                      true,
                      false,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Owner Top Barbers & CSV/PDF Commission Report",
                        "Ranking Barber & Laporan Komisen CSV/PDF"
                      ),
                      true,
                      false,
                      true,
                      true,
                    ],
                    [
                      t(
                        "Multi-Branch Switcher & Combined Sales Dashboard",
                        "Penukar Cawangan & Papan Jualan Gabungan"
                      ),
                      false,
                      false,
                      false,
                      true,
                    ],
                    [
                      t(
                        "Priority Onboarding & WhatsApp Support",
                        "Bimbingan & Sokongan WhatsApp Keutamaan"
                      ),
                      false,
                      false,
                      false,
                      true,
                    ],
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
                    name: "Can I reuse the same SSM for another 7-day free trial?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "No. Each SSM registration is eligible for one 7-day free trial. After 7 days, simply subscribe to Starter, Pro, or Enterprise to keep using your shop.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "Which languages are supported for walk-in customers?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Customers scanning your Counter QR can choose English, Bahasa Melayu, or Tamil immediately, making self check-in effortless for everyone.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "How does Barbers estimate waiting times?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Barbers learns each barber's actual cutting speed per service day by day from completed cuts, simulating the live queue across active chairs to show accurate wait times and arrival ETAs.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "How much does Barbers cost per month?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Barbers offers a 7-Day Free Trial (RM 0), Starter at RM 49/month (up to 3 barbers), Pro at RM 99/month (unlimited barbers, TV Queue Board, Pre-Booking, Loyalty & AI tools), and Enterprise at RM 199/month (up to 5 branches under 1 SSM).",
                    },
                  },
                ],
              }),
            }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "HowTo",
                name: "How to Set Up Online Booking & QR Queue for Your Barbershop",
                description:
                  "Launch your barbershop's own booking link, printable A4 Counter QR poster, and Lobby TV Queue Board in 1 minute with zero hardware cost.",
                totalTime: "PT1M",
                step: [
                  {
                    "@type": "HowToStep",
                    position: 1,
                    name: "Register Your Barbershop",
                    text: "Enter your shop name, clean URL (www.barbers.com.my/your-shop), SSM number, opening hours, and barbers.",
                    url: "https://www.barbers.com.my/onboarding?plan=trial",
                  },
                  {
                    "@type": "HowToStep",
                    position: 2,
                    name: "Print Your A4 Counter QR & Share Your Link",
                    text: "Print the single-page A4 Counter QR poster for your shop door and paste your booking link in Instagram, TikTok, and Google Maps.",
                  },
                  {
                    "@type": "HowToStep",
                    position: 3,
                    name: "Manage Live Cuts & Collect Cash or DuitNow QR",
                    text: "Start cuts in one tap from your phone Console, display live turns on your Lobby Smart TV, and collect 100% of payments directly.",
                  },
                ],
              }),
            }}
          />
          <div className="border-b border-stone-200 pb-4">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone-600">
              {t("Frequently Asked Questions", "Soalan Lazim")}
            </div>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">
              {t("About Barbers", "Mengenai Barbers")}
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                q: t(
                  "What is Barbers (www.barbers.com.my)?",
                  "Apakah itu Barbers (www.barbers.com.my)?"
                ),
                a: t(
                  "An online booking, walk-in QR queue, Lobby TV board, and sales tracking system built for Malaysian barbershops.",
                  "Sistem tempahan dalam talian, giliran QR walk-in, papan Smart TV lobi & penjejakan jualan khas untuk kedai gunting rambut."
                ),
              },
              {
                q: t(
                  "Do I need to buy an iPad or TV hardware?",
                  "Perlu beli iPad atau perkakasan TV khas?"
                ),
                a: t(
                  "No. You don't need to buy any special machine — just open Barbers on any smartphone, iPad, laptop, or Smart TV you already own.",
                  "Tidak perlu. Hanya buka Barbers pada mana-mana telefon pintar, iPad, laptop atau Smart TV yang anda sudah ada."
                ),
              },
              {
                q: t(
                  "How does the 7-day free trial work?",
                  "Bagaimana percubaan percuma 7 hari berfungsi?"
                ),
                a: t(
                  "You get full Pro access free for 7 days (one trial per SSM). After 7 days, you will be prompted to subscribe to continue using your shop.",
                  "Anda dapat akses penuh Pro percuma selama 7 hari (1 percubaan setiap SSM). Selepas 7 hari, anda akan diminta melanggan pakej untuk meneruskan penggunaan."
                ),
              },
              {
                q: t(
                  "How do customers pay for their haircut?",
                  "Bagaimana pelanggan membuat bayaran?"
                ),
                a: t(
                  "Customers pay your barbershop directly via Cash or your shop's DuitNow QR, while the Operations Console tracks daily, monthly, and per-barber revenue.",
                  "Pelanggan bayar terus ke kedai anda melalui Tunai atau DuitNow QR kedai anda, dan Konsol merekodkan jualan harian, bulanan serta mengikut barber."
                ),
              },
            ].map((item) => (
              <div
                key={item.q}
                className="rounded-xl border border-stone-200 bg-white p-5"
              >
                <h3 className="text-sm font-semibold text-stone-900">
                  {item.q}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Closing Editorial CTA */}
        <section className="rounded-2xl bg-[#113C2D] px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t(
              "Ready to make your barbershop easier to run?",
              "Bersedia memudahkan pengurusan kedai gunting anda?"
            )}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/80">
            {t(
              "Get your own booking link, door QR queue, and Lobby TV screen live in 1 minute. Try free for 7 days — RM 0 upfront.",
              "Aktifkan pautan tempahan, giliran QR pintu & skrin TV lobi dalam 1 minit. Cuba percuma 7 hari — RM 0 pendahuluan."
            )}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/onboarding?plan=trial"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#113C2D] transition hover:bg-stone-100"
            >
              {t("Start 7-Day Free Trial", "Mula Percubaan 7 Hari")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#examples"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/10"
            >
              {t("Try Live Examples First", "Cuba Contoh Langsung Dahulu")}
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-stone-600 sm:flex-row sm:px-6">
          <span>
            © {new Date().getFullYear()} www.barbers.com.my.{" "}
            {t("All rights reserved.", "Hak cipta terpelihara.")}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <div className="flex items-center gap-2">
              <a
                href="https://www.instagram.com/barbers.com.my"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                title="Instagram"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 transition hover:border-[#113C2D] hover:bg-white hover:text-[#113C2D]"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>Instagram</span>
              </a>
              <a
                href="https://www.tiktok.com/@barbers.com.my"
                target="_blank"
                rel="noreferrer"
                aria-label="TikTok"
                title="TikTok"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 transition hover:border-[#113C2D] hover:bg-white hover:text-[#113C2D]"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
                </svg>
                <span>TikTok</span>
              </a>
              <a
                href="https://www.threads.net/@barbers.com.my"
                target="_blank"
                rel="noreferrer"
                aria-label="Threads"
                title="Threads"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 transition hover:border-[#113C2D] hover:bg-white hover:text-[#113C2D]"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32l-1.757-1.182c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221Z" />
                </svg>
                <span>Threads</span>
              </a>
            </div>
            <Link
              href="/barbershop"
              className="font-medium text-stone-600 transition hover:text-[#113C2D]"
            >
              {t("Malaysia Cities", "Lokasi Malaysia")}
            </Link>
            <Link
              href="/terms"
              className="font-medium text-stone-600 transition hover:text-[#113C2D]"
            >
              {t("Terms of Service", "Terma Perkhidmatan")}
            </Link>
            <Link
              href="/privacy"
              className="font-medium text-stone-600 transition hover:text-[#113C2D]"
            >
              {t("Privacy Notice", "Notis Privasi")}
            </Link>
            <a
              href="mailto:barbersinfosys@gmail.com"
              className="font-medium text-stone-600 transition hover:text-[#113C2D]"
            >
              {t("Support", "Sokongan")}: barbersinfosys@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
