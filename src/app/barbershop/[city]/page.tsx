import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  MapPin,
  Monitor,
  QrCode,
  Scissors,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  getMalaysiaCityBySlug,
  MALAYSIA_BARBERSHOP_CITIES,
} from "@/lib/malaysiaCities";

export function generateStaticParams() {
  return MALAYSIA_BARBERSHOP_CITIES.map((c) => ({ city: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city: citySlug } = await params;
  const info = getMalaysiaCityBySlug(citySlug);
  if (!info) {
    return {
      title: "Sistem Barbershop Malaysia | Barbers",
    };
  }
  const title = `Sistem Barbershop ${info.city} — Queue QR, TV Board & Booking Online | Barbers`;
  const description = `Barbers (www.barbers.com.my) ialah sistem pengurusan barbershop & kedai gunting rambut terbaik di ${info.city}, ${info.state}. Walk-in QR queue, TV Queue Board suara panggilan, DuitNow QR POS, komisen barber & AI. Percubaan percuma 7 hari.`;
  const canonicalUrl = `https://www.barbers.com.my/barbershop/${info.slug}`;

  return {
    title,
    description,
    keywords: [
      `sistem barbershop ${info.city.toLowerCase()}`,
      `barbershop queue system ${info.city.toLowerCase()}`,
      `sistem kedai gunting rambut ${info.city.toLowerCase()}`,
      `barber booking online ${info.city.toLowerCase()}`,
      `pos system barbershop ${info.state.toLowerCase()}`,
      `queue qr barbershop malaysia`,
      "barbers.com.my",
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Barbers Malaysia",
      locale: "ms_MY",
      type: "website",
    },
  };
}

export default async function CityBarbershopSeoPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city: citySlug } = await params;
  const info = getMalaysiaCityBySlug(citySlug);
  if (!info) notFound();

  const faqs = [
    {
      q: `Bagaimana sistem QR queue Barbers membantu kedai gunting di ${info.city}?`,
      a: `Pelanggan walk-in di ${info.city} hanya perlu imbas QR kaunter atau pautan kedai anda, pilih servis & barber pilihan, dan pantau giliran dari telefon dengan bunyi & getaran automatik apabila hampir giliran mereka.`,
    },
    {
      q: `Adakah Barbers menyokong TV Queue Board dan suara panggilan automatik?`,
      a: `Ya. Paparan TV Queue Board menunjukkan status kerusi setiap barber secara langsung, senarai Up Next, muzik latar YouTube kedai, dan suara panggilan automatik dengan bunyi loceng apabila pelanggan seterusnya dipanggil.`,
    },
    {
      q: `Bolehkah kira komisen barber dan jualan Tunai vs DuitNow QR?`,
      a: `Boleh. Anda boleh tetapkan peratus komisen (%) untuk setiap barber di ${info.city} dan lihat laporan harian serta bulanan untuk jumlah kutipan Tunai, DuitNow QR, bayaran komisen barber, dan untung bersih kedai.`,
    },
    {
      q: `Berapa harga sistem Barbers untuk kedai gunting di ${info.state}?`,
      a: `Anda boleh mula dengan Percubaan Percuma 7 Hari (semua ciri Pro dibuka). Selepas itu, pakej bermula dari Starter RM 29/bulan, Pro RM 49/bulan, dan Enterprise RM 159/bulan untuk sehingga 5 cawangan di bawah 1 SSM.`,
    },
    {
      q: `Adakah pelanggan boleh guna dalam Bahasa Melayu, Inggeris, dan Tamil?`,
      a: `Ya, halaman daftar masuk pelanggan, papan TV, dan konsol barber menyokong penukaran segera antara EN, BM, dan தமிழ்.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: `Barbers Malaysia — Sistem Barbershop ${info.city}`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: `https://www.barbers.com.my/barbershop/${info.slug}`,
        areaServed: {
          "@type": "City",
          name: info.city,
          containedInPlace: {
            "@type": "State",
            name: info.state,
          },
        },
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "MYR",
          lowPrice: "29",
          highPrice: "159",
          offerCount: "3",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Barbers Malaysia",
            item: "https://www.barbers.com.my",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Barbershop Cities",
            item: "https://www.barbers.com.my/barbershop",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: `Sistem Barbershop ${info.city}`,
            item: `https://www.barbers.com.my/barbershop/${info.slug}`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.a,
          },
        })),
      },
    ],
  };

  const otherCities = MALAYSIA_BARBERSHOP_CITIES.filter(
    (c) => c.slug !== info.slug
  );

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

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
              href="/barbershop"
              className="hidden text-xs font-medium text-stone-600 hover:text-stone-900 sm:inline"
            >
              All Cities
            </Link>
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

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6">
        {/* Hero */}
        <section className="rounded-2xl border border-stone-200 bg-white p-7 shadow-xs sm:p-10">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#113C2D]">
            <MapPin className="h-3.5 w-3.5" />
            {info.city}, {info.state}
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
            Sistem Barbershop {info.city} — Queue QR, TV Board &amp; Booking
            Online
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-stone-600 sm:text-base">
            <strong>Barbers (www.barbers.com.my)</strong> ialah sistem
            pengurusan barbershop &amp; kedai gunting rambut moden untuk pemilik
            kedai di <strong>{info.city}</strong> ({info.areas}). Urus giliran
            walk-in QR, tempahan awal, papan TV dengan suara panggilan, DuitNow
            QR &amp; Tunai POS, komisen barber, dan kesetiaan pelanggan dalam
            satu platform.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 rounded-lg bg-[#113C2D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0C2C21]"
            >
              Daftar Percubaan Percuma 7 Hari
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/#how-it-works"
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-50"
            >
              Lihat Cara Sistem Berfungsi
            </Link>
          </div>
        </section>

        {/* Core Features */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-stone-900">
            Kenapa Kedai Gunting di {info.city} Memilih Barbers?
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: QrCode,
                title: "Walk-In QR Queue & Auto-Fill Pelanggan",
                desc: "Pelanggan imbas QR kaunter, pilih servis & barber. Pelanggan ulangan hanya masukkan nombor telefon untuk auto-isi nama dan servis biasa mereka.",
              },
              {
                icon: Monitor,
                title: "TV Queue Board & Suara Panggilan",
                desc: "Paparan TV ruang menunggu dengan status kerusi langsung, muzik YouTube kedai, dan suara panggilan automatik beserta bunyi loceng.",
              },
              {
                icon: Wallet,
                title: "POS Tunai / DuitNow QR & Komisen Barber",
                desc: "Rekod bayaran Tunai vs DuitNow QR, tetapkan % komisen setiap barber, dan kira bayaran harian barber serta untung bersih kedai secara automatik.",
              },
              {
                icon: Sparkles,
                title: "AI Peak-Hour, Zero-Wait & Style Recommender",
                desc: "AI cadangkan gaya rambut ikut bentuk muka, bantu tukar ke barber tanpa tunggu, dan beri amaran waktu puncak kepada pemilik.",
              },
              {
                icon: Award,
                title: "Kad Kesetiaan Digital (Loyalty Stamp)",
                desc: "Kesan pelanggan tetap secara automatik melalui nombor telefon — tiada kad fizikal yang mudah hilang.",
              },
              {
                icon: CheckCircle2,
                title: "3 Bahasa (EN / BM / தமிழ்) + Multi-Cawangan",
                desc: "Mesra pelanggan berbilang kaum di Malaysia dan sokong sehingga 5 cawangan di bawah 1 SSM melalui pakej Enterprise.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#113C2D]/10 text-[#113C2D]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-stone-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing Summary */}
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Harga Telus untuk Barbershop di {info.city}
              </h2>
              <p className="mt-1 text-xs text-stone-500">
                Bayaran mudah melalui ToyyibPay (FPX &amp; DuitNow QR). Tiada
                caj tersembunyi.
              </p>
            </div>
            <Link
              href="/onboarding"
              className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
            >
              Mula Percuma 7 Hari
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              {
                name: "Starter",
                price: "RM 29/bln",
                note: "Sehingga 3 barber • QR Queue & DuitNow POS",
              },
              {
                name: "Pro",
                price: "RM 49/bln",
                note: "Barber tanpa had • TV Board, Pre-Book, Loyalty & AI",
              },
              {
                name: "Enterprise",
                price: "RM 159/bln",
                note: "Sehingga 5 cawangan barbershop bawah 1 SSM",
              },
            ].map((p) => (
              <div
                key={p.name}
                className="rounded-xl border border-stone-200 bg-stone-50 p-4"
              >
                <div className="text-xs font-semibold text-stone-900">
                  {p.name}
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-[#113C2D]">
                  {p.price}
                </div>
                <div className="mt-1 text-[11px] text-stone-600">{p.note}</div>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-stone-900">
            Soalan Lazim — Sistem Barbershop {info.city}
          </h2>
          <div className="space-y-3">
            {faqs.map((f) => (
              <div
                key={f.q}
                className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
              >
                <h3 className="text-sm font-semibold text-stone-900">{f.q}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                  {f.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Other Malaysian Cities (Internal SEO Mesh) */}
        <section className="space-y-3 border-t border-stone-200 pt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Lokasi Barbershop Lain di Malaysia
          </h2>
          <div className="flex flex-wrap gap-2">
            {otherCities.map((c) => (
              <Link
                key={c.slug}
                href={`/barbershop/${c.slug}`}
                className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:border-[#113C2D]/40 hover:text-[#113C2D]"
              >
                Sistem Barbershop {c.city}
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
