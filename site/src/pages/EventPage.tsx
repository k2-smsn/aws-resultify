// One event: its games grouped by stage, the latest stage first, or all in one group when each stage is one game.
import { useLoaderData } from "react-router";
import { eventSections } from "../content/group-stages";
import type { eventLoader } from "../content/loaders";
import { usePageTitle } from "../content/use-page-title";
import { GameGrid } from "../components/GameGrid";
import { Meter } from "../components/Meter";

export function EventPage() {
  const event = useLoaderData<typeof eventLoader>();
  usePageTitle(event.name);
  return (
    <article className="event">
      <header className="event-header">
        <p className="kicker">Event</p>
        <h1>{event.name}</h1>
        <Meter tier={event.tier} />
        {event.lichessUrl && (
          <a href={event.lichessUrl} target="_blank" rel="noreferrer">
            Follow on Lichess
          </a>
        )}
      </header>
      {eventSections(event.games).map((group) => (
        <section key={group.stage} className="stage">
          <h2 className="rule-heading">{group.stage}</h2>
          <GameGrid games={group.games} showEvent={false} heading={group.stage} />
        </section>
      ))}
    </article>
  );
}
