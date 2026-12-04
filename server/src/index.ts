import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { DemoEntitlements, RevenueCatEntitlements } from "./entitlements.js";
import { Store } from "./store.js";

// Load server/.env if it exists (Node 20.12+). No .env file = demo mode.
try {
  process.loadEnvFile();
} catch {
  /* no .env file, that's fine */
}

const config = loadConfig();
const entitlements =
  config.mode === "revenuecat"
    ? new RevenueCatEntitlements(config.revenueCatSecretKey!)
    : new DemoEntitlements();

const here = path.dirname(fileURLToPath(import.meta.url));
const app = createApp({
  config,
  store: new Store(),
  entitlements,
  clientDist: path.resolve(here, "../../client/dist"),
});

app.listen(config.port, () => {
  console.log(`By Adunni Studio API on http://localhost:${config.port} (${config.mode} mode)`);
});
