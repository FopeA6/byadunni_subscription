import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStudio } from "../lib/StudioContext";

export function Account() {
  const { me, billing, refresh } = useStudio();
  const [manageUrl, setManageUrl] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    billing.managementUrl().then(setManageUrl).catch(() => setManageUrl(null));
  }, [billing, me?.isPatron]);

  async function restore() {
    setChecking(true);
    try {
      await refresh();
    } finally {
      setChecking(false);
    }
  }

  if (!me) return <p className="page">Loading your account…</p>;

  return (
    <section className="page account">
      <p className="eyebrow">Account</p>
      <h1>Your studio</h1>

      <div className="account-grid">
        <div className="account-card">
          <h2>Membership</h2>
          {me.isPatron ? (
            <>
              <p><span className="pill pill-gold">Patron</span> All tutorials unlocked.</p>
              {manageUrl && <a href={manageUrl} className="btn btn-ghost" target="_blank" rel="noreferrer">Manage subscription</a>}
            </>
          ) : (
            <>
              <p>Not a member yet.</p>
              <Link to="/membership" className="btn btn-primary">See membership</Link>
            </>
          )}
        </div>

        <div className="account-card">
          <h2>1:1 lessons</h2>
          <p>
            <strong>{me.lessonCredits}</strong> unused credit{me.lessonCredits === 1 ? "" : "s"}
          </p>
          {me.bookings.length > 0 && (
            <ul className="bookings">
              {me.bookings.map((b) => (
                <li key={b.id}>
                  <strong>{b.topic}</strong>
                  <span className="muted"> · requested for {new Date(b.preferredDate).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/lessons" className="btn btn-ghost">Lessons</Link>
        </div>

        <div className="account-card">
          <h2>Restore purchases</h2>
          <p className="muted">Bought something but can't see it? This re-checks your purchases with RevenueCat.</p>
          <button className="btn btn-ghost" onClick={restore} disabled={checking}>
            {checking ? "Checking…" : "Restore purchases"}
          </button>
          <p className="tiny muted">App User ID: <code>{me.appUserId}</code></p>
        </div>
      </div>
    </section>
  );
}
