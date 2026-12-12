// The data of each page, read before the page shows.
import { data, type LoaderFunctionArgs } from "react-router";
import type { EventSummary, Game, GameSummary, Index } from "@resultify-aws/shared";
import { contentPaths } from "./content-paths";
import { homeView, type HomeView } from "./home-view";
import { readContent } from "./read-content";

export interface HomeData extends HomeView {
  // The whole game of the lead story, for its board. Null when there is no game or its file is missing.
  leadGame: Game | null;
  // The listing of the lead story's event, for the match strip. Null when there is no game or its file is missing.
  leadEvent: EventSummary | null;
}

// Home reads the index, then the file of its lead game and the listing of its event together. The view lives in the
// URL as `?must=1`.
export async function homeLoader({ request }: LoaderFunctionArgs): Promise<HomeData> {
  const view = homeView(await readIndex(), new URL(request.url).searchParams.get("must") === "1");
  const [leadGame, leadEvent] = await Promise.all([readLeadGame(view.lead), readLeadEvent(view.lead)]);
  return { ...view, leadGame, leadEvent };
}

async function readLeadGame(lead: GameSummary | undefined): Promise<Game | null> {
  return lead ? readContent<Game>(contentPaths.game(lead.id)) : null;
}

async function readLeadEvent(lead: GameSummary | undefined): Promise<EventSummary | null> {
  return lead ? readContent<EventSummary>(contentPaths.event(lead.eventId)) : null;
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
