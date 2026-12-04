export interface Tutorial {
  id: string;
  title: string;
  summary: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  duration: string;
  image: string;
  premium: boolean;
  steps?: string[];
  videoUrl?: string;
}

export interface Booking {
  id: string;
  topic: string;
  preferredDate: string;
  createdAt: string;
}

/** What our own server says about the signed-in customer. */
export interface Me {
  appUserId: string;
  mode: "demo" | "revenuecat";
  isMember: boolean;
  lessonCredits: number;
  bookings: Booking[];
  bookingUrl: string;
}

/** A purchasable option, whether it came from RevenueCat or the demo store. */
export interface PackageView {
  identifier: string;
  offering: "membership" | "lessons";
  title: string;
  description: string;
  price: string;
  /** ISO 8601 duration, e.g. "P1M". null for one-off purchases. */
  period: string | null;
  productType: "subscription" | "consumable" | "non_consumable";
}
