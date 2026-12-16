// One event: its name on a dark band with the strip of its match when it is one, then its games grouped by stage, the
// latest stage first, or all in one group when each stage is one game.
import { useLoaderData } from "react-router";
import { isLichessUrl } from "@resultify-aws/shared";
import { eventSections } from "../content/group-stages";
import type { eventLoader } from "../content/loaders";
import { matchOf } from "../content/match-view";
import { usePageTitle } from "../content/use-page-title";
import { GameGrid } from "../components/GameGrid";
import { MatchStrip } from "../components/MatchStrip";
import { Meter } from "../components/Meter";

export function EventPage() {
  const event = useLoaderData<typeof eventLoader>();
  usePageTitle(event.name);
  const match = matchOf(event.games);
  return (
    <article className="event">
      <header className={`event-band tier-${event.tier}`}>
        <div className="event-header">
          <p className="kicker">
            <span>Event</span>
            <span>{event.games.length} games covered</span>
          </p>
          <h1>{event.name}</h1>
          <p className="byline">
            <Meter tier={event.tier} />
            {isLichessUrl(event.lichessUrl) && (
              <a href={event.lichessUrl} target="_blank" rel="noreferrer">
                Follow on Lichess
              </a>
            )}
          </p>
        </div>
        {match && <MatchStrip match={match} eventId={event.id} eventName={event.name} />}
      </header>
      <div className="paper">
        {eventSections(event.games).map((group) => (
          <section key={group.stage} className="stage">
            <h2 className="rule-heading">{group.stage}</h2>
            <GameGrid games={group.games} showEvent={false} heading={group.stage} />
          </section>
        ))}
      </div>
    </article>
  );
}
