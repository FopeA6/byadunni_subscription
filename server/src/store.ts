// A tiny in-memory store. It keeps the demo self-contained; in production you'd
// swap this for a database (Postgres, SQLite, etc.) behind the same methods.

export interface Booking {
  id: string;
  appUserId: string;
  topic: string;
  preferredDate: string;
  createdAt: string;
}

export class Store {
  private credits = new Map<string, number>();
  private processedEvents = new Set<string>();
  /** transaction ids of lesson purchases, so a refund can claw back the right credit */
  private lessonTransactions = new Map<string, string>();
  private bookings: Booking[] = [];

  getCredits(appUserId: string): number {
    return this.credits.get(appUserId) ?? 0;
  }

  addCredit(appUserId: string, transactionId: string): void {
    this.credits.set(appUserId, this.getCredits(appUserId) + 1);
    this.lessonTransactions.set(transactionId, appUserId);
  }

  /** Removes a credit for a refunded lesson, but only if it hasn't been used yet. */
  revokeCredit(transactionId: string): boolean {
    const appUserId = this.lessonTransactions.get(transactionId);
    if (!appUserId || this.getCredits(appUserId) === 0) return false;
    this.credits.set(appUserId, this.getCredits(appUserId) - 1);
    this.lessonTransactions.delete(transactionId);
    return true;
  }

  useCredit(appUserId: string): boolean {
    const current = this.getCredits(appUserId);
    if (current < 1) return false;
    this.credits.set(appUserId, current - 1);
    return true;
  }

  /** Returns false if we've already handled this webhook event (RevenueCat retries). */
  markEventProcessed(eventId: string): boolean {
    if (this.processedEvents.has(eventId)) return false;
    this.processedEvents.add(eventId);
    return true;
  }

  addBooking(booking: Booking): void {
    this.bookings.push(booking);
  }

  getBookings(appUserId: string): Booking[] {
    return this.bookings.filter((b) => b.appUserId === appUserId);
  }
}
