# by Adunni Studio

A membership app for my handmade beaded-bag brand, [by Adunni](https://byadunni.com). Members pay a monthly or yearly subscription to unlock the full tutorial library, and anyone can buy a one-off 1:1 lesson with me. Payments run through [RevenueCat](https://www.revenuecat.com).

I built it to learn RevenueCat properly by using it for something real: my own business. It covers both kinds of purchase RevenueCat handles:

| What you buy | Type of purchase | How access works |
|---|---|---|
| Monthly or yearly membership | **Subscription** (auto-renews) | Unlocks the `member` **entitlement**. The server checks it with RevenueCat every time a premium tutorial is opened. |
| 1:1 lesson | **Consumable** (bought, used up, bought again) | RevenueCat sends a `NON_RENEWING_PURCHASE` **webhook**, and my server adds a lesson credit. Booking a lesson uses one credit. |

> **Stack:** React + TypeScript (Vite) · Node + Express + TypeScript · RevenueCat Web SDK (`@revenuecat/purchases-js`) · RevenueCat REST API and webhooks · Vitest and React Testing Library (33 tests) · GitHub Actions CI

---

## How it works

### 1. The library
Visitors land on the studio home page. The photos are of me and my bags.

![Home page](docs/screenshots/01-home.jpg)

Two tutorials are free. The rest show a 🔒 until you're a member.

![Tutorial library with locked tutorials](docs/screenshots/02-library-locked.jpg)

### 2. Hitting the paywall
Opening a members-only tutorial asks **the server** for it. The server asks RevenueCat whether this customer has the `member` entitlement. They don't, so it returns `403` without the tutorial steps. The lock isn't just CSS: the content never reaches the browser.

![Locked tutorial](docs/screenshots/03-tutorial-locked.jpg)

### 3. Choosing a membership
The paywall shows the packages in the `membership` **offering**. With real keys, prices and names come from the RevenueCat dashboard, so I can change them without redeploying.

![Paywall with monthly and yearly options](docs/screenshots/04-paywall.jpg)

After checkout, the app refreshes the customer's status and everything unlocks.

![Membership confirmed](docs/screenshots/05-membership-success.jpg)

![Unlocked tutorial](docs/screenshots/06-tutorial-unlocked.jpg)

![Library with everything unlocked](docs/screenshots/07-library-unlocked.jpg)

### 4. Buying and booking a 1:1 lesson
The lesson is a consumable in a separate `lessons` offering.

![Lessons page](docs/screenshots/08-lessons.jpg)

Buying one triggers a `NON_RENEWING_PURCHASE` webhook. The server adds a credit, and the booking form appears.

![Lesson credit added](docs/screenshots/09-lesson-credit.jpg)

Booking uses the credit and links to my calendar to pick a time.

![Lesson booked](docs/screenshots/10-lesson-booked.jpg)

### 5. Account and "Restore purchases"
The account page shows membership status, unused credits and bookings, plus a way to re-check purchases with RevenueCat.

![Account page](docs/screenshots/11-account.jpg)

### On mobile

<p>
  <img src="docs/screenshots/12-mobile-home.jpg" width="300" alt="Mobile home page" />
  &nbsp;
  <img src="docs/screenshots/13-mobile-paywall.jpg" width="300" alt="Mobile paywall" />
</p>

---

## Architecture

```
 Browser (React)                         Express server                     RevenueCat
 ─────────────────                       ──────────────                     ──────────
 purchases-js ── getOfferings() ───────────────────────────────────────────▶ Offerings
              ── purchase() ──── hosted checkout (Stripe) ─────────────────▶ Purchase recorded
                                                                                  │
 GET /api/tutorials/:id ───────▶ hasEntitlement("member")? ── GET /v1/subscribers/:id ──▶
                                 yes → steps / no → 403                           │
                                                                                  │ webhook
                                 POST /webhooks/revenuecat ◀──────────────────────┘
                                   · checks Authorization header
                                   · ignores duplicate event ids
                                   · NON_RENEWING_PURCHASE (lesson) → +1 credit
                                   · CANCELLATION (lesson refund)   → −1 credit if unused
 POST /api/lessons/book ───────▶ uses 1 credit, saves booking
```

**Why these choices:**

- **The server decides who sees premium content, not the browser.** The client knows whether you're a member so it can show the right buttons. But anyone can edit JavaScript in dev tools, so the server checks with RevenueCat using the secret key before sending the tutorial.
- **Subscriptions are checked live, while consumables are counted from webhooks.** RevenueCat already knows if a subscription is active, renewed or expired, so I don't keep my own copy that could drift out of date. A consumable is different: RevenueCat records that you *bought* a lesson, but only my app knows whether you've *used* it. So the server keeps the count.
- **Webhooks are treated as "at least once".** RevenueCat can retry an event, so each `event.id` is processed once. Otherwise a retry would hand out a free lesson.
- **Refunds are handled.** A refunded lesson arrives as `CANCELLATION`, and the credit is removed if it hasn't been used yet.
- **One App User ID per customer.** The same ID is passed to `Purchases.configure()` and sent to my server, so both sides talk about the same customer.

### A note on Apple's rules
If this became a native iPhone app, the 1:1 lesson is a *real-time person-to-person service*. As I understand Apple's App Review Guidelines (3.1.3(d)), those don't have to go through in-app purchase, which would save Apple's 15–30% commission. Group classes would. The membership, as digital content, would need in-app purchase. RevenueCat's `react-native-purchases` SDK uses the same products, entitlements and offerings, so most of this design carries over.

---

## Running it

You need Node 20.12 or newer.

```bash
npm install
npm run build     # builds the React app
npm start         # serves the app and API on http://localhost:3001
```

Or with hot reload while developing:

```bash
npm run dev       # API on :3001, React on http://localhost:5173
```

With no keys set, it runs in **demo mode**: purchases are simulated, but they go through the same webhook handler that real RevenueCat events use, so the credit logic is exercised for real.

### Tests

```bash
npm test          # 23 server tests + 10 client tests
npm run typecheck
```

The server tests cover the paywall (`403` versus `200`), expired entitlements, webhook auth, duplicate events, refunds, booking without a credit, and the RevenueCat REST client (with a fake `fetch`). The client tests cover the lock badges, the paywall, a cancelled checkout and the booking flow.

---

## Connecting real RevenueCat (sandbox)

1. **Create a project** in RevenueCat and add a **Web Billing** app. Use the Stripe sandbox while testing.
2. **Products:** `member_monthly` (subscription, 1 month), `member_annual` (subscription, 1 year) and `lesson_1to1` (consumable).
3. **Entitlement:** create `member` and attach both membership products to it. Don't attach the lesson.
4. **Offerings:**
   - `membership`, with packages `$rc_monthly` and `$rc_annual`
   - `lessons`, with one package containing `lesson_1to1`
5. **Webhook:** point it at `https://<your-server>/webhooks/revenuecat` and set an Authorization header value. For local testing, expose port 3001 with a tunnel such as ngrok.
6. **Keys:**
   ```bash
   cp .env.example server/.env    # fill in REVENUECAT_SECRET_KEY and REVENUECAT_WEBHOOK_AUTH
   echo "VITE_REVENUECAT_API_KEY=rcb_sb_..." > client/.env   # Web Billing sandbox public key
   ```
7. Run `npm run build && npm start` and buy with a [Stripe test card](https://docs.stripe.com/testing) such as `4242 4242 4242 4242`.

The secret key (`sk_…`) only ever lives on the server. The public key is designed to be in the browser.

---

## What I'd do next

- **Real sign-in.** At the moment each browser gets an anonymous App User ID stored in `localStorage`, and the server trusts the `X-App-User-Id` header. In production, I'd use a proper login and take the ID from the session, so purchases follow people across devices and nobody can claim another person's ID.
- **A database.** Credits, bookings and processed webhook IDs are in memory, so they reset on restart. SQLite or Postgres behind the same `Store` methods would fix that.
- **Verify the webhook signature** as well as the Authorization header.
- **Members' discount on lessons**, using a second lesson product shown only to customers with `member`.
- **Video hosting** for the tutorials (the steps are sample content for now).
- **A mobile app** with Expo and `react-native-purchases`, reusing this backend.

---

*Photos © by Adunni. Tutorial steps are sample content.*
