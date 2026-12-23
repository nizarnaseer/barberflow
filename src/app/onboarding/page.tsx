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
} from "lucide-react";
import type { SaasPlanConfig } from "@/lib/types";

export default function OnboardingPage() {
  const router = useRouter();
  const [planPrices, setPlanPrices] = useState<Record<string, number>>({
    starter: 49,
    pro: 99,
    enterprise: 199,
  });

  useEffect(() => {
    fetch("/api/shops", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.plans)) {
          const map: Record<string, number> = {};
          for (const p of d.plans as SaasPlanConfig[]) {
            map[p.id] = p.priceMyr;
          }
          setPlanPrices((prev) => ({ ...prev, ...map }));
        }
      })
      .catch(() => {});
  }, []);
  const [logoUrl, setLogoUrl] = useState("");
  const [logoName, setLogoName] = useState("");
  const [shopName, setShopName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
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

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Logo image must be smaller than 2 MB.");
      return;
    }
    setError(null);
    setLogoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!logoUrl) {
      setError("Please upload your barbershop logo.");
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
          ssmName,
          ssmNumber,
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
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create workspace.");
        return;
      }
      if (plan === "trial") {
        router.push(`/s/${data.shop.slug}/admin`);
      } else {
        router.push(`/s/${data.shop.slug}/billing`);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] px-4 py-12 text-stone-900 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Barbers
        </Link>

        <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="mb-6 flex items-center gap-3 border-b border-stone-200 pb-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#113C2D] text-white">
              <Scissors className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-stone-900">
                Register Barbershop Workspace
              </h1>
              <p className="text-xs text-stone-500">
                Submit your shop logo, SSM business registration, and branch
                details to activate your QR queue system.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-700">
                Barbershop Logo *
              </label>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
                  {logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoUrl}
                      alt="Shop logo preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="h-6 w-6 text-stone-400" />
                  )}
                </div>
                <label className="flex flex-1 cursor-pointer items-center justify-between rounded-lg border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-xs text-stone-600 transition hover:border-stone-400 hover:text-stone-900">
                  <span className="truncate">
                    {logoName || "Upload PNG, JPG, or SVG (max 2 MB)"}
                  </span>
                  <span className="ml-3 inline-flex shrink-0 items-center gap-1.5 rounded-md border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700">
                    <Upload className="h-3 w-3" />
                    Choose File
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
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Barbershop Name *
                </label>
                <input
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Fade House KL"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Workspace URL *
                </label>
                <div className="flex items-center rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm">
                  <span className="font-mono text-xs text-stone-400">/s/</span>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="fade-house-kl"
                    className="ml-1 w-full bg-transparent font-mono text-xs text-stone-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Owner / Contact Name *
                </label>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Ahmad Syafiq"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Business Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 012-3456789"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  SSM Registered Name *
                </label>
                <input
                  type="text"
                  required
                  value={ssmName}
                  onChange={(e) => setSsmName(e.target.value)}
                  placeholder="e.g. Fade House Enterprise"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  SSM Registration Number *
                </label>
                <input
                  type="text"
                  required
                  value={ssmNumber}
                  onChange={(e) => setSsmNumber(e.target.value)}
                  placeholder="e.g. 202401012345 (003456789-K)"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-xs text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-700">
                Shop Address *
              </label>
              <textarea
                required
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. No. 18, Jalan Bukit Bintang, 55100 Kuala Lumpur"
                className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Open Time *
                </label>
                <input
                  type="time"
                  required
                  value={openTime}
                  onChange={(e) => setOpenTime(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Close Time *
                </label>
                <input
                  type="time"
                  required
                  value={closeTime}
                  onChange={(e) => setCloseTime(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Default Cut Time (min)
                </label>
                <input
                  type="number"
                  min={5}
                  step={5}
                  value={defaultDurationMin}
                  onChange={(e) => setDefaultDurationMin(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#113C2D] focus:outline-none"
                >
                  <option value="RM">MYR (RM)</option>
                  <option value="$">USD ($)</option>
                  <option value="SGD">SGD (S$)</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Plan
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
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#113C2D] focus:outline-none"
                >
                  <option value="trial">7-Day Free Trial (RM {planPrices.trial ?? 0})</option>
                  <option value="starter">Starter (RM {planPrices.starter ?? 49}/mo)</option>
                  <option value="pro">Pro (RM {planPrices.pro ?? 99}/mo)</option>
                  <option value="enterprise">Enterprise (RM {planPrices.enterprise ?? 199}/mo)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-700">
                Initial Barbers (comma-separated)
              </label>
              <input
                type="text"
                value={barberNames}
                onChange={(e) => setBarberNames(e.target.value)}
                placeholder="e.g. Ali, Hafiz, Johan"
                className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#113C2D] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
            >
              {submitting
                ? "Creating Workspace..."
                : "Create Barbershop Account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
