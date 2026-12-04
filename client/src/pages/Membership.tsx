import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PackageCard } from "../components/PackageCard";
import { useStudio } from "../lib/StudioContext";
import type { PackageView } from "../lib/types";

export function Membership() {
  const { billing, me, refresh } = useStudio();
  const [packages, setPackages] = useState<PackageView[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    billing
      .getPackages()
      .then((all) => setPackages(all.filter((p) => p.offering === "membership")))
      .catch(() => setMessage("Couldn't load membership options."));
  }, [billing]);

  async function buy(pkg: PackageView) {
    setBusy(pkg.identifier);
    setMessage(null);
    try {
      const outcome = await billing.purchase(pkg);
      if (outcome === "cancelled") {
        setMessage("No problem, you haven't been charged.");
      } else {
        await refresh();
        setMessage("Welcome in! Every tutorial is now unlocked.");
      }
    } catch {
      setMessage("Something went wrong with checkout. You haven't been charged.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="page membership">
      <div className="paywall">
        <div className="paywall-copy">
          <p className="eyebrow">Membership</p>
          <h1>Unlock the whole library</h1>
          <ul className="perks">
            <li>Every tutorial, from first strap to finished bag</li>
            <li>New patterns each month</li>
            <li>Members' discount on 1:1 lessons <span className="muted">(coming soon)</span></li>
            <li>Cancel any time</li>
          </ul>
          <img src="/images/gold.jpg" alt="A gold square-beaded bag" className="paywall-image" />
        </div>

        <div className="paywall-options">
          {me?.isPatron ? (
            <div className="success-panel">
              <h2>You're a member ✨</h2>
              <p>Thank you for supporting a small, handmade business.</p>
              <Link to="/" className="btn btn-primary">Start learning</Link>
            </div>
          ) : (
            packages.map((p) => (
              <PackageCard
                key={p.identifier}
                pkg={p}
                busy={busy === p.identifier}
                onBuy={buy}
                highlight={p.period === "P1Y" ? "Best value" : undefined}
                cta="Join"
              />
            ))
          )}
          {message && <p className="notice" role="status">{message}</p>}
        </div>
      </div>
    </section>
  );
}
