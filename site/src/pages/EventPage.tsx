// One event: its games grouped by stage, the latest stage first.
import { useLoaderData } from "react-router";
import { groupByStage } from "../content/group-stages";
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
        <h1>{event.name}</h1>
        <Meter tier={event.tier} />
        {event.lichessUrl && (
          <a href={event.lichessUrl} target="_blank" rel="noreferrer">
            Follow on Lichess
          </a>
        )}
      </header>
      {groupByStage(event.games).map((group) => (
        <section key={group.stage} className="stage">
          <h2>{group.stage}</h2>
          <GameGrid games={group.games} showEvent={false} heading={group.stage} />
        </section>
      ))}
    </article>
  );
}
