import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Purchases } from "@revenuecat/purchases-js";
import { createApi, type Api } from "./api";
import { DemoBilling, RevenueCatBilling, type Billing } from "./billing";
import type { Me } from "./types";

interface StudioState {
  api: Api;
  billing: Billing;
  me: Me | null;
  refresh: () => Promise<Me>;
}

const StudioContext = createContext<StudioState | null>(null);

const STORAGE_KEY = "adunni_app_user_id";

/**
 * One ID per browser, shared by RevenueCat and our server. A real app would use
 * the signed-in user's ID instead, so purchases follow them across devices.
 */
function getAppUserId(useRevenueCat: boolean): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return saved;
    const id = useRevenueCat ? Purchases.generateRevenueCatAnonymousAppUserId() : `demo_${crypto.randomUUID()}`;
    localStorage.setItem(STORAGE_KEY, id);
    return id;
  } catch {
    return `demo_${crypto.randomUUID()}`;
  }
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const value = useMemo(() => {
    const rcKey = import.meta.env.VITE_REVENUECAT_API_KEY as string | undefined;
    const appUserId = getAppUserId(Boolean(rcKey));
    const api = createApi(appUserId);
    const billing: Billing = rcKey ? new RevenueCatBilling(rcKey, appUserId) : new DemoBilling(api);
    return { api, billing };
  }, []);

  return <StudioStateProvider {...value}>{children}</StudioStateProvider>;
}

/** Split out so tests can inject a fake api and billing. */
export function StudioStateProvider({ api, billing, children }: { api: Api; billing: Billing; children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);

  const refresh = useCallback(async () => {
    const next = await api.me();
    setMe(next);
    return next;
  }, [api]);

  useEffect(() => {
    refresh().catch(() => setMe(null));
  }, [refresh]);

  return <StudioContext.Provider value={{ api, billing, me, refresh }}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside <StudioProvider>");
  return ctx;
}
