import { Link } from "react-router-dom";
import type { Tutorial } from "../lib/types";

export function TutorialCard({ tutorial, unlocked }: { tutorial: Tutorial; unlocked: boolean }) {
  const locked = tutorial.premium && !unlocked;
  return (
    <Link to={`/tutorials/${tutorial.id}`} className="tutorial-card" aria-label={`${tutorial.title}${locked ? " (members only)" : ""}`}>
      <div className="tutorial-image">
        <img src={tutorial.image} alt="" loading="lazy" />
        {tutorial.premium ? (
          <span className={`badge ${locked ? "badge-locked" : "badge-open"}`}>{locked ? "🔒 Members" : "✓ Unlocked"}</span>
        ) : (
          <span className="badge badge-free">Free</span>
        )}
      </div>
      <div className="tutorial-body">
        <h3>{tutorial.title}</h3>
        <p>{tutorial.summary}</p>
        <p className="meta">
          {tutorial.level} · {tutorial.duration}
        </p>
      </div>
    </Link>
  );
}
