// "Does this person have the patron entitlement right now?"
// The server asks RevenueCat directly instead of trusting the browser, so nobody
// can unlock premium tutorials by editing JavaScript in their dev tools.

export interface EntitlementChecker {
  hasEntitlement(appUserId: string, entitlementId: string): Promise<boolean>;
  /** Used by the demo checkout to grant access; a no-op against real RevenueCat. */
  grant?(appUserId: string, entitlementId: string, expiresAt: Date | null): void;
}

/** Shape of the bits of GET /v1/subscribers/{app_user_id} that we use. */
interface SubscriberResponse {
  subscriber: {
    entitlements: Record<string, { expires_date: string | null }>;
  };
}

export class RevenueCatEntitlements implements EntitlementChecker {
  constructor(
    private secretKey: string,
    private fetchFn: typeof fetch = fetch,
    private now: () => Date = () => new Date(),
  ) {}

  async hasEntitlement(appUserId: string, entitlementId: string): Promise<boolean> {
    const res = await this.fetchFn(
      `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(appUserId)}`,
      { headers: { Authorization: `Bearer ${this.secretKey}`, Accept: "application/json" } },
    );
    if (!res.ok) throw new Error(`RevenueCat responded ${res.status}`);
    const body = (await res.json()) as SubscriberResponse;
    const ent = body.subscriber.entitlements[entitlementId];
    if (!ent) return false;
    // expires_date is null for lifetime access, otherwise it must be in the future
    return ent.expires_date === null || new Date(ent.expires_date) > this.now();
  }
}

/** Stand-in for RevenueCat so the app runs with no account or keys. */
export class DemoEntitlements implements EntitlementChecker {
  private granted = new Map<string, Date | null>();

  constructor(private now: () => Date = () => new Date()) {}

  grant(appUserId: string, entitlementId: string, expiresAt: Date | null): void {
    this.granted.set(`${appUserId}:${entitlementId}`, expiresAt);
  }

  async hasEntitlement(appUserId: string, entitlementId: string): Promise<boolean> {
    const key = `${appUserId}:${entitlementId}`;
    if (!this.granted.has(key)) return false;
    const expires = this.granted.get(key)!;
    return expires === null || expires > this.now();
  }
}
