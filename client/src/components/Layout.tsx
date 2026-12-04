import { NavLink, Outlet } from "react-router-dom";
import { useStudio } from "../lib/StudioContext";

export function Layout() {
  const { me, billing } = useStudio();
  return (
    <div className="shell">
      {billing.mode === "demo" && (
        <div className="demo-banner" role="note">
          Demo mode: purchases are simulated. Add your RevenueCat keys to take real (sandbox) payments.
        </div>
      )}
      <header className="site-header">
        <NavLink to="/" className="brand">
          by Adunni <span>Studio</span>
        </NavLink>
        <nav aria-label="Main">
          <NavLink to="/" end>Library</NavLink>
          <NavLink to="/membership">Membership</NavLink>
          <NavLink to="/lessons">1:1 Lessons</NavLink>
          <NavLink to="/account" className="account-link">
            Account
            {me?.isPatron && <span className="pill pill-gold">Patron</span>}
          </NavLink>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="site-footer">
        <p>Handmade, one bag at a time. Beads sourced from Lagos, Nigeria.</p>
        <p className="muted">Payments by RevenueCat · Sample tutorial content</p>
      </footer>
    </div>
  );
}
