"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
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
  const { state, loading } = useLiveShopState(slug);
  const [method, setMethod] = useState<"fpx" | "card">("fpx");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-zinc-950 p-12 text-center text-xs text-zinc-500">
        Loading SaaS Checkout...
      </div>
    );
  }

  const { settings } = state;
  const price =
    settings.plan === "enterprise"
      ? "RM 199.00"
      : settings.plan === "starter"
        ? "RM 49.00"
        : "RM 99.00";

  const handleCheckout = async () => {
    setError(null);
    setProcessing(true);
    try {
      const res = await fetch(`/api/s/${slug}/billing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method }),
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
    <div className="min-h-screen bg-zinc-950 px-4 py-12 text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-lg space-y-6">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 sm:p-8">
          <div className="border-b border-zinc-800 pb-5">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#C8A45D]">
              BarberFlow SaaS Checkout
            </div>
            <h1 className="mt-1 text-xl font-semibold text-white">
              Activate {settings.shopName}
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              SSM: {settings.ssmName} ({settings.ssmNumber}) • Software-only
              monthly subscription.
            </p>
          </div>

          <div className="my-6 flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 p-4">
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                {settings.plan} Plan
              </div>
              <div className="text-[11px] text-zinc-500">
                Billed monthly • Cancel anytime
              </div>
            </div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-white">
              {price}
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-medium text-zinc-300">
              Select Payment Method (Malaysia)
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMethod("fpx")}
                className={`flex items-center gap-2.5 rounded-lg border p-3.5 text-left text-xs font-medium transition ${
                  method === "fpx"
                    ? "border-[#C8A45D] bg-zinc-900 text-white"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                <Building2 className="h-4 w-4 text-[#C8A45D]" />
                <div>
                  <div>FPX Online Banking</div>
                  <div className="text-[10px] text-zinc-500">
                    Maybank2u, CIMB, RHB, Public
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMethod("card")}
                className={`flex items-center gap-2.5 rounded-lg border p-3.5 text-left text-xs font-medium transition ${
                  method === "card"
                    ? "border-[#C8A45D] bg-zinc-900 text-white"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                <CreditCard className="h-4 w-4 text-sky-400" />
                <div>
                  <div>Stripe MY (Card)</div>
                  <div className="text-[10px] text-zinc-500">
                    Visa / Mastercard auto-debit
                  </div>
                </div>
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleCheckout}
            disabled={processing}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {processing
              ? "Processing..."
              : `Pay ${price} & Activate Workspace`}
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="mt-4 flex items-center justify-between text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Secured by Stripe MY / FPX
            </span>
            <Link
              href={`/s/${slug}/admin`}
              className="text-zinc-400 hover:text-white"
            >
              Skip to Console (Demo)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
