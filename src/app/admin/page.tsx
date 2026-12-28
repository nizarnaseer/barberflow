"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Save,
  Scissors,
  ShieldCheck,
  Trash2,
  Building2,
  Tag,
  ExternalLink,
  AlertCircle,
  Bell,
  CalendarClock,
  CreditCard,
  Globe,
  MapPin,
  RefreshCw,
  Send,
  Smartphone,
  TrendingUp,
} from "lucide-react";
import {
  computeYearlySavings,
  getDaysUntilExpiry,
  getRenewalDueAt,
  getSubscriptionHealth,
} from "@/lib/plans";
import type {
  PlatformAlertRecord,
  SaasPlanConfig,
  ShopSummary,
  TrafficAnalytics,
} from "@/lib/types";

interface PaymentAttemptItem {
  id: number;
  shopSlug: string;
  shopName: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  ssmNumber: string;
  plan: string;
  billingCycle: string;
  amountMyr: number;
  billCode: string;
  checkoutUrl: string;
  externalRef: string;
  status: "pending_payment" | "failed" | "paid";
  toyyibpayStatusId: string;
  createdAt: number;
  updatedAt: number;
}

export default function PlatformAdminPage() {
  const [pin, setPin] = useState("");
  const [unlockedPin, setUnlockedPin] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [plans, setPlans] = useState<SaasPlanConfig[]>([]);
  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savingPlanId, setSavingPlanId] = useState<string | null>(null);
  const [tpSecretKey, setTpSecretKey] = useState("");
  const [tpCategoryCode, setTpCategoryCode] = useState("");
  const [tpSandbox, setTpSandbox] = useState(false);
  const [tpConfigured, setTpConfigured] = useState(false);
  const [tpSecretHint, setTpSecretHint] = useState("");
  const [savingTp, setSavingTp] = useState(false);
  const [showActiveShops, setShowActiveShops] = useState(false);
  const [togglingShowShops, setTogglingShowShops] = useState(false);
  const [emailApiKey, setEmailApiKey] = useState("");
  const [emailFrom, setEmailFrom] = useState("Barbers <noreply@barbers.com.my>");
  const [notifyEmail, setNotifyEmail] = useState("barbersinfosys@gmail.com");
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [emailKeyHint, setEmailKeyHint] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);
  const [testingAlert, setTestingAlert] = useState(false);
  const [analytics, setAnalytics] = useState<TrafficAnalytics | null>(null);
  const [alerts, setAlerts] = useState<PlatformAlertRecord[]>([]);
  const [paymentAttempts, setPaymentAttempts] = useState<PaymentAttemptItem[]>([]);
  const [checkingBillCode, setCheckingBillCode] = useState<string | null>(null);
  const [analyticsDays, setAnalyticsDays] = useState<1 | 7 | 30>(30);
  const [refreshingAnalytics, setRefreshingAnalytics] = useState(false);
  const [remindingSlug, setRemindingSlug] = useState<string | null>(null);
  const [sendingBulkReminders, setSendingBulkReminders] = useState(false);
  const [extendingSlug, setExtendingSlug] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const applyPlatformData = useCallback(
    (data: {
      plans?: SaasPlanConfig[];
      shops?: ShopSummary[];
      showActiveShops?: boolean;
      analytics?: TrafficAnalytics;
      alerts?: PlatformAlertRecord[];
      paymentAttempts?: PaymentAttemptItem[];
      email?: {
        configured?: boolean;
        apiKeyHint?: string;
        emailFrom?: string;
        notifyEmail?: string;
      };
      toyyibpay?: {
        configured?: boolean;
        secretKeyHint?: string;
        categoryCode?: string;
        sandbox?: boolean;
      };
    }) => {
      setPlans(data.plans ?? []);
      setShops(data.shops ?? []);
      setShowActiveShops(Boolean(data.showActiveShops));
      if (data.analytics) setAnalytics(data.analytics);
      if (Array.isArray(data.alerts)) setAlerts(data.alerts);
      if (Array.isArray(data.paymentAttempts))
        setPaymentAttempts(data.paymentAttempts);
      if (data.email) {
        setEmailConfigured(Boolean(data.email.configured));
        setEmailKeyHint(String(data.email.apiKeyHint ?? ""));
        if (data.email.emailFrom) {
          setEmailFrom(String(data.email.emailFrom));
        }
        if (data.email.notifyEmail) {
          setNotifyEmail(String(data.email.notifyEmail));
        }
      }
      if (data.toyyibpay) {
        setTpConfigured(Boolean(data.toyyibpay.configured));
        setTpSecretHint(String(data.toyyibpay.secretKeyHint ?? ""));
        setTpCategoryCode(String(data.toyyibpay.categoryCode ?? ""));
        setTpSandbox(Boolean(data.toyyibpay.sandbox));
      }
    },
    []
  );

  const loadData = useCallback(
    async (daysOverride?: 1 | 7 | 30) => {
      const targetDays = daysOverride ?? 30;
      try {
        const res = await fetch(`/api/platform?days=${targetDays}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          applyPlatformData(data);
          try {
            sessionStorage.setItem(
              "barbers_platform_cache",
              JSON.stringify(data)
            );
          } catch {
            // Ignore quota exceeded
          }
        }
      } finally {
        setLoading(false);
        setRefreshingAnalytics(false);
      }
    },
    [applyPlatformData]
  );

  useEffect(() => {
    queueMicrotask(() => {
      const savedPin = sessionStorage.getItem("barbers_platform_pin");
      if (savedPin) {
        setUnlockedPin(savedPin);
      }
      try {
        const cached = sessionStorage.getItem("barbers_platform_cache");
        if (cached) {
          applyPlatformData(JSON.parse(cached));
          setLoading(false);
        }
      } catch {
        // Ignore malformed cache
      }
      void loadData();
    });
  }, [loadData, applyPlatformData]);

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
        const data = await res.json();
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

  const updatePlanField = (
    id: SaasPlanConfig["id"],
    patch: Partial<SaasPlanConfig>
  ) => {
    setPlans((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const handleSavePlan = async (plan: SaasPlanConfig) => {
    if (!unlockedPin) return;
    setSavingPlanId(plan.id);
    setError(null);
    try {
      const res = await fetch("/api/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_plan",
          pin: unlockedPin,
          plan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update package.");
        return;
      }
      setPlans(data.plans);
      showToast(
        plan.id === "trial"
          ? `Saved ${plan.name} package (RM ${plan.priceMyr})`
          : `Saved ${plan.name} (RM ${plan.priceMyr}/mo • RM ${plan.yearlyPriceMyr}/yr)`
      );
    } finally {
      setSavingPlanId(null);
    }
  };

  const handleUpdateShop = async (
    slug: string,
    patch: {
      plan?: "trial" | "starter" | "pro" | "enterprise" | "lifetime";
      subscriptionStatus?: "pending" | "active";
    }
  ) => {
    if (!unlockedPin) return;
    const prevShops = shops;
    setShops((curr) =>
      curr.map((s) => (s.slug === slug ? { ...s, ...patch } : s))
    );
    const res = await fetch("/api/platform", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_shop",
        pin: unlockedPin,
        slug,
        ...patch,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setShops(data.shops);
      showToast(`Updated /${slug}`);
    } else {
      setShops(prevShops);
      setError(data.error ?? "Failed to update shop.");
    }
  };

  const handleDeleteShop = async (slug: string, shopName: string) => {
    if (!unlockedPin) return;
    if (!window.confirm(`Delete "${shopName}" (/${slug}) and all its data?`)) {
      return;
    }
    const res = await fetch("/api/platform", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete_shop",
        pin: unlockedPin,
        slug,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setShops(data.shops);
      showToast(`Deleted ${shopName}`);
    }
  };

  const handleSaveToyyibPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockedPin) return;
    setSavingTp(true);
    setError(null);
    try {
      const res = await fetch("/api/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_toyyibpay",
          pin: unlockedPin,
          secretKey: tpSecretKey,
          categoryCode: tpCategoryCode,
          sandbox: tpSandbox,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save ToyyibPay settings.");
        return;
      }
      setTpConfigured(Boolean(data.toyyibpay?.configured));
      setTpSecretHint(String(data.toyyibpay?.secretKeyHint ?? ""));
      setTpSecretKey("");
      showToast("ToyyibPay keys saved! Live FPX & DuitNow QR checkout is ready.");
    } finally {
      setSavingTp(false);
    }
  };

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockedPin) return;
    setSavingEmail(true);
    setError(null);
    try {
      const res = await fetch("/api/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_email",
          pin: unlockedPin,
          apiKey: emailApiKey,
          emailFrom,
          notifyEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save email settings.");
        return;
      }
      setEmailConfigured(Boolean(data.email?.configured));
      setEmailKeyHint(String(data.email?.apiKeyHint ?? ""));
      if (data.email?.notifyEmail) {
        setNotifyEmail(String(data.email.notifyEmail));
      }
      setEmailApiKey("");
      showToast("Email & owner alert settings saved!");
    } finally {
      setSavingEmail(false);
    }
  };

  const handleSendTestOwnerAlert = async () => {
    if (!unlockedPin) return;
    setTestingAlert(true);
    setError(null);
    try {
      const res = await fetch("/api/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_test_owner_alert",
          pin: unlockedPin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to send test alert.");
        return;
      }
      showToast(
        data.result?.sent
          ? `Test alert sent to ${data.result.notifyEmail}!`
          : `Resend API key not configured — alert simulated for ${data.result?.notifyEmail ?? notifyEmail}`
      );
    } finally {
      setTestingAlert(false);
    }
  };

  const handleSwitchAnalyticsDays = (d: 1 | 7 | 30) => {
    setAnalyticsDays(d);
    setRefreshingAnalytics(true);
    void loadData(d);
  };

  const handleToggleShowActiveShops = async () => {
    if (!unlockedPin) return;
    const prev = showActiveShops;
    const next = !prev;
    setShowActiveShops(next);
    setTogglingShowShops(true);
    try {
      const res = await fetch("/api/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_show_active_shops",
          pin: unlockedPin,
          showActiveShops: next,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowActiveShops(Boolean(data.showActiveShops));
        showToast(
          data.showActiveShops
            ? "Active Barbershops are now visible on www.barbers.com.my"
            : "Active Barbershops hidden from www.barbers.com.my homepage"
        );
      } else {
        setShowActiveShops(prev);
      }
    } catch {
      setShowActiveShops(prev);
    } finally {
      setTogglingShowShops(false);
    }
  };

  const handleSendRenewalReminder = async (slug: string) => {
    if (!unlockedPin) return;
    setRemindingSlug(slug);
    setError(null);
    try {
      const res = await fetch("/api/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_renewal_reminder",
          pin: unlockedPin,
          slug,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to send renewal reminder.");
        return;
      }
      setShops(data.shops ?? []);
      if (data.result?.emailSent) {
        showToast(`Renewal reminder email sent for /${slug}.`);
      } else {
        setError(
          `Email failed for /${slug}: ${data.result?.emailError ?? "Check Resend API key & sender domain."}`
        );
      }
    } finally {
      setRemindingSlug(null);
    }
  };

  const handleCheckPaymentStatus = async (attempt: PaymentAttemptItem) => {
    if (!unlockedPin) return;
    setCheckingBillCode(attempt.billCode);
    setError(null);
    try {
      const res = await fetch("/api/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "check_payment_status",
          pin: unlockedPin,
          billCode: attempt.billCode,
          slug: attempt.shopSlug,
          plan: attempt.plan,
          billingCycle: attempt.billingCycle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to check FPX payment status.");
        return;
      }
      if (Array.isArray(data.paymentAttempts)) {
        setPaymentAttempts(data.paymentAttempts);
      }
      if (Array.isArray(data.shops)) {
        setShops(data.shops);
      }
      if (data.paid) {
        showToast(
          `Payment verified! /${attempt.shopSlug} is now activated.`
        );
      } else {
        showToast(
          `Bill ${attempt.billCode} for /${attempt.shopSlug} is still unpaid on ToyyibPay.`
        );
      }
    } finally {
      setCheckingBillCode(null);
    }
  };

  const handleSendAllDueReminders = async () => {
    if (!unlockedPin) return;
    setSendingBulkReminders(true);
    setError(null);
    try {
      const res = await fetch("/api/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_all_due_reminders",
          pin: unlockedPin,
          force: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to send renewal reminders.");
        return;
      }
      setShops(data.shops ?? []);
      showToast(`Sent ${data.sentCount ?? 0} ToyyibPay renewal reminder(s).`);
    } finally {
      setSendingBulkReminders(false);
    }
  };

  const handleExtendBilling = async (slug: string, days = 30) => {
    if (!unlockedPin) return;
    setExtendingSlug(slug);
    setError(null);
    try {
      const res = await fetch("/api/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "extend_billing",
          pin: unlockedPin,
          slug,
          days,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to extend billing date.");
        return;
      }
      setShops(data.shops ?? []);
      showToast(`Extended /${slug} billing by +${days} days`);
    } finally {
      setExtendingSlug(null);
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
                  Barbers Platform Super-Admin
                </h1>
                <p className="text-xs text-stone-500">
                  Manage package prices &amp; all registered barbershops.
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
                {verifying ? "Verifying..." : "Unlock Platform Admin"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const activeCount = shops.filter((s) => s.subscriptionStatus === "active").length;
  const pendingCount = shops.filter((s) => s.subscriptionStatus !== "active").length;
  const totalQueued = shops.reduce((sum, s) => sum + s.queueCount, 0);
  const expiredShops = shops.filter(
    (s) => getSubscriptionHealth(s) === "expired"
  );
  const expiringShops = shops.filter(
    (s) => getSubscriptionHealth(s) === "expiring_soon"
  );
  const dueShops = [...expiredShops, ...expiringShops];

  return (
    <div className="min-h-screen bg-[#F7F6F2] pb-20 text-stone-900">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#113C2D] text-white">
              <Scissors className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-stone-900">
                Barbers — Platform Super-Admin
              </div>
              <div className="text-[11px] text-stone-500">
                www.barbers.com.my/admin
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin/studio"
              className="rounded-lg border border-[#113C2D]/30 bg-[#113C2D]/5 px-3 py-1.5 text-xs font-semibold text-[#113C2D] hover:bg-[#113C2D]/10"
            >
              Marketing Studio
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              View Public Site
            </Link>
            <button
              type="button"
              onClick={() => {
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

      <main className="mx-auto max-w-6xl space-y-10 px-4 pt-8 sm:px-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 shadow-lg">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}
        {error && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 shadow-lg">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Overview KPIs */}
        {(() => {
          const payingShops = shops.filter(
            (s) =>
              s.slug !== "crown-blade" &&
              s.subscriptionStatus === "active" &&
              s.plan !== "trial" &&
              s.plan !== "lifetime"
          );
          const mrrMyr = payingShops.reduce((sum, s) => {
            const matched = plans.find((p) => p.id === s.plan);
            const fallback =
              s.plan === "enterprise" ? 199 : s.plan === "pro" ? 99 : 49;
            return sum + (matched?.priceMyr ?? fallback);
          }, 0);
          return (
        <section className="grid gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
            <div className="text-[11px] uppercase tracking-wider text-stone-500">
              Total Barbershops
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-stone-900">
              {shops.length}
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
            <div className="text-[11px] uppercase tracking-wider text-stone-500">
              Active Subscriptions
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-700">
              {activeCount}
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs">
            <div className="text-[11px] uppercase tracking-wider text-emerald-800">
              Monthly Recurring (MRR)
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#113C2D]">
              RM {mrrMyr.toFixed(0)}
            </div>
            <div className="mt-0.5 text-[10px] text-emerald-700">
              {payingShops.length} paying shop(s)
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
            <div className="text-[11px] uppercase tracking-wider text-stone-500">
              Pending Payment
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-amber-700">
              {pendingCount}
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
            <div className="text-[11px] uppercase tracking-wider text-stone-500">
              Live Queued Customers
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#113C2D]">
              {totalQueued}
            </div>
          </div>
        </section>
          );
        })()}

        {/* Website Traffic & Sources Analytics */}
        <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col justify-between gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="h-4 w-4 text-[#113C2D]" />
              <div>
                <h2 className="text-sm font-semibold text-stone-900">
                  Website Traffic &amp; Sources
                </h2>
                <p className="text-xs text-stone-500">
                  Track how many visitors enter www.barbers.com.my, where they
                  came from, city/country, and device. Tip: add{" "}
                  <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[10px] text-stone-700">
                    ?utm_source=tiktok
                  </code>{" "}
                  or{" "}
                  <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[10px] text-stone-700">
                    ?utm_source=instagram
                  </code>{" "}
                  to bio/ad links.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-[11px] font-semibold">
                {([1, 7, 30] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleSwitchAnalyticsDays(d)}
                    className={`rounded-md px-2.5 py-1 transition ${
                      analyticsDays === d
                        ? "bg-[#113C2D] text-white"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {d === 1 ? "Today" : `${d} Days`}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={refreshingAnalytics}
                onClick={() => {
                  setRefreshingAnalytics(true);
                  void loadData(analyticsDays);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                title="Refresh traffic data"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshingAnalytics ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                Today&apos;s Visitors
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-[#113C2D]">
                {analytics?.todayUniques ?? 0}
              </div>
              <div className="text-[11px] text-stone-500">
                {analytics?.todayViews ?? 0} page views
              </div>
            </div>
            <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                {analyticsDays === 1 ? "Today" : `${analyticsDays}-Day`} Uniques
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-stone-900">
                {analytics?.periodUniques ?? 0}
              </div>
              <div className="text-[11px] text-stone-500">unique browsers</div>
            </div>
            <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                {analyticsDays === 1 ? "Today" : `${analyticsDays}-Day`} Views
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-stone-900">
                {analytics?.periodViews ?? 0}
              </div>
              <div className="text-[11px] text-stone-500">total visits</div>
            </div>
            <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                Top Source
              </div>
              <div className="mt-1 truncate text-lg font-bold text-emerald-700">
                {analytics?.sources[0]?.label ?? "—"}
              </div>
              <div className="text-[11px] text-stone-500">
                {analytics?.sources[0]
                  ? `${analytics.sources[0].views} visit(s)`
                  : "waiting for traffic"}
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {/* Sources */}
            <div className="rounded-lg border border-stone-200 bg-white p-4">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-stone-800">
                <Globe className="h-3.5 w-3.5 text-[#113C2D]" />
                Where Visitors Came From
              </div>
              {(analytics?.sources ?? []).length === 0 ? (
                <div className="py-4 text-center text-xs text-stone-400">
                  No visits recorded yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(analytics?.sources ?? []).slice(0, 6).map((item) => {
                    const pct = Math.max(
                      4,
                      Math.round(
                        (item.views /
                          Math.max(1, analytics?.periodViews ?? 1)) *
                          100
                      )
                    );
                    return (
                      <div key={item.label} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-stone-800">
                            {item.label}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] tabular-nums text-stone-600">
                            {item.views} ({item.uniques}u)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-[#113C2D]"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Locations */}
            <div className="rounded-lg border border-stone-200 bg-white p-4">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-stone-800">
                <MapPin className="h-3.5 w-3.5 text-[#113C2D]" />
                Locations (City / Country)
              </div>
              {(analytics?.locations ?? []).length === 0 ? (
                <div className="py-4 text-center text-xs text-stone-400">
                  No location data yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(analytics?.locations ?? []).slice(0, 6).map((item) => {
                    const pct = Math.max(
                      4,
                      Math.round(
                        (item.views /
                          Math.max(1, analytics?.periodViews ?? 1)) *
                          100
                      )
                    );
                    return (
                      <div key={item.label} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-stone-800">
                            {item.label}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] tabular-nums text-stone-600">
                            {item.views}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-emerald-600"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top Pages & Devices */}
            <div className="space-y-4 rounded-lg border border-stone-200 bg-white p-4">
              <div>
                <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-stone-800">
                  <Smartphone className="h-3.5 w-3.5 text-[#113C2D]" />
                  Devices
                </div>
                {(analytics?.devices ?? []).length === 0 ? (
                  <div className="text-xs text-stone-400">No data yet.</div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(analytics?.devices ?? []).map((d) => (
                      <span
                        key={d.label}
                        className="rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-medium text-stone-700"
                      >
                        {d.label}: <strong className="font-mono">{d.views}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-stone-100 pt-3">
                <div className="mb-2 text-xs font-semibold text-stone-800">
                  Top Pages
                </div>
                {(analytics?.pages ?? []).length === 0 ? (
                  <div className="text-xs text-stone-400">No data yet.</div>
                ) : (
                  <div className="space-y-1.5">
                    {(analytics?.pages ?? []).slice(0, 4).map((p) => (
                      <div
                        key={p.label}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="truncate font-mono text-[11px] text-stone-700">
                          {p.label}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-stone-500">
                          {p.views}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {(analytics?.recent ?? []).length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-stone-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 bg-stone-50 text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-3 py-2">Time</th>
                    <th className="px-3 py-2">Source</th>
                    <th className="px-3 py-2">Location</th>
                    <th className="px-3 py-2">Page</th>
                    <th className="px-3 py-2">Device</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  {(analytics?.recent ?? []).slice(0, 10).map((v) => (
                    <tr key={v.id} className="bg-white">
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-stone-500">
                        {new Date(v.createdAt).toLocaleString("en-MY", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-3 py-2">
                        <span className="rounded bg-[#113C2D]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#113C2D]">
                          {v.source}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-[11px]">
                        {v.city ? `${v.city}, ${v.country}` : v.country}
                      </td>
                      <td className="max-w-[180px] truncate px-3 py-2 font-mono text-[11px] text-stone-600">
                        {v.path}
                      </td>
                      <td className="px-3 py-2 text-[11px] text-stone-500">
                        {v.device}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Signups & Plan Purchases Feed */}
        <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#113C2D]" />
              <div>
                <h2 className="text-sm font-semibold text-stone-900">
                  Recent Signups &amp; Plan Purchases ({alerts.length})
                </h2>
                <p className="text-xs text-stone-500">
                  Instant alerts emailed to{" "}
                  <strong className="text-stone-700">{notifyEmail}</strong> on
                  every 7-day trial, paid plan activation, pending checkout, or
                  new Enterprise branch.
                </p>
              </div>
            </div>
          </div>

          {alerts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-stone-200 bg-stone-50 px-4 py-5 text-center text-xs text-stone-500">
              No signup or payment alerts recorded yet. They will appear here
              automatically when a shop registers or pays.
            </div>
          ) : (
            <div className="divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200">
              {alerts.slice(0, 15).map((a) => {
                const badgeClass =
                  a.eventType === "paid_activated"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : a.eventType === "free_trial"
                      ? "border-sky-200 bg-sky-50 text-sky-800"
                      : a.eventType === "enterprise_branch"
                        ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                        : "border-amber-200 bg-amber-50 text-amber-800";
                const label =
                  a.eventType === "paid_activated"
                    ? "Paid Activated"
                    : a.eventType === "free_trial"
                      ? "7-Day Free Trial"
                      : a.eventType === "enterprise_branch"
                        ? "New Branch"
                        : "Pending Payment";
                const waDigits = a.ownerPhone.replace(/[^0-9]/g, "");
                const waNum = waDigits.startsWith("0")
                  ? `6${waDigits}`
                  : waDigits;
                return (
                  <div
                    key={a.id}
                    className="flex flex-col justify-between gap-2 bg-stone-50/60 px-4 py-3 text-xs sm:flex-row sm:items-center"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${badgeClass}`}
                        >
                          {label}
                        </span>
                        <span className="font-semibold text-stone-900">
                          {a.shopName}
                        </span>
                        <span className="font-mono text-[11px] text-stone-500">
                          /{a.shopSlug}
                        </span>
                        <span className="rounded bg-stone-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-stone-700">
                          {a.plan}
                          {a.billingCycle ? ` • ${a.billingCycle}` : ""}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {a.ownerName || "Owner"}
                        {a.ownerEmail ? ` • ${a.ownerEmail}` : ""}
                        {waNum && (
                          <>
                            {" "}
                            •{" "}
                            <a
                              href={`https://wa.me/${waNum}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-emerald-700 hover:underline"
                            >
                              WhatsApp {a.ownerPhone}
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-right">
                      <div>
                        <div className="font-mono text-xs font-bold text-[#113C2D]">
                          {a.amountMyr > 0
                            ? `RM ${a.amountMyr.toFixed(2)}`
                            : "RM 0"}
                        </div>
                        <div className="text-[10px] text-stone-500">
                          {new Date(a.createdAt).toLocaleString("en-MY", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {a.emailSent ? " • emailed" : " • logged"}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Pending FPX Payments (Initiated Checkout, Not Yet Paid) */}
        {(() => {
          const unpaidAttempts = paymentAttempts.filter(
            (p) => p.status !== "paid"
          );
          return (
            <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <CreditCard className="h-4 w-4 text-amber-600" />
                  <div>
                    <h2 className="text-sm font-semibold text-stone-900">
                      Pending FPX Payments ({unpaidAttempts.length})
                    </h2>
                    <p className="text-xs text-stone-500">
                      Shops that proceeded to ToyyibPay FPX / DuitNow QR
                      checkout and have not completed payment yet.
                    </p>
                  </div>
                </div>
              </div>

              {unpaidAttempts.length === 0 ? (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  No pending FPX checkouts right now.
                </div>
              ) : (
                <div className="mt-4 divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200">
                  {unpaidAttempts.map((attempt) => (
                    <div
                      key={attempt.id}
                      className="flex flex-col justify-between gap-3 bg-amber-50/40 px-4 py-3.5 lg:flex-row lg:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-stone-900">
                            {attempt.shopName}
                          </span>
                          <span className="font-mono text-[11px] text-stone-500">
                            /{attempt.shopSlug}
                          </span>
                          <span className="rounded bg-stone-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-stone-700">
                            {attempt.plan} · {attempt.billingCycle} · RM{" "}
                            {attempt.amountMyr.toFixed(2)}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                              attempt.status === "failed" ||
                              attempt.toyyibpayStatusId === "3"
                                ? "border-rose-200 bg-rose-50 text-rose-700"
                                : "border-amber-200 bg-amber-100 text-amber-800"
                            }`}
                          >
                            {attempt.status === "failed" ||
                            attempt.toyyibpayStatusId === "3"
                              ? "Pending Payment (FPX Cancelled/Failed)"
                              : "Pending Payment"}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-600">
                          Owner: {attempt.ownerName || "—"} •{" "}
                          {attempt.ownerEmail || "No email"} •{" "}
                          {attempt.ownerPhone || "No phone"}
                          {attempt.ssmNumber ? ` • SSM: ${attempt.ssmNumber}` : ""}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-500">
                          <span>
                            Bill:{" "}
                            <span className="font-mono font-semibold text-stone-700">
                              {attempt.billCode}
                            </span>
                          </span>
                          {attempt.checkoutUrl && (
                            <a
                              href={attempt.checkoutUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-[#113C2D] hover:underline"
                            >
                              Open ToyyibPay Bill
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          <span>
                            •{" "}
                            {new Date(attempt.updatedAt).toLocaleString(
                              "en-MY",
                              {
                                dateStyle: "medium",
                                timeStyle: "short",
                              }
                            )}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={checkingBillCode === attempt.billCode}
                          onClick={() => handleCheckPaymentStatus(attempt)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100 disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 text-[#113C2D] ${
                              checkingBillCode === attempt.billCode
                                ? "animate-spin"
                                : ""
                            }`}
                          />
                          {checkingBillCode === attempt.billCode
                            ? "Checking..."
                            : "Check FPX"}
                        </button>
                        <button
                          type="button"
                          disabled={remindingSlug === attempt.shopSlug}
                          onClick={() =>
                            handleSendRenewalReminder(attempt.shopSlug)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
                        >
                          <Bell className="h-3.5 w-3.5" />
                          {remindingSlug === attempt.shopSlug
                            ? "Sending..."
                            : "Remind"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })()}

        {/* Subscription Expiry & ToyyibPay Renewal Alerts */}
        <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="h-4 w-4 text-[#113C2D]" />
              <div>
                <h2 className="text-sm font-semibold text-stone-900">
                  Subscription Expiry &amp; Renewal Alerts
                </h2>
                <p className="text-xs text-stone-500">
                  {expiredShops.length} expired • {expiringShops.length}{" "}
                  expiring within 7 days — automated emails send on Trial Day 5
                  &amp; Last Day, and Monthly 3d &amp; 1d before expiry.
                </p>
              </div>
            </div>
            {dueShops.length > 0 && (
              <button
                type="button"
                disabled={sendingBulkReminders}
                onClick={handleSendAllDueReminders}
                className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
              >
                <Bell className="h-3.5 w-3.5" />
                {sendingBulkReminders
                  ? "Sending..."
                  : `Send Renewal Reminders (${dueShops.length})`}
              </button>
            )}
          </div>

          {dueShops.length === 0 ? (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              All active subscriptions are up to date (none expiring within 7
              days).
            </div>
          ) : (
            <div className="mt-4 divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200">
              {dueShops.map((shop) => {
                const health = getSubscriptionHealth(shop);
                const dueAt = getRenewalDueAt(shop);
                const daysLeft = getDaysUntilExpiry(dueAt);
                const dueDateText = dueAt
                  ? new Date(dueAt).toLocaleDateString("en-MY", {
                      dateStyle: "medium",
                    })
                  : "—";
                return (
                  <div
                    key={shop.id}
                    className="flex flex-col justify-between gap-3 bg-stone-50/70 px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-stone-900">
                          {shop.shopName}
                        </span>
                        <span className="rounded bg-stone-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-stone-700">
                          {shop.plan}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            health === "expired"
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {health === "expired"
                            ? `Expired ${Math.abs(daysLeft ?? 0)}d ago (${dueDateText})`
                            : `Expires in ${daysLeft ?? 0}d (${dueDateText})`}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {shop.email || "No email"} • {shop.phone || "No phone"}
                        {shop.renewalRemindedAt
                          ? ` • Last reminded ${new Date(shop.renewalRemindedAt).toLocaleDateString("en-MY", { dateStyle: "medium" })}`
                          : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={remindingSlug === shop.slug}
                      onClick={() => handleSendRenewalReminder(shop.slug)}
                      className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100 disabled:opacity-50"
                    >
                      <Bell className="h-3.5 w-3.5 text-[#113C2D]" />
                      {remindingSlug === shop.slug
                        ? "Sending..."
                        : "Send ToyyibPay Reminder"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ToyyibPay Payment Gateway (FPX & DuitNow QR) */}
        <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-stone-900">
                ToyyibPay Payment Gateway (FPX &amp; DuitNow QR)
              </h2>
              <p className="text-xs text-stone-500">
                Paste your User Secret Key and Category Code from ToyyibPay —
                no server restart or Vercel env setup needed.
              </p>
            </div>
            <span
              className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                tpConfigured
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              {tpConfigured ? "Connected (Live)" : "Not Configured (Demo Mode)"}
            </span>
          </div>

          <form onSubmit={handleSaveToyyibPay} className="grid gap-3 sm:grid-cols-4 sm:items-end">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-stone-600">
                User Secret Key {tpSecretHint ? `(Saved: ${tpSecretHint})` : ""}
              </label>
              <input
                type="password"
                value={tpSecretKey}
                onChange={(e) => setTpSecretKey(e.target.value)}
                placeholder={
                  tpSecretHint ? "Leave blank to keep saved key" : "Paste ToyyibPay Secret Key"
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-stone-600">
                Category Code
              </label>
              <input
                type="text"
                required
                value={tpCategoryCode}
                onChange={(e) => setTpCategoryCode(e.target.value)}
                placeholder="e.g. abc123xy"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-stone-600">
                Environment
              </label>
              <select
                value={tpSandbox ? "sandbox" : "production"}
                onChange={(e) => setTpSandbox(e.target.value === "sandbox")}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
              >
                <option value="production">Production (toyyibpay.com)</option>
                <option value="sandbox">Sandbox (dev.toyyibpay.com)</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={savingTp}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {savingTp ? "Saving..." : "Save ToyyibPay"}
            </button>
          </form>
        </section>

        {/* Email Delivery (Resend) */}
        <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-stone-900">
                Onboarding Email Delivery (Resend)
              </h2>
              <p className="text-xs text-stone-500">
                Paste your Resend API Key to send Welcome + Links &amp; PINs
                emails automatically on barbershop registration.
              </p>
            </div>
            <span
              className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                emailConfigured
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              {emailConfigured ? "Connected (Live)" : "Not Configured (Logged Only)"}
            </span>
          </div>

          <form onSubmit={handleSaveEmail} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-stone-600">
                  Resend API Key {emailKeyHint ? `(Saved: ${emailKeyHint})` : ""}
                </label>
                <input
                  type="password"
                  value={emailApiKey}
                  onChange={(e) => setEmailApiKey(e.target.value)}
                  placeholder={
                    emailKeyHint ? "Leave blank to keep saved key" : "re_xxxxxxxxx"
                  }
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-stone-600">
                  Sender (From)
                </label>
                <input
                  type="text"
                  required
                  value={emailFrom}
                  onChange={(e) => setEmailFrom(e.target.value)}
                  placeholder="Barbers <noreply@barbers.com.my>"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-stone-600">
                  Owner Alert Email (New Signups &amp; Payments)
                </label>
                <input
                  type="email"
                  required
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  placeholder="barbersinfosys@gmail.com"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={savingEmail}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savingEmail ? "Saving..." : "Save Email Settings"}
              </button>
              <button
                type="button"
                disabled={testingAlert}
                onClick={handleSendTestOwnerAlert}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-50 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {testingAlert ? "Sending..." : "Send Test Alert"}
              </button>
            </div>
          </form>
        </section>

        {/* SaaS Packages & Pricing */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#113C2D]" />
            <div>
              <h2 className="text-sm font-semibold text-stone-900">
                Packages &amp; Monthly / Yearly Pricing
              </h2>
              <p className="text-xs text-stone-500">
                Edit Monthly and Yearly prices here. Savings badges and
                percentages auto-calculate across the Homepage, Onboarding,
                Billing Checkout, and ToyyibPay immediately.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
              Loading packages...
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              {plans.map((plan) => {
                const isTrial = plan.id === "trial";
                const savings = computeYearlySavings(
                  plan.priceMyr,
                  plan.yearlyPriceMyr ?? 0
                );
                const overFullAnnual =
                  !isTrial &&
                  (plan.yearlyPriceMyr ?? 0) > savings.fullAnnualPrice &&
                  savings.fullAnnualPrice > 0;

                return (
                <div
                  key={plan.id}
                  className="flex flex-col justify-between space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-stone-600">
                        {plan.id}
                      </span>
                      <label className="flex cursor-pointer items-center gap-1.5 text-xs text-stone-600">
                        <input
                          type="checkbox"
                          checked={plan.highlight}
                          onChange={(e) =>
                            updatePlanField(plan.id, {
                              highlight: e.target.checked,
                            })
                          }
                          className="accent-[#113C2D]"
                        />
                        Recommended
                      </label>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-stone-600">
                        Package Name
                      </label>
                      <input
                        type="text"
                        value={plan.name}
                        onChange={(e) =>
                          updatePlanField(plan.id, { name: e.target.value })
                        }
                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-900 focus:border-[#113C2D] focus:outline-none"
                      />
                    </div>

                    {isTrial ? (
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-stone-600">
                          Price (RM / 7 days)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={plan.priceMyr}
                          onChange={(e) =>
                            updatePlanField(plan.id, {
                              priceMyr: Number(e.target.value),
                            })
                          }
                          className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs font-bold text-[#113C2D] focus:border-[#113C2D] focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-stone-600">
                              Monthly (RM / mo)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={plan.priceMyr}
                              onChange={(e) =>
                                updatePlanField(plan.id, {
                                  priceMyr: Number(e.target.value),
                                })
                              }
                              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs font-bold text-[#113C2D] focus:border-[#113C2D] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-stone-600">
                              Yearly (RM / yr)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={plan.yearlyPriceMyr ?? 0}
                              onChange={(e) =>
                                updatePlanField(plan.id, {
                                  yearlyPriceMyr: Number(e.target.value),
                                })
                              }
                              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs font-bold text-[#113C2D] focus:border-[#113C2D] focus:outline-none"
                            />
                          </div>
                        </div>

                        {savings.hasDiscount ? (
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] leading-snug text-emerald-900">
                            12× Monthly ={" "}
                            <span className="font-mono font-semibold">
                              RM {savings.fullAnnualPrice}
                            </span>{" "}
                            → ~RM {savings.monthlyEquivalentRounded}/mo •{" "}
                            <strong>
                              Save RM {savings.savingsMyr} (
                              {savings.discountPercent}% off)
                            </strong>
                          </div>
                        ) : overFullAnnual ? (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] leading-snug text-amber-900">
                            Yearly price is above 12× monthly — no savings badge
                            will appear.
                          </div>
                        ) : (
                          <div className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-[11px] leading-snug text-stone-600">
                            No yearly discount set — yearly bills at 12× monthly
                            (RM {savings.fullAnnualPrice}/yr).
                          </div>
                        )}
                      </div>
                    )}

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-stone-600">
                        Tagline / Description
                      </label>
                      <input
                        type="text"
                        value={plan.description}
                        onChange={(e) =>
                          updatePlanField(plan.id, {
                            description: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs text-stone-800 focus:border-[#113C2D] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-stone-600">
                        Features (one per line)
                      </label>
                      <textarea
                        rows={4}
                        value={plan.features.join("\n")}
                        onChange={(e) =>
                          updatePlanField(plan.id, {
                            features: e.target.value.split("\n"),
                          })
                        }
                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs text-stone-800 focus:border-[#113C2D] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={savingPlanId === plan.id}
                    onClick={() => handleSavePlan(plan)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingPlanId === plan.id ? "Saving..." : "Save Package"}
                  </button>
                </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Registered Barbershops */}
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Building2 className="h-4 w-4 text-[#113C2D]" />
              <div>
                <h2 className="text-sm font-semibold text-stone-900">
                  Registered Barbershop Workspaces ({shops.length})
                </h2>
                <p className="text-xs text-stone-500">
                  Control whether active barbershops appear on the public{" "}
                  <span className="font-mono">www.barbers.com.my</span> homepage.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showActiveShops}
              disabled={togglingShowShops}
              onClick={handleToggleShowActiveShops}
              className="inline-flex items-center gap-2.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-800 transition hover:bg-stone-100 disabled:opacity-50"
            >
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  showActiveShops ? "bg-[#113C2D]" : "bg-stone-300"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                    showActiveShops ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </span>
              <span>
                Homepage Directory:{" "}
                <strong
                  className={
                    showActiveShops ? "text-emerald-700" : "text-stone-500"
                  }
                >
                  {showActiveShops ? "ON (Visible)" : "OFF (Hidden)"}
                </strong>
              </span>
            </button>
          </div>

          <div className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
            {shops.map((shop) => (
              <div
                key={shop.id}
                className="flex flex-col justify-between gap-4 p-4 lg:flex-row lg:items-center"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-100 text-xs font-semibold text-stone-600">
                    {shop.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={shop.logoUrl}
                        alt={shop.shopName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      shop.shopName.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-stone-900">
                        {shop.shopName}
                      </span>
                      <span className="font-mono text-xs text-stone-500">
                        /{shop.slug}
                      </span>
                      {shop.ssmNumber && (
                        <span className="rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                          SSM: {shop.ssmNumber}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-stone-500">
                      {shop.barberCount} barbers • {shop.serviceCount} services •{" "}
                      {shop.queueCount} queued
                      {shop.address ? ` • ${shop.address}` : ""}
                    </div>
                    {(() => {
                      const health = getSubscriptionHealth(shop);
                      const dueAt = getRenewalDueAt(shop);
                      const daysLeft = getDaysUntilExpiry(dueAt);
                      const dateLabel = dueAt
                        ? new Date(dueAt).toLocaleDateString("en-MY", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "";
                      return (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                          {shop.plan === "lifetime" ? (
                            <span className="rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-800">
                              Lifetime Pro • No Renewal Needed
                            </span>
                          ) : (
                            <>
                              {health === "expired" && (
                                <span className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 font-semibold text-rose-700">
                                  Expired {Math.abs(daysLeft ?? 0)}d ago ({dateLabel})
                                </span>
                              )}
                              {health === "expiring_soon" && (
                                <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800">
                                  Expires in {daysLeft ?? 0}d ({dateLabel})
                                </span>
                              )}
                              {health === "active" && (
                                <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                                  Renews {dateLabel}
                                </span>
                              )}
                              {health === "no_date" && (
                                <span className="rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 font-medium text-stone-500">
                                  No Billing Date
                                </span>
                              )}
                            </>
                          )}
                          {shop.renewalRemindedAt && shop.plan !== "lifetime" && (
                            <span className="text-stone-400">
                              Reminded{" "}
                              {new Date(
                                shop.renewalRemindedAt
                              ).toLocaleDateString("en-MY", {
                                day: "2-digit",
                                month: "short",
                              })}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {shop.plan !== "lifetime" && (
                    <>
                      <button
                        type="button"
                        disabled={remindingSlug === shop.slug}
                        onClick={() => handleSendRenewalReminder(shop.slug)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                        title="Send ToyyibPay renewal reminder"
                      >
                        <Bell className="h-3 w-3 text-[#113C2D]" />
                        {remindingSlug === shop.slug ? "..." : "Remind"}
                      </button>

                      <button
                        type="button"
                        disabled={extendingSlug === shop.slug}
                        onClick={() => handleExtendBilling(shop.slug, 30)}
                        className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-[#113C2D] hover:bg-stone-50 disabled:opacity-50"
                        title="Extend next billing / trial by 30 days"
                      >
                        {extendingSlug === shop.slug ? "..." : "+30d"}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateShop(shop.slug, {
                        plan: shop.plan === "lifetime" ? "pro" : "lifetime",
                        subscriptionStatus: "active",
                      })
                    }
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      shop.plan === "lifetime"
                        ? "border-emerald-300 bg-[#113C2D] text-white hover:bg-[#0C2C21]"
                        : "border-stone-200 bg-white text-stone-700 hover:border-[#113C2D]/40 hover:text-[#113C2D]"
                    }`}
                    title={
                      shop.plan === "lifetime"
                        ? "Lifetime Pro active (click to switch back to monthly Pro)"
                        : "Grant Lifetime Pro (no expiry, no renewal emails)"
                    }
                  >
                    {shop.plan === "lifetime" ? "Lifetime Pro ✓" : "Lifetime"}
                  </button>

                  <select
                    value={shop.plan}
                    onChange={(e) =>
                      handleUpdateShop(shop.slug, {
                        plan: e.target.value as
                          | "trial"
                          | "starter"
                          | "pro"
                          | "enterprise"
                          | "lifetime",
                      })
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800 focus:border-[#113C2D] focus:outline-none"
                  >
                    <option value="trial">7-Day Trial</option>
                    <option value="starter">Starter</option>
                    <option value="pro">Pro</option>
                    <option value="enterprise">Enterprise</option>
                    <option value="lifetime">Lifetime Pro</option>
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateShop(shop.slug, {
                        subscriptionStatus:
                          shop.subscriptionStatus === "active"
                            ? "pending"
                            : "active",
                      })
                    }
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      shop.subscriptionStatus === "active"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                    }`}
                  >
                    {shop.subscriptionStatus === "active" ? "Active" : "Pending"}
                  </button>

                  <Link
                    href={`/${shop.slug}/admin`}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
                  >
                    Console
                    <ExternalLink className="h-3 w-3" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleDeleteShop(shop.slug, shop.shopName)}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    title={`Delete ${shop.shopName}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
