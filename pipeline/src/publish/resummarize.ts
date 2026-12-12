// Writes the summary of every done game again from its published game file, so rows written before a summary field
// existed gain it. Each row keeps its time of change, so the listings keep their order. On AWS each rewrite reaches
// the publisher through the table stream, which rebuilds the listings.
import type { Game } from "@resultify-aws/shared";
import type { GameRecord, GameTable } from "../storage/game-table";
import type { DataStore } from "../storage/storage";
import { summarize } from "./listings";
import { siteKeys } from "./site-keys";

export interface ResummarizeStores {
  site: DataStore;
  table: GameTable;
}

// The ids of the games rewritten.
export async function resummarize(stores: ResummarizeStores): Promise<string[]> {
  const rows = await stores.table.listAllDone();
  for (const row of rows) await resummarizeOne(row, stores);
  return rows.map((row) => row.id);
}

async function resummarizeOne(row: GameRecord, stores: ResummarizeStores): Promise<void> {
  const game = await readGame(row.id, stores.site);
  await stores.table.markDone(row, summarize(game), new Date(row.updatedAt));
}

async function readGame(id: string, site: DataStore): Promise<Game> {
  const game = await site.readJson<Game>(siteKeys.game(id));
  if (!game) throw new Error(`The done game ${id} has no file at ${siteKeys.game(id)}.`);
  return game;
}
