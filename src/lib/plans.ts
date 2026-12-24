import type { ShopSettings } from "./types";

export function hasProFeatures(plan: ShopSettings["plan"] | string): boolean {
  return plan === "trial" || plan === "pro" || plan === "enterprise";
}

export function getMaxBarbers(plan: ShopSettings["plan"] | string): number {
  return plan === "starter" ? 3 : 999;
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
  return shop.plan === "trial"
    ? (shop.trialEndsAt ?? null)
    : (shop.nextBillingAt ?? null);
}

export function getDaysUntilExpiry(dueAt?: number | null): number | null {
  if (dueAt == null) return null;
  return Math.ceil((dueAt - Date.now()) / 86_400_000);
}

export function getSubscriptionHealth(shop: {
  plan: string;
  subscriptionStatus: string;
  trialEndsAt?: number | null;
  nextBillingAt?: number | null;
}): SubscriptionHealth {
  if (shop.subscriptionStatus !== "active") return "pending";
  const dueAt = getRenewalDueAt(shop);
  if (dueAt == null) return "no_date";
  const diff = dueAt - Date.now();
  if (diff <= 0) return "expired";
  if (diff <= 7 * 86_400_000) return "expiring_soon";
  return "active";
}
