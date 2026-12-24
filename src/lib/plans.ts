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
