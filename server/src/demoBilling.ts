// Demo checkout: lets you try every flow without a RevenueCat account.
//
// It deliberately goes through the *same* webhook handler that real RevenueCat
// events use, so the demo exercises the real lesson-credit logic.

import { randomUUID } from "node:crypto";
import type { Config } from "./config.js";
import type { EntitlementChecker } from "./entitlements.js";
import type { Store } from "./store.js";
import { handleRevenueCatEvent } from "./webhooks.js";

export interface DemoPackage {
  identifier: string;
  offering: "membership" | "lessons";
  productId: string;
  title: string;
  description: string;
  price: string;
  period: "P1M" | "P1Y" | null;
  productType: "subscription" | "consumable";
}

export const demoPackages: DemoPackage[] = [
  {
    identifier: "$rc_monthly",
    offering: "membership",
    productId: "patron_monthly",
    title: "Monthly membership",
    description: "Every tutorial, new releases each month. Cancel any time.",
    price: "£6.99",
    period: "P1M",
    productType: "subscription",
  },
  {
    identifier: "$rc_annual",
    offering: "membership",
    productId: "patron_annual",
    title: "Yearly membership",
    description: "Everything in monthly, with two months free.",
    price: "£69.99",
    period: "P1Y",
    productType: "subscription",
  },
  {
    identifier: "lesson",
    offering: "lessons",
    productId: "lesson_1to1",
    title: "1:1 lesson with Adunni",
    description: "A 60-minute video call to work on your bag together.",
    price: "£35.00",
    period: null,
    productType: "consumable",
  },
];

export function demoPurchase(
  packageId: string,
  appUserId: string,
  deps: { config: Config; store: Store; entitlements: EntitlementChecker; now?: () => Date },
) {
  const pkg = demoPackages.find((p) => p.identifier === packageId);
  if (!pkg) return null;
  const now = deps.now?.() ?? new Date();

  if (pkg.productType === "subscription") {
    const expires = new Date(now);
    if (pkg.period === "P1M") expires.setMonth(expires.getMonth() + 1);
    else expires.setFullYear(expires.getFullYear() + 1);
    deps.entitlements.grant?.(appUserId, deps.config.entitlementId, expires);
    handleRevenueCatEvent(
      { id: randomUUID(), type: "INITIAL_PURCHASE", app_user_id: appUserId, product_id: pkg.productId, entitlement_ids: [deps.config.entitlementId], environment: "SANDBOX" },
      deps.store,
      deps.config.lessonProductId,
    );
  } else {
    handleRevenueCatEvent(
      { id: randomUUID(), type: "NON_RENEWING_PURCHASE", app_user_id: appUserId, product_id: pkg.productId, transaction_id: randomUUID(), environment: "SANDBOX" },
      deps.store,
      deps.config.lessonProductId,
    );
  }
  return pkg;
}
