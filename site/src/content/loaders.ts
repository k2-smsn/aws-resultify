// The data of each page, read before the page shows.
import { data, type LoaderFunctionArgs } from "react-router";
import type { EventSummary, Game, Index } from "@resultify-aws/shared";
import { contentPaths } from "./content-paths";
import { homeView, type HomeView } from "./home-view";
import { readContent } from "./read-content";

export interface HomeData extends HomeView {
  // The whole game of the lead story, for its board. Null when there is no game or its file is missing.
  leadGame: Game | null;
}

// Home reads the index, then the file of its lead game. The view lives in the URL as `?must=1`.
export async function homeLoader({ request }: LoaderFunctionArgs): Promise<HomeData> {
  const view = homeView(await readIndex(), new URL(request.url).searchParams.get("must") === "1");
  return { ...view, leadGame: view.lead ? await readContent<Game>(contentPaths.game(view.lead.id)) : null };
}

// A missing index shows an empty board, not an error, because the site is live before the first game is published.
async function readIndex(): Promise<Index> {
  return (await readContent<Index>(contentPaths.index)) ?? { generatedAt: "", games: [] };
}

export async function gameLoader({ params }: LoaderFunctionArgs): Promise<Game> {
  return found(await readContent<Game>(contentPaths.game(params.id ?? "")));
}

export async function eventLoader({ params }: LoaderFunctionArgs): Promise<EventSummary> {
  return found(await readContent<EventSummary>(contentPaths.event(params.id ?? "")));
}

function found<T>(value: T | null): T {
  if (value === null) throw data("Not found", { status: 404 });
  return value;
}
