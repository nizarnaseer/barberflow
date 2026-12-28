import { DEMO_SHOP_SLUG } from "./demoGuard";
import type { ShopSettings } from "./types";

export function hasProFeatures(
  plan: ShopSettings["plan"] | string,
  trialEndsAt?: number | null
): boolean {
  if (plan === "trial" && trialEndsAt != null && Date.now() > trialEndsAt) {
    return false;
  }
  return (
    plan === "trial" ||
    plan === "pro" ||
    plan === "enterprise" ||
    plan === "lifetime"
  );
}

export function getMaxBarbers(plan: ShopSettings["plan"] | string): number {
  return plan === "starter" ? 3 : 999;
}

export function getMaxBranchesForPlan(plan: string): number {
  return plan === "enterprise" ? 5 : 1;
}

export function isTrialExpired(
  plan: ShopSettings["plan"] | string,
  trialEndsAt?: number | null
): boolean {
  return plan === "trial" && trialEndsAt != null && Date.now() > trialEndsAt;
}

export function getTrialDaysLeft(trialEndsAt?: number | null): number {
  if (!trialEndsAt) return 0;
  return Math.max(0, Math.ceil((trialEndsAt - Date.now()) / 86_400_000));
}

export type ShopBlockReason =
  | "trial_expired"
  | "subscription_pending"
  | "subscription_expired"
  | null;

export function getShopBlockReason(shop: {
  slug?: string;
  plan: string;
  subscriptionStatus: string;
  trialEndsAt?: number | null;
  nextBillingAt?: number | null;
}): ShopBlockReason {
  if (shop.slug === DEMO_SHOP_SLUG) return null;
  if (shop.plan === "lifetime" && shop.subscriptionStatus === "active") {
    return null;
  }
  if (shop.plan === "trial" && isTrialExpired(shop.plan, shop.trialEndsAt)) {
    return "trial_expired";
  }
  if (shop.plan !== "trial" && shop.subscriptionStatus !== "active") {
    return "subscription_pending";
  }
  if (
    shop.plan !== "trial" &&
    shop.subscriptionStatus === "active" &&
    shop.nextBillingAt != null &&
    Date.now() > shop.nextBillingAt
  ) {
    return "subscription_expired";
  }
  return null;
}

export type SubscriptionHealth =
  | "pending"
  | "expired"
  | "expiring_soon"
  | "active"
  | "no_date";

export function getRenewalDueAt(shop: {
  plan: string;
  trialEndsAt?: number | null;
  nextBillingAt?: number | null;
}): number | null {
  if (shop.plan === "lifetime") return null;
  return shop.plan === "trial"
    ? (shop.trialEndsAt ?? null)
    : (shop.nextBillingAt ?? null);
}

export function getDaysUntilExpiry(dueAt?: number | null): number | null {
  if (dueAt == null) return null;
  return Math.ceil((dueAt - Date.now()) / 86_400_000);
}

/**
 * Automated renewal reminder schedule:
 * - 7-day trial: Day 5 (~48-56h left) and Last Day (<= 28h left)
 * - Paid/Monthly: 3 days before (<= 78h left) and 1 day before (<= 28h left)
 */
export function shouldSendAutomatedRenewalReminder(
  shop: {
    slug?: string;
    plan: string;
    subscriptionStatus: string;
    trialEndsAt?: number | null;
    nextBillingAt?: number | null;
    renewalRemindedAt?: number | null;
  },
  now = Date.now()
): boolean {
  if (shop.slug === DEMO_SHOP_SLUG) return false;
  if (shop.plan === "lifetime") return false;
  if (shop.subscriptionStatus !== "active") return false;
  const dueAt = getRenewalDueAt(shop);
  if (dueAt == null) return false;

  const hoursLeft = (dueAt - now) / 3_600_000;
  if (hoursLeft <= -24) return false;

  const remindedAt = shop.renewalRemindedAt ?? null;
  if (hoursLeft <= 28) {
    if (!remindedAt) return true;
    return (
      dueAt - remindedAt > 28 * 3_600_000 && now - remindedAt >= 12 * 3_600_000
    );
  }

  const firstWindowHours = shop.plan === "trial" ? 56 : 78;
  if (hoursLeft <= firstWindowHours) {
    return !remindedAt || now - remindedAt >= 48 * 3_600_000;
  }

  return false;
}

export function getSubscriptionHealth(shop: {
  plan: string;
  subscriptionStatus: string;
  trialEndsAt?: number | null;
  nextBillingAt?: number | null;
}): SubscriptionHealth {
  if (shop.subscriptionStatus !== "active") return "pending";
  if (shop.plan === "lifetime") return "active";
  const dueAt = getRenewalDueAt(shop);
  if (dueAt == null) return "no_date";
  const diff = dueAt - Date.now();
  if (diff <= 0) return "expired";
  if (diff <= 7 * 86_400_000) return "expiring_soon";
  return "active";
}

export type BillingCycle = "monthly" | "yearly";

export interface YearlySavingsInfo {
  fullAnnualPrice: number;
  effectiveYearlyPrice: number;
  savingsMyr: number;
  discountPercent: number;
  monthlyEquivalent: number;
  monthlyEquivalentRounded: number;
  hasDiscount: boolean;
}

export function computeYearlySavings(
  monthlyPrice: number,
  yearlyPrice: number
): YearlySavingsInfo {
  const fullAnnualPrice = Math.max(0, Math.round(monthlyPrice * 12));
  const effectiveYearlyPrice =
    yearlyPrice > 0 ? Math.round(yearlyPrice) : fullAnnualPrice;
  const savingsMyr = Math.max(0, fullAnnualPrice - effectiveYearlyPrice);
  const discountPercent =
    fullAnnualPrice > 0 && savingsMyr > 0
      ? Math.round((savingsMyr / fullAnnualPrice) * 100)
      : 0;
  const monthlyEquivalent =
    effectiveYearlyPrice > 0
      ? Number((effectiveYearlyPrice / 12).toFixed(2))
      : 0;
  const monthlyEquivalentRounded = Math.round(monthlyEquivalent);
  const hasDiscount =
    monthlyPrice > 0 && effectiveYearlyPrice > 0 && savingsMyr > 0;
  return {
    fullAnnualPrice,
    effectiveYearlyPrice,
    savingsMyr,
    discountPercent,
    monthlyEquivalent,
    monthlyEquivalentRounded,
    hasDiscount,
  };
}

export function getMaxYearlyDiscountPercent(
  plans: Array<{ id: string; priceMyr: number; yearlyPriceMyr?: number }>
): number {
  let max = 0;
  for (const p of plans) {
    if (p.id === "trial") continue;
    const info = computeYearlySavings(p.priceMyr, p.yearlyPriceMyr ?? 0);
    if (info.hasDiscount && info.discountPercent > max) {
      max = info.discountPercent;
    }
  }
  return max;
}
