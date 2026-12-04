import { describe, expect, it, vi } from "vitest";
import { RevenueCatEntitlements } from "../src/entitlements.js";

const now = () => new Date("2026-12-04T12:00:00Z");

function fakeFetch(entitlements: Record<string, { expires_date: string | null }>, status = 200) {
  return vi.fn(async () =>
    new Response(JSON.stringify({ subscriber: { entitlements } }), { status }),
  ) as unknown as typeof fetch;
}

describe("RevenueCatEntitlements", () => {
  it("calls the v1 subscribers endpoint with the secret key", async () => {
    const f = fakeFetch({});
    await new RevenueCatEntitlements("sk_test", f, now).hasEntitlement("user 1", "patron");
    expect(f).toHaveBeenCalledWith(
      "https://api.revenuecat.com/v1/subscribers/user%201",
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Bearer sk_test" }) }),
    );
  });

  it("is true while the entitlement hasn't expired", async () => {
    const rc = new RevenueCatEntitlements("sk", fakeFetch({ patron: { expires_date: "2027-01-04T12:00:00Z" } }), now);
    expect(await rc.hasEntitlement("u", "patron")).toBe(true);
  });

  it("is false once it has expired", async () => {
    const rc = new RevenueCatEntitlements("sk", fakeFetch({ patron: { expires_date: "2026-11-01T00:00:00Z" } }), now);
    expect(await rc.hasEntitlement("u", "patron")).toBe(false);
  });

  it("treats a null expiry as lifetime access", async () => {
    const rc = new RevenueCatEntitlements("sk", fakeFetch({ patron: { expires_date: null } }), now);
    expect(await rc.hasEntitlement("u", "patron")).toBe(true);
  });

  it("is false when the customer never had it", async () => {
    const rc = new RevenueCatEntitlements("sk", fakeFetch({}), now);
    expect(await rc.hasEntitlement("u", "patron")).toBe(false);
  });

  it("throws when RevenueCat errors, rather than silently locking people out", async () => {
    const rc = new RevenueCatEntitlements("sk", fakeFetch({}, 500), now);
    await expect(rc.hasEntitlement("u", "patron")).rejects.toThrow("500");
  });
});
