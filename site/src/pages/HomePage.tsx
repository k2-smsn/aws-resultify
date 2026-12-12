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

// Must read is the top rating and rare, so its empty view says why and leads back to the latest games.
function EmptyBoard({ mustOnly }: { mustOnly: boolean }) {
  if (!mustOnly) return <p className="empty">No games yet. New games appear within an hour of their end.</p>;
  return (
    <div className="message">
      <h1>No must-read game right now</h1>
      <p>
        Must read is the top rating, kept for games with big swings, a sacrifice or an only move. None of the latest
        games has earned it yet.
      </p>
      <Link to="/" className="read-more">
        See the latest games
      </Link>
    </div>
  );
}
