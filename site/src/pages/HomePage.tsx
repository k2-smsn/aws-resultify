// Home: the latest game as the lead story, then the other games, newest first, under a heading for each event. The
// header switches between all games and the must-read ones only.
import { Link, useLoaderData } from "react-router";
import type { homeLoader } from "../content/loaders";
import { usePageTitle } from "../content/use-page-title";
import { GameGrid } from "../components/GameGrid";
import { LeadStory } from "../components/LeadStory";

export function HomePage() {
  const { mustOnly, lead, rest, leadGame } = useLoaderData<typeof homeLoader>();
  usePageTitle(mustOnly ? "Must read" : undefined);
  if (!lead) return <EmptyBoard mustOnly={mustOnly} />;
  return (
    <>
      <LeadStory game={lead} full={leadGame} />
      {rest.map((group) => (
        <section key={`${group.eventId}-${group.games[0]?.id}`} className="more">
          <h2 className="rule-heading">
            <Link to={`/event/${group.eventId}`}>{group.eventName}</Link>
          </h2>
          <GameGrid games={group.games} showEvent={false} />
        </section>
      ))}
    </>
  );
}

function EmptyBoard({ mustOnly }: { mustOnly: boolean }) {
  return (
    <p className="empty">
      {mustOnly
        ? "No must-read games among the latest ones."
        : "No games yet. New games appear within an hour of their end."}
    </p>
  );
}
