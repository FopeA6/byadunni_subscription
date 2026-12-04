import { useEffect, useState, type FormEvent } from "react";
import { PackageCard } from "../components/PackageCard";
import { ApiError } from "../lib/api";
import { useStudio } from "../lib/StudioContext";
import type { PackageView } from "../lib/types";

export function Lessons() {
  const { api, billing, me, refresh } = useStudio();
  const [lesson, setLesson] = useState<PackageView | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [booked, setBooked] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    billing
      .getPackages()
      .then((all) => setLesson(all.find((p) => p.offering === "lessons") ?? null))
      .catch(() => setMessage("Couldn't load lesson pricing."));
  }, [billing]);

  async function buy(pkg: PackageView) {
    setBusy(true);
    setMessage(null);
    try {
      const outcome = await billing.purchase(pkg);
      if (outcome === "cancelled") return setMessage("No problem, you haven't been charged.");
      // Credits are added by our server when RevenueCat's webhook arrives, which can
      // take a moment, so check a few times.
      const before = me?.lessonCredits ?? 0;
      for (let i = 0; i < 5; i++) {
        const next = await refresh();
        if (next.lessonCredits > before) break;
        await new Promise((r) => setTimeout(r, 1000));
      }
      setMessage("Payment received. Now tell me what you'd like to work on.");
    } catch {
      setMessage("Something went wrong with checkout. You haven't been charged.");
    } finally {
      setBusy(false);
    }
  }

  async function book(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await api.bookLesson(topic, date);
      await refresh();
      setMessage(null);
      setBooked(res.bookingUrl);
      setTopic("");
      setDate("");
    } catch (err) {
      setMessage(err instanceof ApiError && err.status === 402 ? "You'll need a lesson credit first." : "Couldn't book that. Try again?");
    }
  }

  const credits = me?.lessonCredits ?? 0;

  return (
    <section className="page lessons">
      <div className="lessons-layout">
        <div>
          <p className="eyebrow">1:1 Lessons</p>
          <h1>Bead with me, one to one</h1>
          <p className="lede">
            A 60-minute video call, just you and me. Bring the bag you're stuck on, or start something new together.
          </p>
          <img src="/images/madagascar.jpg" alt="The Madagascar beaded bag held up overhead" className="lessons-image" />
        </div>

        <div className="lessons-panel">
          <div className="credit-count" aria-live="polite">
            <span className="credit-number">{credits}</span>
            <span>lesson credit{credits === 1 ? "" : "s"}</span>
          </div>

          {lesson && <PackageCard pkg={lesson} busy={busy} onBuy={buy} cta={credits > 0 ? "Buy another lesson" : "Buy a lesson"} />}

          {credits > 0 && (
            <form className="booking-form" onSubmit={book}>
              <h2>Book your lesson</h2>
              <label>
                What would you like to work on?
                <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. joining the Kaleidoscope handle" required />
              </label>
              <label>
                Preferred date
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </label>
              <button className="btn btn-primary" type="submit">Use 1 credit and book</button>
            </form>
          )}

          {booked && (
            <div className="success-panel" role="status">
              <h2>Booked ✨</h2>
              <p>Pick an exact time that suits you and I'll send the video link.</p>
              <a href={booked} target="_blank" rel="noreferrer" className="btn btn-ghost">Choose a time</a>
            </div>
          )}
          {message && <p className="notice" role="status">{message}</p>}
        </div>
      </div>
    </section>
  );
}
