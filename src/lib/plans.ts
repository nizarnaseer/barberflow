import type { ShopSettings } from "./types";

export function hasProFeatures(plan: ShopSettings["plan"] | string): boolean {
  return plan === "trial" || plan === "pro" || plan === "enterprise";
}

export function getMaxBarbers(plan: ShopSettings["plan"] | string): number {
  return plan === "starter" ? 3 : 999;
}
