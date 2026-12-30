"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Scissors,
  AlertCircle,
  Upload,
  ImageIcon,
  CheckCircle2,
  Mail,
} from "lucide-react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/lib/i18n";
import { compressImageFile } from "@/lib/imageCompress";
import {
  computeYearlySavings,
  getMaxYearlyDiscountPercent,
  type BillingCycle,
} from "@/lib/plans";
import type { SaasPlanConfig, ShopSettings } from "@/lib/types";

const FIELD_CLASS =
  "h-11 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-sm text-stone-900 placeholder-stone-400 transition focus:border-[#113C2D] focus:ring-2 focus:ring-[#113C2D]/10 focus:outline-none";

const LABEL_CLASS =
  "mb-1.5 block text-xs font-medium text-stone-700 leading-none";

export default function OnboardingPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [planPrices, setPlanPrices] = useState<Record<string, number>>({
    trial: 0,
    starter: 49,
    pro: 99,
    enterprise: 199,
  });
  const [yearlyPlanPrices, setYearlyPlanPrices] = useState<
    Record<string, number>
  >({
    trial: 0,
    starter: 490,
    pro: 990,
    enterprise: 1990,
  });
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  const [logoUrl, setLogoUrl] = useState("");
  const [logoName, setLogoName] = useState("");
  const [shopName, setShopName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [ssmName, setSsmName] = useState("");
  const [ssmNumber, setSsmNumber] = useState("");
  const [address, setAddress] = useState("");
  const [defaultDurationMin, setDefaultDurationMin] = useState("30");
  const [openTime, setOpenTime] = useState("10:00");
  const [closeTime, setCloseTime] = useState("22:00");
  const [currency, setCurrency] = useState("RM");
  const [barberNames, setBarberNames] = useState("Aiman, Hakim, Zul");
  const [plan, setPlan] = useState<
    "trial" | "starter" | "pro" | "enterprise"
  >("trial");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existingSlug, setExistingSlug] = useState<string | null>(null);
  const [createdShop, setCreatedShop] = useState<{
    shop: ShopSettings;
    emailsSent: boolean;
  } | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const sp = new URLSearchParams(window.location.search);
        const param = sp.get("plan");
        if (
          param === "trial" ||
          param === "starter" ||
          param === "pro" ||
          param === "enterprise"
        ) {
          setPlan(param);
        }
        if (sp.get("cycle") === "yearly") {
          setBillingCycle("yearly");
        }
      } catch {
        // Ignore URL parse error
      }
    });

    fetch("/api/shops", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.plans)) {
          const map: Record<string, number> = {};
          const yMap: Record<string, number> = {};
          for (const p of d.plans as SaasPlanConfig[]) {
            map[p.id] = p.priceMyr;
            yMap[p.id] = p.yearlyPriceMyr ?? 0;
          }
          setPlanPrices((prev) => ({ ...prev, ...map }));
          setYearlyPlanPrices((prev) => ({ ...prev, ...yMap }));
        }
      })
      .catch(() => {});
  }, []);

  const handleNameChange = (val: string) => {
    setShopName(val);
    if (!slugTouched) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      );
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError(
        t(
          "Logo image must be smaller than 5 MB.",
          "Fail logo mestilah lebih kecil daripada 5 MB."
        )
      );
      return;
    }
    setError(null);
    setLogoName(file.name);
    try {
      const compressed = await compressImageFile(file, 360, 0.82);
      setLogoUrl(compressed);
    } catch {
      setError(
        t("Could not process logo image.", "Tidak dapat memproses fail logo.")
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExistingSlug(null);

    if (!/^[0-9]{9,13}$/.test(phone)) {
      setError(
        t(
          "Phone number must contain only numbers (9–13 digits, e.g. 0123456789).",
          "Nombor telefon mesti nombor sahaja (9–13 digit, contoh: 0123456789)."
        )
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError(
        t(
          "Please enter a valid email address (e.g. owner@shop.com).",
          "Sila masukkan alamat emel yang sah (contoh: owner@shop.com)."
        )
      );
      return;
    }
    if (
      ssmNumber.trim() &&
      !/^[A-Za-z0-9-]{6,20}$/.test(ssmNumber.trim())
    ) {
      setError(
        t(
          "SSM number must contain only letters, numbers, or '-' (e.g. 202401012345 or 001234567-A).",
          "Nombor SSM mesti mengandungi huruf, nombor atau '-' sahaja (contoh: 202401012345 atau 001234567-A)."
        )
      );
      return;
    }
    if (!termsAccepted) {
      setError(
        t(
          "Please agree to the Terms of Service and Privacy Notice to create your account.",
          "Sila bersetuju dengan Terma Perkhidmatan dan Notis Privasi untuk mencipta akaun anda."
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopName,
          slug,
          logoUrl,
          ownerName,
          phone,
          email: email.trim(),
          ssmName,
          ssmNumber: ssmNumber.trim().toUpperCase(),
          address,
          currency,
          defaultDurationMin: Number(defaultDurationMin) || 30,
          openTime,
          closeTime,
          plan,
          barberNames: barberNames
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          termsAccepted: true,
          marketingOptIn,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ??
            t(
              "Failed to create barbershop account.",
              "Gagal mencipta akaun kedai gunting."
            )
        );
        if (typeof data.existingSlug === "string" && data.existingSlug) {
          setExistingSlug(data.existingSlug);
        }
        return;
      }
      if (data.shop.subscriptionStatus === "active") {
        setCreatedShop({
          shop: data.shop as ShopSettings,
          emailsSent: Boolean(data.emailsSent),
        });
      } else {
        router.push(`/${data.shop.slug}/billing?cycle=${billingCycle}`);
      }
    } catch {
      setError(
        t(
          "Network error. Please try again.",
          "Ralat rangkaian. Sila cuba semula."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (createdShop) {
    const { shop, emailsSent } = createdShop;
    const isActive = shop.subscriptionStatus === "active";
    return (
      <div className="min-h-screen bg-[#F7F6F2] px-4 py-12 text-stone-900 sm:px-6">
        <div className="mx-auto max-w-xl space-y-6">
          <div className="flex justify-end">
            <LanguageToggle />
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-center gap-3 border-b border-stone-200 pb-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-stone-900">
                  {t("Welcome to Barbers", "Selamat Datang ke Barbers")} —{" "}
                  {shop.shopName}
                </h1>
                <p className="text-xs text-stone-500">
                  {emailsSent
                    ? t(
                        `We sent a Welcome email and a Shop Links & PINs email to ${shop.email}.`,
                        `Kami telah menghantar emel alu-aluan serta pautan & PIN ke ${shop.email}.`
                      )
                    : t(
                        `Barbershop account created for ${shop.email}. Save your links & PINs below.`,
                        `Akaun kedai berjaya dicipta untuk ${shop.email}. Simpan pautan & PIN di bawah.`
                      )}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4 text-xs">
              <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-4">
                <div className="font-semibold uppercase tracking-wider text-stone-600">
                  {t("Your Barbershop Links", "Pautan Kedai Gunting Anda")}
                </div>
                <div>
                  <span className="text-stone-500">
                    {t("Customer QR Check-In:", "Daftar Masuk QR Pelanggan:")}
                  </span>{" "}
                  <Link
                    href={`/${shop.slug}`}
                    className="font-mono font-semibold text-[#113C2D] hover:underline"
                  >
                    /{shop.slug}
                  </Link>
                </div>
                <div>
                  <span className="text-stone-500">
                    {t("Operations Console (Admin):", "Konsol Operasi (Admin):")}
                  </span>{" "}
                  <Link
                    href={`/${shop.slug}/admin`}
                    className="font-mono font-semibold text-[#113C2D] hover:underline"
                  >
                    /{shop.slug}/admin
                  </Link>
                </div>
                {shop.plan !== "starter" && (
                  <div>
                    <span className="text-stone-500">
                      {t("TV Queue Board:", "Papan Giliran TV:")}
                    </span>{" "}
                    <Link
                      href={`/${shop.slug}/display`}
                      className="font-mono font-semibold text-[#113C2D] hover:underline"
                    >
                      /{shop.slug}/display
                    </Link>
                  </div>
                )}
                <div>
                  <span className="text-stone-500">
                    {t("Billing / Plan:", "Langganan / Pelan:")}
                  </span>{" "}
                  <Link
                    href={`/${shop.slug}/billing`}
                    className="font-mono font-semibold text-[#113C2D] hover:underline"
                  >
                    /{shop.slug}/billing
                  </Link>
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Mail className="h-3.5 w-3.5" />
                  {t(
                    "Default Access PINs (Changeable Anytime)",
                    "PIN Akses Lalai (Boleh Ditukar Bila-Bila Masa)"
                  )}
                </div>
                <div>
                  {t("Staff Console PIN:", "PIN Konsol Staf:")}{" "}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold">
                    {shop.adminPin}
                  </code>
                </div>
                <div>
                  {t("Owner PIN (Password):", "PIN Pemilik (Kata Laluan):")}{" "}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold">
                    {shop.ownerPin}
                  </code>
                </div>
                <p className="pt-1 text-[11px] text-amber-800">
                  {t(
                    "You can change both PINs anytime inside Operations Console → Settings → Shop Configuration.",
                    "Anda boleh menukar kedua-dua PIN bila-bila masa di Konsol Operasi → Tetapan."
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                router.push(
                  isActive ? `/${shop.slug}/admin` : `/${shop.slug}/billing`
                )
              }
              className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#113C2D] px-5 text-sm font-semibold text-white transition hover:bg-[#0C2C21]"
            >
              {isActive
                ? t("Open Operations Console", "Buka Konsol Operasi")
                : t("Proceed to Package Payment", "Teruskan ke Bayaran Pakej")}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] px-4 py-10 text-stone-900 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("Back to Barbers", "Kembali ke Barbers")}
          </Link>
          <LanguageToggle />
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-3.5 border-b border-stone-200 pb-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#113C2D] text-white">
              <Scissors className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-stone-900">
                {t("Register Your Barbershop", "Daftar Kedai Gunting Anda")}
              </h1>
              <p className="mt-0.5 text-xs text-stone-500">
                {t(
                  "Complete your shop details and SSM registration to activate your online booking and QR queue system.",
                  "Lengkapkan maklumat kedai dan pendaftaran SSM untuk mengaktifkan sistem tempahan & giliran QR anda."
                )}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-7">
            {/* Section 01: Shop Profile */}
            <section className="space-y-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#113C2D]">
                {t("01 • Shop Profile", "01 • Profil Kedai")}
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  {t(
                    "Barbershop Logo (Optional — Add Later in Settings)",
                    "Logo Kedai Gunting (Pilihan — Boleh Tambah Kemudian)"
                  )}
                </label>
                <div className="flex items-center gap-3.5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logoUrl}
                        alt="Shop logo preview"
                        className="h-full w-full object-cover"
                      />
                    ) : shopName.trim() ? (
                      <span className="text-sm font-bold text-[#113C2D]">
                        {shopName.trim().slice(0, 2).toUpperCase()}
                      </span>
                    ) : (
                      <ImageIcon className="h-5 w-5 text-stone-400" />
                    )}
                  </div>
                  <label className="flex h-16 flex-1 cursor-pointer items-center justify-between rounded-xl border border-dashed border-stone-300 bg-stone-50/80 px-4 text-xs text-stone-600 transition hover:border-stone-400 hover:bg-stone-50 hover:text-stone-900">
                    <span className="truncate">
                      {logoName ||
                        t(
                          "Optional: Upload PNG, JPG, or SVG (or use initials)",
                          "Pilihan: Muat naik PNG, JPG, atau SVG (atau guna singkatan)"
                        )}
                    </span>
                    <span className="ml-3 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-[11px] font-semibold text-stone-700 shadow-xs">
                      <Upload className="h-3 w-3" />
                      {t("Choose File", "Pilih Fail")}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>
                    {t("Barbershop Name *", "Nama Kedai Gunting *")}
                  </label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Fade House KL"
                    className={FIELD_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    {t("Shop Booking Link *", "Pautan Tempahan Kedai *")}
                  </label>
                  <div className="flex h-11 items-center rounded-lg border border-stone-300 bg-white px-3.5 transition focus-within:border-[#113C2D] focus-within:ring-2 focus-within:ring-[#113C2D]/10">
                    <span className="shrink-0 font-mono text-xs text-stone-400">
                      barbers.com.my/
                    </span>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(e.target.value);
                      }}
                      placeholder="fade-house-kl"
                      className="ml-1 h-full w-full bg-transparent font-mono text-sm text-stone-900 placeholder-stone-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </section>

            <hr className="border-stone-200" />

            {/* Section 02: Owner & SSM Verification */}
            <section className="space-y-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#113C2D]">
                {t(
                  "02 • Owner & SSM Verification",
                  "02 • Maklumat Pemilik & SSM"
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>
                    {t("Owner / Contact Name *", "Nama Pemilik / Wakil *")}
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. Ahmad Syafiq"
                    className={FIELD_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    {t("Business Phone *", "Nombor Telefon Kedai *")}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/[^0-9]/g, ""))
                    }
                    placeholder={t(
                      "e.g. 0123456789 (numbers only)",
                      "contoh: 0123456789 (nombor sahaja)"
                    )}
                    className={`${FIELD_CLASS} font-mono`}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  {t("Email Address *", "Alamat Emel *")}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. owner@shop.com"
                  className={FIELD_CLASS}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>
                    {t("SSM Registered Name (Optional)", "Nama Berdaftar SSM (Pilihan)")}
                  </label>
                  <input
                    type="text"
                    value={ssmName}
                    onChange={(e) => setSsmName(e.target.value)}
                    placeholder="e.g. Fade House Enterprise"
                    className={FIELD_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    {t("SSM Registration Number (Optional)", "Nombor Pendaftaran SSM (Pilihan)")}
                  </label>
                  <input
                    type="text"
                    value={ssmNumber}
                    onChange={(e) =>
                      setSsmNumber(
                        e.target.value
                          .replace(/[^A-Za-z0-9-]/g, "")
                          .toUpperCase()
                      )
                    }
                    placeholder="e.g. 202401012345 or 003456789-K"
                    className={`${FIELD_CLASS} font-mono`}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  {t("Shop Address *", "Alamat Kedai *")}
                </label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. No. 18, Jalan Bukit Bintang, 55100 Kuala Lumpur"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 transition focus:border-[#113C2D] focus:ring-2 focus:ring-[#113C2D]/10 focus:outline-none"
                />
              </div>
            </section>

            <hr className="border-stone-200" />

            {/* Section 03: Hours & Package */}
            <section className="space-y-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#113C2D]">
                {t("03 • Hours & Package", "03 • Waktu Operasi & Pakej")}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>
                    {t("Open Time *", "Waktu Buka *")}
                  </label>
                  <input
                    type="time"
                    required
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className={`${FIELD_CLASS} tabular-nums`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    {t("Close Time *", "Waktu Tutup *")}
                  </label>
                  <input
                    type="time"
                    required
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className={`${FIELD_CLASS} tabular-nums`}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>
                    {t("Default Cut Time (min)", "Tempoh Gunting Lalai (min)")}
                  </label>
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={defaultDurationMin}
                    onChange={(e) => setDefaultDurationMin(e.target.value)}
                    className={`${FIELD_CLASS} tabular-nums`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    {t("Currency", "Mata Wang")}
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className={FIELD_CLASS}
                  >
                    <option value="RM">MYR (RM)</option>
                    <option value="$">USD ($)</option>
                    <option value="SGD">SGD (S$)</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>
                    {t("Selected Package *", "Pakej Pilihan *")}
                  </label>
                  <select
                    value={plan}
                    onChange={(e) =>
                      setPlan(
                        e.target.value as
                          | "trial"
                          | "starter"
                          | "pro"
                          | "enterprise"
                      )
                    }
                    className={FIELD_CLASS}
                  >
                    <option value="trial">
                      {t("7-Day Free Trial", "Percubaan 7 Hari")} (RM{" "}
                      {planPrices.trial ?? 0})
                    </option>
                    <option value="starter">
                      Starter (RM {planPrices.starter ?? 49}/
                      {t("mo", "bln")})
                    </option>
                    <option value="pro">
                      Pro (RM {planPrices.pro ?? 99}/{t("mo", "bln")})
                    </option>
                    <option value="enterprise">
                      Enterprise (RM {planPrices.enterprise ?? 199}/
                      {t("mo", "bln")})
                    </option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    {t("Initial Barbers", "Nama Barber Awal")}
                  </label>
                  <input
                    type="text"
                    value={barberNames}
                    onChange={(e) => setBarberNames(e.target.value)}
                    placeholder="e.g. Aiman, Hakim, Zul"
                    className={FIELD_CLASS}
                  />
                </div>
              </div>

              {plan !== "trial" && (() => {
                const monthly = planPrices[plan] ?? (plan === "enterprise" ? 199 : plan === "starter" ? 49 : 99);
                const yearly = yearlyPlanPrices[plan] ?? monthly * 10;
                const savings = computeYearlySavings(monthly, yearly);
                const maxDiscount = getMaxYearlyDiscountPercent([
                  { id: "starter", priceMyr: planPrices.starter ?? 49, yearlyPriceMyr: yearlyPlanPrices.starter ?? 490 },
                  { id: "pro", priceMyr: planPrices.pro ?? 99, yearlyPriceMyr: yearlyPlanPrices.pro ?? 990 },
                  { id: "enterprise", priceMyr: planPrices.enterprise ?? 199, yearlyPriceMyr: yearlyPlanPrices.enterprise ?? 1990 },
                ]);
                return (
                  <div className="flex flex-col gap-2.5 rounded-xl border border-stone-200 bg-stone-50/80 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="inline-flex w-fit items-center rounded-full border border-stone-200 bg-white p-0.5 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setBillingCycle("monthly")}
                        className={`rounded-full px-3.5 py-1 transition ${
                          billingCycle === "monthly"
                            ? "bg-stone-900 text-white"
                            : "text-stone-500 hover:text-stone-800"
                        }`}
                      >
                        {t("Monthly", "Bulanan")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillingCycle("yearly")}
                        className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1 transition ${
                          billingCycle === "yearly"
                            ? "bg-[#113C2D] text-white"
                            : "text-stone-500 hover:text-stone-800"
                        }`}
                      >
                        {t("Yearly", "Tahunan")}
                        {maxDiscount > 0 && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                              billingCycle === "yearly"
                                ? "bg-emerald-400 text-[#0C2C21]"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            -{maxDiscount}%
                          </span>
                        )}
                      </button>
                    </div>
                    <div className="text-xs text-stone-700">
                      {billingCycle === "yearly" ? (
                        <span className="font-medium">
                          RM {savings.effectiveYearlyPrice}/{t("yr", "thn")}{" "}
                          <span className="text-stone-500">
                            (~RM {savings.monthlyEquivalentRounded}/{t("mo", "bln")})
                          </span>
                          {savings.hasDiscount && (
                            <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              {t(
                                `Save RM ${savings.savingsMyr} (${savings.discountPercent}%)`,
                                `Jimat RM ${savings.savingsMyr} (${savings.discountPercent}%)`
                              )}
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-stone-600">
                          RM {monthly}/{t("mo", "bln")}
                          {savings.hasDiscount && (
                            <span className="ml-1.5 text-emerald-700 font-medium">
                              •{" "}
                              {t(
                                `Yearly saves RM ${savings.savingsMyr}`,
                                `Tahunan jimat RM ${savings.savingsMyr}`
                              )}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}

              {plan === "trial" && (
                <p className="text-[11px] text-stone-500">
                  {t(
                    "One 7-day free trial per SSM registration. After 7 days, subscribe to a package to continue.",
                    "Satu percubaan percuma 7 hari bagi setiap SSM. Selepas 7 hari, langgan pakej untuk meneruskan penggunaan."
                  )}
                </p>
              )}
              {plan === "starter" && (
                <p className="text-[11px] text-amber-700">
                  {t(
                    "Starter plan supports up to 3 active barbers. Extra names will be capped at 3.",
                    "Pelan Starter menyokong hingga 3 barber aktif. Nama tambahan akan dihadkan kepada 3."
                  )}
                </p>
              )}
            </section>

            {/* Consent Checkboxes */}
            <div className="space-y-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-4">
              <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-stone-700">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  required
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-stone-300 accent-[#113C2D]"
                />
                <span>
                  {t("I agree to the ", "Saya bersetuju dengan ")}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="font-semibold text-[#113C2D] underline underline-offset-2 hover:text-[#0C2C21]"
                  >
                    {t("Terms of Service", "Terma Perkhidmatan")}
                  </Link>
                  {t(" and ", " dan ")}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="font-semibold text-[#113C2D] underline underline-offset-2 hover:text-[#0C2C21]"
                  >
                    {t("Privacy Notice", "Notis Privasi")}
                  </Link>
                  {t(
                    ", and allow Barbers to process my data to provide this account.",
                    ", serta membenarkan Barbers memproses data saya untuk menyediakan akaun ini."
                  )}
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-stone-600">
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-stone-300 accent-[#113C2D]"
                />
                <span>
                  {t(
                    "Email me Barbers tips and offers (optional). You can stop at any time.",
                    "Emel saya tip dan tawaran Barbers (pilihan). Anda boleh berhenti bila-bila masa."
                  )}
                </span>
              </label>
            </div>

            {error && (
              <div className="space-y-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
                {existingSlug && (
                  <div>
                    <Link
                      href={`/${existingSlug}/billing?upgrade=pro`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-[#0C2C21]"
                    >
                      {t("Subscribe to a Package", "Langgan Pakej")}
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#113C2D] px-5 text-sm font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
            >
              {submitting
                ? t("Creating Your Shop...", "Sedang Mencipta Kedai Anda...")
                : t("Create Barbershop Account", "Cipta Akaun Kedai Gunting")}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-stone-500">
          {t("Need help setting up? Email", "Perlukan bantuan? Emel")}{" "}
          <a
            href="mailto:barbersinfosys@gmail.com"
            className="font-semibold text-[#113C2D] hover:underline"
          >
            barbersinfosys@gmail.com
          </a>
        </p>
      </div>
    </div>
  );
}
