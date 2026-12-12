// The footer of every page: how the site works, how games are rated, the events covered, where the games come from
// and the RSS feed.
import { COVERED_EVENTS, HOW_IT_WORKS, TIER_MEANINGS } from "../content/coverage";
import { Meter } from "./Meter";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <section className="footer-about">
          <p className="footer-mark">Resultify</p>
          <p>{HOW_IT_WORKS}</p>
        </section>
        <section className="footer-key" aria-labelledby="rating-key">
          <h2 id="rating-key">How games are rated</h2>
          <dl>
            {TIER_MEANINGS.map(({ tier, meaning }) => (
              <div key={tier} className="key-row">
                <dt>
                  <Meter tier={tier} />
                </dt>
                <dd>{meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="footer-events" aria-labelledby="events-covered">
          <h2 id="events-covered">Events covered</h2>
          <ul>
            {COVERED_EVENTS.map((event) => (
              <li key={event}>{event}</li>
            ))}
          </ul>
        </section>
      </div>
      <p className="colophon">
        Games from Lichess broadcasts. Positions checked by Stockfish. Text written by Claude on Amazon Bedrock.{" "}
        <a href="/feed.xml">Follow by RSS</a>.
      </p>
    </footer>
  );
}
