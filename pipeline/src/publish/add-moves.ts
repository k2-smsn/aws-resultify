// Adds every move to the published file of each done game that has none, from the moves kept in its stored facts, so
// game files written before moves were published can be stepped through on the site. A game that already has its
// moves is left as it is.
import type { Game } from "@resultify-aws/shared";
import { factsKey } from "../analyser/analyse-game";
import { replayMoves } from "../chess/replay-moves";
import type { GameFacts } from "../facts/types";
import type { GameTable } from "../storage/game-table";
import type { DataStore } from "../storage/storage";
import { siteKeys } from "./site-keys";

export interface AddMovesStores {
  data: DataStore;
  site: DataStore;
  table: GameTable;
}

// The ids of the games given moves.
export async function addMoves(stores: AddMovesStores): Promise<string[]> {
  const rows = await stores.table.listAllDone();
  const added: string[] = [];
  for (const row of rows) if (await addMovesTo(row.id, stores)) added.push(row.id);
  return added;
}

// False when the game already had its moves.
async function addMovesTo(id: string, stores: AddMovesStores): Promise<boolean> {
  const game = await readRequired<Game>(stores.site, siteKeys.game(id));
  if (game.moves) return false;
  const facts = await readRequired<GameFacts>(stores.data, factsKey(id));
  await stores.site.writeJson(siteKeys.game(id), { ...game, moves: replayMoves(facts.moves) });
  return true;
}

async function readRequired<T>(store: DataStore, key: string): Promise<T> {
  const value = await store.readJson<T>(key);
  if (value === undefined) throw new Error(`Nothing is stored under ${key}.`);
  return value;
}
