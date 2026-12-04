// Everything to do with *taking payment* lives behind this small interface.
//
// - RevenueCatBilling uses the real RevenueCat Web SDK (@revenuecat/purchases-js).
// - DemoBilling fakes it through our server so the app runs without an account.
//
// The rest of the app doesn't know or care which one it's using.

import { ErrorCode, Purchases, PurchasesError, type Package } from "@revenuecat/purchases-js";
import type { Api } from "./api";
import type { PackageView } from "./types";

export type PurchaseOutcome = "purchased" | "cancelled";

export interface Billing {
  mode: "demo" | "revenuecat";
  getPackages(): Promise<PackageView[]>;
  purchase(pkg: PackageView): Promise<PurchaseOutcome>;
  /** Link to RevenueCat's subscription management page, when there is one. */
  managementUrl(): Promise<string | null>;
}

// Offering identifiers as set up in the RevenueCat dashboard.
export const MEMBERSHIP_OFFERING = "membership";
export const LESSONS_OFFERING = "lessons";

export class RevenueCatBilling implements Billing {
  mode = "revenuecat" as const;
  private purchases: Purchases;
  private raw = new Map<string, Package>();

  constructor(apiKey: string, appUserId: string) {
    // Configure exactly once, with the same App User ID our server sees.
    this.purchases = Purchases.isConfigured()
      ? Purchases.getSharedInstance()
      : Purchases.configure({ apiKey, appUserId });
  }

  async getPackages(): Promise<PackageView[]> {
    const offerings = await this.purchases.getOfferings();
    const sources: [PackageView["offering"], string][] = [
      ["membership", MEMBERSHIP_OFFERING],
      ["lessons", LESSONS_OFFERING],
    ];
    const views: PackageView[] = [];
    for (const [kind, offeringId] of sources) {
      const offering = offerings.all[offeringId] ?? (kind === "membership" ? offerings.current : null);
      for (const pkg of offering?.availablePackages ?? []) {
        const product = pkg.webBillingProduct;
        this.raw.set(`${kind}:${pkg.identifier}`, pkg);
        views.push({
          identifier: pkg.identifier,
          offering: kind,
          title: product.title,
          description: product.description ?? "",
          price: product.currentPrice.formattedPrice,
          period: product.normalPeriodDuration,
          productType: product.productType,
        });
      }
    }
    return views;
  }

  async purchase(view: PackageView): Promise<PurchaseOutcome> {
    const rcPackage = this.raw.get(`${view.offering}:${view.identifier}`);
    if (!rcPackage) throw new Error("Package not loaded yet. Refresh and try again.");
    try {
      // Opens RevenueCat's hosted checkout (Stripe under the hood).
      await this.purchases.purchase({ rcPackage });
      return "purchased";
    } catch (e) {
      if (e instanceof PurchasesError && e.errorCode === ErrorCode.UserCancelledError) return "cancelled";
      throw e;
    }
  }

  async managementUrl() {
    const info = await this.purchases.getCustomerInfo();
    return info.managementURL;
  }
}

export class DemoBilling implements Billing {
  mode = "demo" as const;
  constructor(private api: Api) {}

  async getPackages() {
    return (await this.api.demoOfferings()) as PackageView[];
  }

  async purchase(pkg: PackageView): Promise<PurchaseOutcome> {
    await this.api.demoPurchase(pkg.identifier);
    return "purchased";
  }

  async managementUrl() {
    return null;
  }
}

/** "P1M" -> "month", "P1Y" -> "year" */
export function periodLabel(period: string | null): string | null {
  if (!period) return null;
  const map: Record<string, string> = { P1W: "week", P1M: "month", P3M: "3 months", P6M: "6 months", P1Y: "year" };
  return map[period] ?? period;
}
