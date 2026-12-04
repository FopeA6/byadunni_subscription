import type { Me, Tutorial } from "./types";

export class ApiError extends Error {
  constructor(public status: number, public body: Record<string, unknown>) {
    super(String(body.error ?? `Request failed (${status})`));
  }
}

export function createApi(appUserId: string) {
  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", "X-App-User-Id": appUserId, ...init.headers },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, body);
    return body as T;
  }

  return {
    tutorials: () => call<Tutorial[]>("/api/tutorials"),
    tutorial: (id: string) => call<Tutorial>(`/api/tutorials/${id}`),
    me: () => call<Me>("/api/me"),
    bookLesson: (topic: string, preferredDate: string) =>
      call<{ bookingUrl: string; lessonCredits: number }>("/api/lessons/book", {
        method: "POST",
        body: JSON.stringify({ topic, preferredDate }),
      }),
    // demo-mode only
    demoOfferings: () => call<unknown[]>("/api/demo/offerings"),
    demoPurchase: (packageId: string) =>
      call<{ purchased: string }>("/api/demo/purchase", { method: "POST", body: JSON.stringify({ packageId }) }),
  };
}

export type Api = ReturnType<typeof createApi>;
