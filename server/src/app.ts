import express, { type Request, type Response, type NextFunction } from "express";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import type { Config } from "./config.js";
import { tutorials, publicView } from "./content.js";
import { demoPackages, demoPurchase } from "./demoBilling.js";
import type { EntitlementChecker } from "./entitlements.js";
import type { Store } from "./store.js";
import { authHeaderMatches, handleRevenueCatEvent, type RevenueCatEvent } from "./webhooks.js";

export interface AppDeps {
  config: Config;
  store: Store;
  entitlements: EntitlementChecker;
  clientDist?: string;
}

// In this project the browser sends its RevenueCat App User ID in a header.
// A production app would get this from a signed-in session instead (see README).
function requireUser(req: Request, res: Response, next: NextFunction) {
  const id = req.header("x-app-user-id");
  if (!id || id.length > 200) return res.status(401).json({ error: "Missing X-App-User-Id header" });
  res.locals.appUserId = id;
  next();
}

export function createApp({ config, store, entitlements, clientDist }: AppDeps) {
  const app = express();
  app.use(express.json());

  const isMember = (appUserId: string) => entitlements.hasEntitlement(appUserId, config.entitlementId);

  app.get("/api/health", (_req, res) => res.json({ ok: true, mode: config.mode }));

  app.get("/api/tutorials", (_req, res) => {
    res.json(tutorials.map(publicView));
  });

  app.get("/api/tutorials/:id", requireUser, async (req, res, next) => {
    try {
      const t = tutorials.find((x) => x.id === req.params.id);
      if (!t) return res.status(404).json({ error: "Tutorial not found" });
      if (t.premium && !(await isMember(res.locals.appUserId))) {
        return res.status(403).json({ error: "membership_required", tutorial: publicView(t) });
      }
      res.json(t);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/me", requireUser, async (_req, res, next) => {
    try {
      const id = res.locals.appUserId as string;
      res.json({
        appUserId: id,
        mode: config.mode,
        isMember: await isMember(id),
        lessonCredits: store.getCredits(id),
        bookings: store.getBookings(id),
        bookingUrl: config.bookingUrl,
      });
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/lessons/book", requireUser, (req, res) => {
    const id = res.locals.appUserId as string;
    const topic = String(req.body?.topic ?? "").trim();
    const preferredDate = String(req.body?.preferredDate ?? "").trim();
    if (!topic || !preferredDate) return res.status(400).json({ error: "Please add a topic and a preferred date" });
    if (!store.useCredit(id)) return res.status(402).json({ error: "no_lesson_credits" });
    const booking = { id: randomUUID(), appUserId: id, topic, preferredDate, createdAt: new Date().toISOString() };
    store.addBooking(booking);
    res.status(201).json({ booking, bookingUrl: config.bookingUrl, lessonCredits: store.getCredits(id) });
  });

  app.post("/webhooks/revenuecat", (req, res) => {
    if (!authHeaderMatches(req.header("authorization"), config.webhookAuth)) {
      return res.status(401).json({ error: "Invalid authorization header" });
    }
    const event = req.body?.event as RevenueCatEvent | undefined;
    if (!event?.id || !event.type || !event.app_user_id) {
      return res.status(400).json({ error: "Malformed event" });
    }
    // Always answer 200 quickly: RevenueCat retries anything else.
    res.json(handleRevenueCatEvent(event, store, config.lessonProductId));
  });

  // Demo-only checkout, so the app is usable without a RevenueCat account.
  if (config.mode === "demo") {
    app.get("/api/demo/offerings", (_req, res) => res.json(demoPackages));
    app.post("/api/demo/purchase", requireUser, (req, res) => {
      const pkg = demoPurchase(String(req.body?.packageId), res.locals.appUserId, { config, store, entitlements });
      if (!pkg) return res.status(404).json({ error: "Unknown package" });
      res.json({ purchased: pkg.identifier });
    });
  }

  if (clientDist && existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get(/^(?!\/api|\/webhooks).*/, (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
  }

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(502).json({ error: "Couldn't reach RevenueCat. Try again in a moment." });
  });

  return app;
}
