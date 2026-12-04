import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { DemoEntitlements } from "../src/entitlements.js";
import { Store } from "../src/store.js";

const config = loadConfig({ REVENUECAT_WEBHOOK_AUTH: "Bearer test-secret" } as NodeJS.ProcessEnv);
const AUTH = "Bearer test-secret";

let store: Store;
let entitlements: DemoEntitlements;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  store = new Store();
  entitlements = new DemoEntitlements();
  app = createApp({ config, store, entitlements });
});

const lessonEvent = (id: string, overrides = {}) => ({
  api_version: "1.0",
  event: { id, type: "NON_RENEWING_PURCHASE", app_user_id: "user_1", product_id: "lesson_1to1", transaction_id: `txn_${id}`, ...overrides },
});

describe("tutorial library", () => {
  it("lists every tutorial but hides premium steps", async () => {
    const res = await request(app).get("/api/tutorials");
    expect(res.status).toBe(200);
    const premium = res.body.find((t: { id: string }) => t.id === "kaleidoscope");
    expect(premium.premium).toBe(true);
    expect(premium.steps).toBeUndefined();
    const free = res.body.find((t: { id: string }) => t.id === "beading-toolkit");
    expect(free.steps.length).toBeGreaterThan(0);
  });

  it("blocks premium tutorials without the member entitlement", async () => {
    const res = await request(app).get("/api/tutorials/kaleidoscope").set("X-App-User-Id", "user_1");
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("membership_required");
  });

  it("serves premium tutorials once the entitlement is active", async () => {
    entitlements.grant("user_1", "member", new Date(Date.now() + 86_400_000));
    const res = await request(app).get("/api/tutorials/kaleidoscope").set("X-App-User-Id", "user_1");
    expect(res.status).toBe(200);
    expect(res.body.steps.length).toBeGreaterThan(0);
  });

  it("treats an expired entitlement as no access", async () => {
    entitlements.grant("user_1", "member", new Date(Date.now() - 1000));
    const res = await request(app).get("/api/tutorials/kaleidoscope").set("X-App-User-Id", "user_1");
    expect(res.status).toBe(403);
  });

  it("requires an app user id", async () => {
    const res = await request(app).get("/api/tutorials/kaleidoscope");
    expect(res.status).toBe(401);
  });
});

describe("RevenueCat webhook", () => {
  it("rejects requests without the right Authorization header", async () => {
    const res = await request(app).post("/webhooks/revenuecat").set("Authorization", "Bearer wrong").send(lessonEvent("e1"));
    expect(res.status).toBe(401);
    expect(store.getCredits("user_1")).toBe(0);
  });

  it("adds a lesson credit for a NON_RENEWING_PURCHASE of the lesson", async () => {
    const res = await request(app).post("/webhooks/revenuecat").set("Authorization", AUTH).send(lessonEvent("e1"));
    expect(res.body).toEqual({ status: "processed", action: "lesson_credit_added" });
    expect(store.getCredits("user_1")).toBe(1);
  });

  it("only counts a retried event once", async () => {
    await request(app).post("/webhooks/revenuecat").set("Authorization", AUTH).send(lessonEvent("e1"));
    const res = await request(app).post("/webhooks/revenuecat").set("Authorization", AUTH).send(lessonEvent("e1"));
    expect(res.body.status).toBe("duplicate");
    expect(store.getCredits("user_1")).toBe(1);
  });

  it("removes an unused credit when the lesson is refunded", async () => {
    await request(app).post("/webhooks/revenuecat").set("Authorization", AUTH).send(lessonEvent("e1"));
    const res = await request(app)
      .post("/webhooks/revenuecat")
      .set("Authorization", AUTH)
      .send(lessonEvent("e2", { type: "CANCELLATION", transaction_id: "txn_e1" }));
    expect(res.body.action).toBe("lesson_credit_revoked");
    expect(store.getCredits("user_1")).toBe(0);
  });

  it("ignores membership events (access is checked live)", async () => {
    const res = await request(app)
      .post("/webhooks/revenuecat")
      .set("Authorization", AUTH)
      .send(lessonEvent("e3", { type: "INITIAL_PURCHASE", product_id: "member_monthly" }));
    expect(res.body.status).toBe("ignored");
  });

  it("rejects a malformed body", async () => {
    const res = await request(app).post("/webhooks/revenuecat").set("Authorization", AUTH).send({ event: {} });
    expect(res.status).toBe(400);
  });
});

describe("booking a lesson", () => {
  const book = () =>
    request(app).post("/api/lessons/book").set("X-App-User-Id", "user_1").send({ topic: "Kaleidoscope handle", preferredDate: "2026-12-12" });

  it("refuses without a credit", async () => {
    const res = await book();
    expect(res.status).toBe(402);
  });

  it("uses one credit and records the booking", async () => {
    await request(app).post("/webhooks/revenuecat").set("Authorization", AUTH).send(lessonEvent("e1"));
    const res = await book();
    expect(res.status).toBe(201);
    expect(res.body.lessonCredits).toBe(0);
    const me = await request(app).get("/api/me").set("X-App-User-Id", "user_1");
    expect(me.body.bookings).toHaveLength(1);
  });

  it("needs a topic and a date", async () => {
    await request(app).post("/webhooks/revenuecat").set("Authorization", AUTH).send(lessonEvent("e1"));
    const res = await request(app).post("/api/lessons/book").set("X-App-User-Id", "user_1").send({ topic: "" });
    expect(res.status).toBe(400);
    expect(store.getCredits("user_1")).toBe(1);
  });
});

describe("demo checkout", () => {
  it("a membership purchase unlocks premium tutorials", async () => {
    await request(app).post("/api/demo/purchase").set("X-App-User-Id", "user_1").send({ packageId: "$rc_monthly" });
    const res = await request(app).get("/api/tutorials/madagascar").set("X-App-User-Id", "user_1");
    expect(res.status).toBe(200);
  });

  it("a lesson purchase goes through the webhook logic and adds a credit", async () => {
    await request(app).post("/api/demo/purchase").set("X-App-User-Id", "user_1").send({ packageId: "lesson" });
    const me = await request(app).get("/api/me").set("X-App-User-Id", "user_1");
    expect(me.body.lessonCredits).toBe(1);
    expect(me.body.isMember).toBe(false);
  });

  it("is switched off when a real RevenueCat key is configured", async () => {
    const live = createApp({ config: { ...config, mode: "revenuecat" }, store, entitlements });
    const res = await request(live).get("/api/demo/offerings");
    expect(res.status).toBe(404);
  });
});
