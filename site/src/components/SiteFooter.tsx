// The footer of every page on a dark band: what the site is and how it works, the rating scale from the best down,
// the events covered, where the games come from and the RSS feed.
import { ABOUT_SITE, COVERED_EVENTS, HOW_IT_WORKS, TIER_MEANINGS } from "../content/coverage";
import { Meter } from "./Meter";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <section className="footer-about">
          <p className="footer-mark">Resultify</p>
          <p>{ABOUT_SITE}</p>
          <p>{HOW_IT_WORKS}</p>
          <a href="/feed.xml" className="button feed-link">
            <FeedIcon />
            Follow by RSS
          </a>
        </section>
        <section className="footer-events" aria-labelledby="events-covered">
          <h2 id="events-covered">Events covered</h2>
          <ul>
            {COVERED_EVENTS.map((event) => (
              <li key={event}>{event}</li>
            ))}
          </ul>
        </section>
        <section className="footer-key" aria-labelledby="rating-key">
          <h2 id="rating-key">How games are rated</h2>
          <ol className="scale">
            {TIER_MEANINGS.map(({ tier, meaning }) => (
              <li key={tier} className={`scale-step tier-${tier}`}>
                <Meter tier={tier} />
                <p>{meaning}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <p className="colophon">
        Games from Lichess broadcasts. Positions checked by Stockfish. Text written by Claude on Amazon Bedrock.
      </p>
    </footer>
  );
}

// The usual feed sign: a dot and two arcs.
function FeedIcon() {
  return (
    <svg className="feed-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <circle cx="3" cy="13" r="2" />
      <path d="M1 7a8 8 0 0 1 8 8M1 2a13 13 0 0 1 13 13" />
    </svg>
  );
}
