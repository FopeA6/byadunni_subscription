import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../lib/api";
import { useStudio } from "../lib/StudioContext";
import type { Tutorial } from "../lib/types";

type State =
  | { kind: "loading" }
  | { kind: "open"; tutorial: Tutorial }
  | { kind: "locked"; tutorial: Tutorial }
  | { kind: "error"; message: string };

export function TutorialPage() {
  const { id = "" } = useParams();
  const { api, me } = useStudio();
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    setState({ kind: "loading" });
    api
      .tutorial(id)
      .then((tutorial) => setState({ kind: "open", tutorial }))
      .catch((e) => {
        if (e instanceof ApiError && e.status === 403) setState({ kind: "locked", tutorial: e.body.tutorial as Tutorial });
        else if (e instanceof ApiError && e.status === 404) setState({ kind: "error", message: "We couldn't find that tutorial." });
        else setState({ kind: "error", message: "Something went wrong loading this tutorial." });
      });
    // re-check when membership changes, e.g. straight after a purchase
  }, [api, id, me?.isMember]);

  if (state.kind === "loading") return <p className="page">Loading…</p>;
  if (state.kind === "error") return <p className="page error">{state.message}</p>;

  const t = state.tutorial;
  return (
    <article className="page tutorial-page">
      <Link to="/" className="back">← Library</Link>
      <div className="tutorial-layout">
        <img src={t.image} alt={t.title} className="tutorial-hero" />
        <div>
          <p className="eyebrow">{t.level} · {t.duration}</p>
          <h1>{t.title}</h1>
          <p className="lede">{t.summary}</p>

          {state.kind === "locked" ? (
            <div className="locked-panel">
              <h2>🔒 This tutorial is for members</h2>
              <p>Join to unlock this and every other tutorial in the library, with new ones added each month.</p>
              <Link to="/membership" className="btn btn-primary">See membership options</Link>
            </div>
          ) : (
            <>
              <h2>Steps</h2>
              <ol className="steps">
                {t.steps?.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
              {t.premium && <p className="pill pill-gold">Members' tutorial</p>}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
