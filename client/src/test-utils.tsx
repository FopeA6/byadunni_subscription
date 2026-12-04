import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import type { Api } from "./lib/api";
import type { Billing } from "./lib/billing";
import { StudioStateProvider } from "./lib/StudioContext";
import type { Me, PackageView } from "./lib/types";

export const packages: PackageView[] = [
  { identifier: "$rc_monthly", offering: "membership", title: "Monthly membership", description: "", price: "£6.99", period: "P1M", productType: "subscription" },
  { identifier: "$rc_annual", offering: "membership", title: "Yearly membership", description: "", price: "£69.99", period: "P1Y", productType: "subscription" },
  { identifier: "lesson", offering: "lessons", title: "1:1 lesson with Adunni", description: "", price: "£35.00", period: null, productType: "consumable" },
];

export function baseMe(overrides: Partial<Me> = {}): Me {
  return { appUserId: "u1", mode: "demo", isMember: false, lessonCredits: 0, bookings: [], bookingUrl: "https://example.com/book", ...overrides };
}

/** Renders a page with a fake server and fake billing. */
export function renderWithStudio(ui: ReactElement, opts: { me?: Me; api?: Partial<Api>; billing?: Partial<Billing>; route?: string } = {}) {
  const api = {
    me: vi.fn().mockResolvedValue(opts.me ?? baseMe()),
    tutorials: vi.fn().mockResolvedValue([]),
    tutorial: vi.fn(),
    bookLesson: vi.fn(),
    ...opts.api,
  } as unknown as Api;
  const billing = {
    mode: "demo",
    getPackages: vi.fn().mockResolvedValue(packages),
    purchase: vi.fn().mockResolvedValue("purchased"),
    managementUrl: vi.fn().mockResolvedValue(null),
    ...opts.billing,
  } as unknown as Billing;

  const utils = render(
    <MemoryRouter initialEntries={[opts.route ?? "/"]}>
      <StudioStateProvider api={api} billing={billing}>{ui}</StudioStateProvider>
    </MemoryRouter>,
  );
  return { ...utils, api, billing };
}
