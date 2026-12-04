// All the settings the server needs, read from environment variables.
// Copy .env.example to .env (or export these in your shell) to change them.

export interface Config {
  port: number;
  /** "demo" runs without a RevenueCat account; "revenuecat" talks to the real API. */
  mode: "demo" | "revenuecat";
  /** Secret API key (starts with sk_). Server-side only, never put it in the client. */
  revenueCatSecretKey?: string;
  /** The value you set as the webhook "Authorization header" in the RevenueCat dashboard. */
  webhookAuth: string;
  /** Entitlement that unlocks the tutorial library. */
  entitlementId: string;
  /** Product identifier of the one-off 1:1 lesson (a consumable). */
  lessonProductId: string;
  /** Where people book their lesson once they have a credit. */
  bookingUrl: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const secret = env.REVENUECAT_SECRET_KEY;
  return {
    port: Number(env.PORT ?? 3001),
    mode: secret ? "revenuecat" : "demo",
    revenueCatSecretKey: secret,
    webhookAuth: env.REVENUECAT_WEBHOOK_AUTH ?? "Bearer local-dev-webhook-secret",
    entitlementId: env.ENTITLEMENT_ID ?? "member",
    lessonProductId: env.LESSON_PRODUCT_ID ?? "lesson_1to1",
    bookingUrl: env.BOOKING_URL ?? "https://calendly.com/your-link/1-1-beading-lesson",
  };
}
