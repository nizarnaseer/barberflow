"use client";

import { use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Printer,
  QrCode,
} from "lucide-react";
import { useLiveShopState } from "@/lib/useLiveShopState";
import {
  computeYearlySavings,
  getMaxYearlyDiscountPercent,
  getShopBlockReason,
  type BillingCycle,
} from "@/lib/plans";
import type { SaasPlanConfig } from "@/lib/types";

export default function SaasBillingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, loading } = useLiveShopState(slug);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);
  const [plans, setPlans] = useState<SaasPlanConfig[]>([
    {
      id: "starter",
      name: "Starter",
      priceMyr: 49,
      yearlyPriceMyr: 490,
      description: "",
      features: [],
      highlight: false,
    },
    {
      id: "pro",
      name: "Pro",
      priceMyr: 99,
      yearlyPriceMyr: 990,
      description: "",
      features: [],
      highlight: true,
    },
    {
      id: "enterprise",
      name: "Enterprise",
      priceMyr: 199,
      yearlyPriceMyr: 1990,
      description: "",
      features: [],
      highlight: false,
    },
  ]);

  const [latestReceipt, setLatestReceipt] = useState<{
    billCode: string;
    shopName: string;
    ownerName: string;
    ownerEmail: string;
    ssmNumber: string;
    plan: string;
    billingCycle: string;
    amountMyr: number;
    updatedAt: number;
  } | null>(null);

  useEffect(() => {
    fetch("/api/platform", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.plans) && d.plans.length > 0) {
          setPlans(d.plans as SaasPlanConfig[]);
        }
      })
      .catch(() => {});
    fetch(`/api/s/${slug}/billing?action=latest_receipt`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.receipt) setLatestReceipt(d.receipt);
      })
      .catch(() => {});
  }, [slug]);

  const statusId = searchParams.get("status_id");
  const billCode = searchParams.get("billcode");
  const planFromUrl = searchParams.get("plan") ?? "";
  const cycleFromUrl = searchParams.get("cycle") ?? "";
  const upgradeParam = searchParams.get("upgrade") ?? "";
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(() =>
    cycleFromUrl === "yearly" ? "yearly" : "monthly"
  );
  const [selectedPlanOverride, setSelectedPlanOverride] = useState<
    "starter" | "pro" | "enterprise" | null
  >(() =>
    upgradeParam === "starter" ||
    upgradeParam === "pro" ||
    upgradeParam === "enterprise"
      ? upgradeParam
      : null
  );

  useEffect(() => {
    if (statusId && billCode) {
      const planQs = planFromUrl ? `&plan=${encodeURIComponent(planFromUrl)}` : "";
      const cycleQs = cycleFromUrl
        ? `&cycle=${encodeURIComponent(cycleFromUrl)}`
        : "";
      fetch(
        `/api/s/${slug}/billing?status_id=${encodeURIComponent(statusId)}&billcode=${encodeURIComponent(billCode)}${planQs}${cycleQs}`
      )
        .then((r) => r.json())
        .then((data) => {
          if (data.activated) {
            setVerifiedSuccess(true);
            if (data.receipt) setLatestReceipt(data.receipt);
          }
        })
        .catch(() => {});
    }
  }, [slug, statusId, billCode, planFromUrl, cycleFromUrl]);

  const displayError =
    error ??
    (statusId === "3"
      ? "ToyyibPay payment was cancelled or failed. Please try again."
      : null);

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] p-12 text-center text-xs text-stone-500">
        Loading Barbers Checkout...
      </div>
    );
  }

  const { settings } = state;
  const defaultTargetPlan: "starter" | "pro" | "enterprise" =
    settings.plan === "trial"
      ? "pro"
      : settings.plan === "starter" && settings.subscriptionStatus === "active"
        ? "pro"
        : (settings.plan as "starter" | "pro" | "enterprise");
  const selectedPlan: "starter" | "pro" | "enterprise" =
    selectedPlanOverride ?? defaultTargetPlan;

  const getPlanPricing = (pid: "starter" | "pro" | "enterprise") => {
    const found = plans.find((p) => p.id === pid);
    const monthly =
      found?.priceMyr ?? (pid === "enterprise" ? 199 : pid === "starter" ? 49 : 99);
    const yearly =
      found?.yearlyPriceMyr ??
      (pid === "enterprise" ? 1990 : pid === "starter" ? 490 : 990);
    return {
      monthly,
      yearly,
      savings: computeYearlySavings(monthly, yearly),
    };
  };

  const maxDiscount = getMaxYearlyDiscountPercent(plans);
  const selectedPricing = getPlanPricing(selectedPlan);
  const priceNum =
    billingCycle === "yearly"
      ? selectedPricing.savings.effectiveYearlyPrice
      : selectedPricing.monthly;
  const price = `RM ${priceNum.toFixed(2)}`;

  const handleCheckout = async () => {
    setError(null);
    setProcessing(true);
    try {
      const res = await fetch(`/api/s/${slug}/billing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "toyyibpay",
          targetPlan: selectedPlan,
          billingCycle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Payment initialization failed.");
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      router.push(data.redirectUrl ?? `/${slug}/admin`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] px-4 py-12 text-stone-900 sm:px-6">
      <div className="mx-auto max-w-lg space-y-6">
        <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="border-b border-stone-200 pb-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#113C2D]">
              Barbers Plan Checkout
            </div>
            <h1 className="mt-1 text-xl font-semibold text-stone-900">
              Activate {settings.shopName}
            </h1>
            <p className="mt-1 text-xs text-stone-500">
              SSM: {settings.ssmName} ({settings.ssmNumber}) • Monthly or yearly
              plan — stop renewing anytime.
            </p>
          </div>

          <div className="my-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-stone-700">
                Choose / Upgrade Plan
              </div>
              <div className="inline-flex items-center rounded-full border border-stone-200 bg-stone-100 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setBillingCycle("monthly")}
                  className={`rounded-full px-3 py-1 transition ${
                    billingCycle === "monthly"
                      ? "bg-white text-stone-900 shadow-xs"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle("yearly")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                    billingCycle === "yearly"
                      ? "bg-[#113C2D] text-white shadow-xs"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  Yearly
                  {maxDiscount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                        billingCycle === "yearly"
                          ? "bg-emerald-400 text-[#0C2C21]"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      Save {maxDiscount}%
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {(["starter", "pro", "enterprise"] as const).map((pid) => {
                const isSelected = selectedPlan === pid;
                const isCurrent =
                  settings.plan === pid &&
                  settings.subscriptionStatus === "active";
                const info = getPlanPricing(pid);
                const shownPrice =
                  billingCycle === "yearly"
                    ? info.savings.effectiveYearlyPrice
                    : info.monthly;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setSelectedPlanOverride(pid)}
                    className={`rounded-lg border p-3 text-left transition ${
                      isSelected
                        ? "border-[#113C2D] bg-[#113C2D]/5 ring-1 ring-[#113C2D]"
                        : "border-stone-200 bg-white hover:border-stone-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-stone-900">
                        {pid}
                      </span>
                      {isCurrent && (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-emerald-700">
                          Current
                        </span>
                      )}
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[#113C2D]">
                      RM {shownPrice}
                      <span className="text-[10px] font-normal text-stone-500">
                        {billingCycle === "yearly" ? "/yr" : "/mo"}
                      </span>
                    </div>
                    {billingCycle === "yearly" && info.savings.hasDiscount && (
                      <div className="mt-1 text-[10px] font-semibold text-emerald-700">
                        Save RM {info.savings.savingsMyr}
                      </div>
                    )}
                    {billingCycle === "monthly" && info.savings.hasDiscount && (
                      <div className="mt-1 text-[10px] text-stone-500">
                        RM {info.savings.effectiveYearlyPrice}/yr saves{" "}
                        {info.savings.discountPercent}%
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-stone-200 bg-stone-50 p-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                {selectedPlan} Plan ({billingCycle === "yearly" ? "Yearly" : "Monthly"})
              </div>
              <div className="text-[11px] text-stone-500">
                {billingCycle === "yearly"
                  ? `Billed yearly (365 days) • ~RM ${selectedPricing.savings.monthlyEquivalentRounded}/mo`
                  : "Billed monthly (30 days) • Stop renewing anytime"}
              </div>
              {billingCycle === "yearly" &&
                selectedPricing.savings.hasDiscount && (
                  <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                    <span className="font-normal text-stone-400 line-through">
                      RM {selectedPricing.savings.fullAnnualPrice}
                    </span>
                    <span>
                      Save RM {selectedPricing.savings.savingsMyr} (
                      {selectedPricing.savings.discountPercent}% off)
                    </span>
                  </div>
                )}
              {settings.nextBillingAt != null && (
                <div
                  className={`mt-1 text-[11px] font-medium ${
                    settings.nextBillingAt <= state.serverTime
                      ? "text-rose-700"
                      : "text-stone-600"
                  }`}
                >
                  {settings.nextBillingAt <= state.serverTime
                    ? `Expired on ${new Date(settings.nextBillingAt).toLocaleDateString("en-MY", { dateStyle: "medium" })}`
                    : `Next billing date: ${new Date(settings.nextBillingAt).toLocaleDateString("en-MY", { dateStyle: "medium" })}`}
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="font-mono text-2xl font-bold tabular-nums text-stone-900">
                {price}
              </div>
              <div className="text-[10px] text-stone-500">
                {billingCycle === "yearly" ? "per year" : "per month"}
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-medium text-stone-700">
              Payment Method (Malaysia)
            </div>
            <div className="flex flex-col gap-3 rounded-lg border border-[#113C2D] bg-[#113C2D]/5 p-3.5 text-xs font-medium text-stone-900 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#113C2D]" />
                <div>
                  <div>ToyyibPay (FPX Online Banking &amp; DuitNow QR)</div>
                  <div className="text-[11px] font-normal text-stone-600">
                    Maybank2u, CIMB, RHB, Public Bank, all FPX banks &amp;
                    DuitNow QR (MAE, TNG, Boost, GrabPay)
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
                <span className="inline-flex items-center rounded border border-[#113C2D]/25 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#113C2D]">
                  FPX
                </span>
                <span className="inline-flex items-center gap-1 rounded border border-[#113C2D]/25 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#113C2D]">
                  <QrCode className="h-3 w-3" />
                  DuitNow QR
                </span>
              </div>
            </div>
          </div>

          {verifiedSuccess && (
            <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              <span className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                ToyyibPay payment confirmed! Your barbershop is now active.
              </span>
              <Link
                href={`/${slug}/admin`}
                className="shrink-0 font-semibold underline"
              >
                Open Console
              </Link>
            </div>
          )}

          {displayError && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {displayError}
            </div>
          )}

          <button
            type="button"
            onClick={handleCheckout}
            disabled={processing}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#113C2D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            {processing
              ? "Processing..."
              : settings.subscriptionStatus === "active" &&
                  settings.plan !== selectedPlan
                ? `Pay ${price} & Upgrade to ${selectedPlan.toUpperCase()}`
                : settings.subscriptionStatus === "active" &&
                    settings.plan === selectedPlan
                  ? `Renew ${selectedPlan.toUpperCase()} (${price})`
                  : `Pay ${price} & Activate Shop`}
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="mt-4 flex items-center justify-between text-[11px] text-stone-500">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Secured by ToyyibPay (FPX &amp; DuitNow QR)
            </span>
            {(getShopBlockReason(settings) === null ||
              slug === "crown-blade") && (
              <Link
                href={`/${slug}/admin`}
                className="text-stone-600 hover:text-stone-900"
              >
                {slug === "crown-blade" ? "Skip to Console (Demo)" : "Back to Console"}
              </Link>
            )}
          </div>
        </div>

        {latestReceipt && (
          <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs print:border-stone-400 print:shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  Official Subscription Receipt
                </div>
                <div className="text-sm font-bold text-stone-900">
                  Barbers Malaysia (www.barbers.com.my)
                </div>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 print:hidden"
              >
                <Printer className="h-3.5 w-3.5 text-[#113C2D]" />
                Print / Save PDF
              </button>
            </div>

            <div className="mt-4 grid gap-2 text-xs text-stone-700 sm:grid-cols-2">
              <div>
                <span className="text-stone-500">Bill Code:</span>{" "}
                <span className="font-mono font-semibold text-stone-900">
                  {latestReceipt.billCode}
                </span>
              </div>
              <div>
                <span className="text-stone-500">Date Paid:</span>{" "}
                <span className="font-medium text-stone-900">
                  {new Date(latestReceipt.updatedAt).toLocaleString("en-MY", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </div>
              <div>
                <span className="text-stone-500">Barbershop:</span>{" "}
                <span className="font-semibold text-stone-900">
                  {latestReceipt.shopName}
                </span>
              </div>
              <div>
                <span className="text-stone-500">SSM No:</span>{" "}
                <span className="font-mono text-stone-900">
                  {latestReceipt.ssmNumber || settings.ssmNumber || "—"}
                </span>
              </div>
              <div>
                <span className="text-stone-500">Plan:</span>{" "}
                <span className="font-semibold uppercase text-stone-900">
                  {latestReceipt.plan} ({latestReceipt.billingCycle})
                </span>
              </div>
              <div>
                <span className="text-stone-500">Method:</span>{" "}
                <span className="text-stone-900">ToyyibPay (FPX / DuitNow QR)</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5">
              <span className="text-xs font-semibold text-emerald-900">
                Total Paid (Status: PAID)
              </span>
              <span className="font-mono text-base font-bold text-[#113C2D]">
                RM {latestReceipt.amountMyr.toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
