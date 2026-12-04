// Handles webhooks from RevenueCat.
//
// Subscriptions don't need much here: the server checks the entitlement with
// RevenueCat whenever someone opens a premium tutorial. The 1:1 lesson is a
// consumable, though, so *we* have to count how many lessons someone has paid for
// and used. RevenueCat tells us about each purchase with a NON_RENEWING_PURCHASE
// event (one-off purchases never arrive as INITIAL_PURCHASE).

import type { Store } from "./store.js";

export interface RevenueCatEvent {
  id: string;
  type: string;
  app_user_id: string;
  product_id?: string;
  transaction_id?: string;
  entitlement_ids?: string[] | null;
  environment?: "SANDBOX" | "PRODUCTION";
}

export interface WebhookResult {
  status: "processed" | "duplicate" | "ignored";
  action?: string;
}

export function handleRevenueCatEvent(
  event: RevenueCatEvent,
  store: Store,
  lessonProductId: string,
): WebhookResult {
  // RevenueCat delivers "at least once", so the same event can arrive twice.
  if (!store.markEventProcessed(event.id)) return { status: "duplicate" };

  const isLesson = event.product_id === lessonProductId;
  const txn = event.transaction_id ?? event.id;

  if (event.type === "NON_RENEWING_PURCHASE" && isLesson) {
    store.addCredit(event.app_user_id, txn);
    return { status: "processed", action: "lesson_credit_added" };
  }

  if (event.type === "CANCELLATION" && isLesson) {
    // For a one-off purchase, CANCELLATION means it was refunded.
    const revoked = store.revokeCredit(txn);
    return { status: "processed", action: revoked ? "lesson_credit_revoked" : "lesson_already_used" };
  }

  // INITIAL_PURCHASE, RENEWAL, EXPIRATION etc. for the membership: nothing to
  // store, because access is checked live against RevenueCat. A real app might
  // send a welcome email here.
  return { status: "ignored" };
}

/** Constant-time-ish comparison so the auth check doesn't leak timing info. */
export function authHeaderMatches(received: string | undefined, expected: string): boolean {
  if (!received || received.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= received.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
