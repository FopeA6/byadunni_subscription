import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { TutorialCard } from "../components/TutorialCard";
import { useStudio } from "../lib/StudioContext";
import type { Tutorial } from "../lib/types";

export function Home() {
  const { api, me } = useStudio();
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.tutorials().then(setTutorials).catch(() => setError("Couldn't load the library. Is the server running?"));
  }, [api]);

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">The by Adunni Studio</p>
          <h1>Learn to bead the bags you love</h1>
          <p className="lede">
            Step-by-step tutorials from my workbench, plus 1:1 lessons when you want someone beside you.
            Every bag I make takes hours and hundreds of beads. Here's how I do it.
          </p>
          <div className="hero-actions">
            {me?.isPatron ? (
              <a href="#library" className="btn btn-primary">Go to the library</a>
            ) : (
              <Link to="/membership" className="btn btn-primary">Become a member</Link>
            )}
            <Link to="/lessons" className="btn btn-ghost">Book a 1:1 lesson</Link>
          </div>
        </div>
        <figure className="hero-image">
          <img src="/images/maker-beading.jpg" alt="Adunni hand-beading a gold bag at her workbench" />
        </figure>
      </section>

      <section className="story">
        <img src="/images/tortoiseshell.jpg" alt="Tortoiseshell beaded bags on a rust-coloured throw" />
        <div>
          <h2>Named after my grandmother</h2>
          <p>
            by Adunni started in 2025 with a needle and a lot of beads. The name comes from my grandmother,
            Adunni, which means "joy" in Yoruba. She'd dress up just to sit downstairs and read the newspaper.
          </p>
          <p>The Studio is where I share how the bags are made, so you can make one that brings you joy too.</p>
        </div>
      </section>

      <section id="library" className="library">
        <div className="section-head">
          <h2>Tutorial library</h2>
          <p className="muted">
            {me?.isPatron ? "You're a member: everything is unlocked." : "Two free tutorials to start. Members unlock the rest."}
          </p>
        </div>
        {error && <p className="error">{error}</p>}
        <div className="grid">
          {tutorials.map((t) => (
            <TutorialCard key={t.id} tutorial={t} unlocked={Boolean(me?.isPatron)} />
          ))}
        </div>
      </section>

      <section className="lesson-band">
        <img src="/images/kaleidoscope.jpg" alt="The Kaleidoscope bag made from colourful square beads" />
        <div>
          <h2>Stuck on a tricky join?</h2>
          <p>Book a 60-minute video lesson and we'll work on your bag together.</p>
          <Link to="/lessons" className="btn btn-primary">See 1:1 lessons</Link>
        </div>
      </section>
    </>
  );
}
