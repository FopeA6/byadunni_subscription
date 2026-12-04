import { periodLabel } from "../lib/billing";
import type { PackageView } from "../lib/types";

interface Props {
  pkg: PackageView;
  onBuy: (pkg: PackageView) => void;
  busy: boolean;
  highlight?: string;
  cta?: string;
}

export function PackageCard({ pkg, onBuy, busy, highlight, cta }: Props) {
  const per = periodLabel(pkg.period);
  return (
    <div className={`package-card${highlight ? " featured" : ""}`}>
      {highlight && <span className="ribbon">{highlight}</span>}
      <h3>{pkg.title}</h3>
      <p className="price">
        {pkg.price}
        {per && <span> / {per}</span>}
      </p>
      <p className="muted">{pkg.description}</p>
      <button className="btn btn-primary" onClick={() => onBuy(pkg)} disabled={busy}>
        {busy ? "Opening checkout…" : cta ?? "Choose"}
      </button>
    </div>
  );
}
