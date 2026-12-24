"use client";

import { use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { useLiveShopState } from "@/lib/useLiveShopState";

export default function SaasBillingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, loading } = useLiveShopState(slug);
  const [method, setMethod] = useState<"toyyibpay" | "card">("toyyibpay");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);
  const [planPrices, setPlanPrices] = useState<Record<string, number>>({
    starter: 49,
    pro: 99,
    enterprise: 199,
  });

  useEffect(() => {
    fetch("/api/platform", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.plans)) {
          const map: Record<string, number> = {};
          for (const p of d.plans as Array<{ id: string; priceMyr: number }>) {
            map[p.id] = p.priceMyr;
          }
          setPlanPrices((prev) => ({ ...prev, ...map }));
        }
      })
      .catch(() => {});
  }, []);

  const statusId = searchParams.get("status_id");
  const billCode = searchParams.get("billcode");
  const planFromUrl = searchParams.get("plan") ?? "";
  const upgradeParam = searchParams.get("upgrade") ?? "";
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
    if (statusId === "1" && billCode) {
      const planQs = planFromUrl ? `&plan=${encodeURIComponent(planFromUrl)}` : "";
      fetch(
        `/api/s/${slug}/billing?status_id=${encodeURIComponent(statusId)}&billcode=${encodeURIComponent(billCode)}${planQs}`
      )
        .then((r) => r.json())
        .then((data) => {
          if (data.activated) {
            setVerifiedSuccess(true);
          }
        })
        .catch(() => {});
    }
  }, [slug, statusId, billCode, planFromUrl]);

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
  const priceNum =
    planPrices[selectedPlan] ??
    (selectedPlan === "enterprise" ? 199 : selectedPlan === "starter" ? 49 : 99);
  const price = `RM ${priceNum.toFixed(2)}`;

  const handleCheckout = async () => {
    setError(null);
    setProcessing(true);
    try {
      const res = await fetch(`/api/s/${slug}/billing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method, targetPlan: selectedPlan }),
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
      router.push(data.redirectUrl ?? `/s/${slug}/admin`);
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
              Barbers SaaS Checkout
            </div>
            <h1 className="mt-1 text-xl font-semibold text-stone-900">
              Activate {settings.shopName}
            </h1>
            <p className="mt-1 text-xs text-stone-500">
              SSM: {settings.ssmName} ({settings.ssmNumber}) • Software-only
              monthly subscription.
            </p>
          </div>

          <div className="my-5 space-y-2.5">
            <div className="text-xs font-medium text-stone-700">
              Choose / Upgrade Plan
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {(["starter", "pro", "enterprise"] as const).map((pid) => {
                const isSelected = selectedPlan === pid;
                const isCurrent =
                  settings.plan === pid &&
                  settings.subscriptionStatus === "active";
                const pVal =
                  planPrices[pid] ??
                  (pid === "enterprise" ? 199 : pid === "starter" ? 49 : 99);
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
                      RM {pVal}
                      <span className="text-[10px] font-normal text-stone-500">
                        /mo
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-6 flex items-center justify-between rounded-lg border border-stone-200 bg-stone-50 p-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                {selectedPlan} Plan
              </div>
              <div className="text-[11px] text-stone-500">
                Billed monthly • Cancel anytime
              </div>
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
            <div className="font-mono text-2xl font-bold tabular-nums text-stone-900">
              {price}
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-medium text-stone-700">
              Select Payment Method (Malaysia)
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMethod("toyyibpay")}
                className={`flex items-center gap-2.5 rounded-lg border p-3.5 text-left text-xs font-medium transition ${
                  method === "toyyibpay"
                    ? "border-[#113C2D] bg-[#113C2D]/5 text-stone-900"
                    : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"
                }`}
              >
                <Building2 className="h-4 w-4 text-[#113C2D]" />
                <div>
                  <div>ToyyibPay (FPX)</div>
                  <div className="text-[10px] text-stone-500">
                    Maybank2u, CIMB, RHB, Public
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMethod("card")}
                className={`flex items-center gap-2.5 rounded-lg border p-3.5 text-left text-xs font-medium transition ${
                  method === "card"
                    ? "border-[#113C2D] bg-[#113C2D]/5 text-stone-900"
                    : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"
                }`}
              >
                <CreditCard className="h-4 w-4 text-sky-700" />
                <div>
                  <div>ToyyibPay (Card)</div>
                  <div className="text-[10px] text-stone-500">
                    Visa / Mastercard via ToyyibPay
                  </div>
                </div>
              </button>
            </div>
          </div>

          {verifiedSuccess && (
            <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              <span className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                ToyyibPay payment confirmed! Workspace is now active.
              </span>
              <Link
                href={`/s/${slug}/admin`}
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
                  : `Pay ${price} & Activate Workspace`}
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="mt-4 flex items-center justify-between text-[11px] text-stone-500">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Secured by ToyyibPay FPX &amp; Card
            </span>
            <Link
              href={`/s/${slug}/admin`}
              className="text-stone-600 hover:text-stone-900"
            >
              Skip to Console (Demo)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
