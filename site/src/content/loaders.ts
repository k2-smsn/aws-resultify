// The data of each page, read before the page shows.
import { data, type LoaderFunctionArgs } from "react-router";
import type { EventSummary, Game, Index } from "@resultify-aws/shared";
import { contentPaths } from "./content-paths";
import { readContent } from "./read-content";

// A missing index shows an empty board, not an error, because the site is live before the first game is published.
export async function homeLoader(): Promise<Index> {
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
