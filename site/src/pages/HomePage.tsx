// Home: the games of the last days, newest first, with one filter that keeps only the must-read games. The filter
// lives in the URL as `?must=1`, so a shared link keeps it.
import { useLoaderData, useSearchParams } from "react-router";
import type { GameSummary } from "@resultify-aws/shared";
import { MUST_READ } from "../content/format";
import type { homeLoader } from "../content/loaders";
import { usePageTitle } from "../content/use-page-title";
import { GameGrid } from "../components/GameGrid";

export function HomePage() {
  const index = useLoaderData<typeof homeLoader>();
  const [params, setParams] = useSearchParams();
  const mustOnly = params.get("must") === "1";
  usePageTitle(undefined);
  const games = mustOnly ? index.games.filter(isMustRead) : index.games;
  return (
    <>
      <div className="filters">
        <button
          type="button"
          className="chip"
          aria-pressed={mustOnly}
          onClick={() => setParams(mustOnly ? {} : { must: "1" })}
        >
          Must read only
        </button>
      </div>
      {games.length > 0 ? <GameGrid games={games} /> : <EmptyBoard mustOnly={mustOnly} />}
    </>
  );
}

function isMustRead(game: GameSummary): boolean {
  return game.tier === MUST_READ;
}

function EmptyBoard({ mustOnly }: { mustOnly: boolean }) {
  return (
    <p className="empty">
      {mustOnly
        ? "No must-read games in the last 7 days."
        : "No games in the last 7 days. New games appear within an hour of their end."}
    </p>
  );
}
