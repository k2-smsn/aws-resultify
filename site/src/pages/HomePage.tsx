// Home: the latest games, newest first, or only the must-read ones. The header switches between the two views, and
// the view lives in the URL as `?must=1`, so a shared link keeps it.
import { useLoaderData, useSearchParams } from "react-router";
import type { GameSummary } from "@resultify-aws/shared";
import { MUST_READ } from "../content/format";
import type { homeLoader } from "../content/loaders";
import { usePageTitle } from "../content/use-page-title";
import { GameGrid } from "../components/GameGrid";

export function HomePage() {
  const index = useLoaderData<typeof homeLoader>();
  const [params] = useSearchParams();
  const mustOnly = params.get("must") === "1";
  usePageTitle(undefined);
  const games = mustOnly ? index.games.filter(isMustRead) : index.games;
  return (
    <>
      <h1 className="page-title">{mustOnly ? "Must-read games" : "Latest games"}</h1>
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
        ? "No must-read games among the latest ones."
        : "No games yet. New games appear within an hour of their end."}
    </p>
  );
}
