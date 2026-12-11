// The `--write` local run: writes the text of games already analysed, from their stored facts and engine
// evaluations, without running the engine again, marks them done and publishes them. It is the quick loop for tuning
// the prompt and the validator.
import type { Game } from "@resultify-aws/shared";
import type { GameEvals } from "../engine/types";
import { evalsKey } from "../engine/game-evals";
import type { GameFacts } from "../facts/types";
import { summarize } from "../publish/listings";
import { siteKeys } from "../publish/site-keys";
import type { GameRecord, QueuedGame } from "../storage/game-table";
import type { TextModel } from "../writer/types";
import { writeGame } from "../writer/write-game";
import { factsKey } from "./analyse-game";
import { printGame } from "./print-game";
import type { PipelineStores } from "./process-game";
import { publishLocal } from "./publish-local";

export async function writeRun(gameIds: string[], stores: PipelineStores, model: TextModel): Promise<void> {
  const rows = await stores.table.getGames(gameIds);
  for (const gameId of gameIds) await writeOne(gameId, rows, stores, model);
  await publishLocal(gameIds, stores);
}

async function writeOne(gameId: string, rows: GameRecord[], stores: PipelineStores, model: TextModel): Promise<void> {
  console.log(`\nWriting ${gameId}.`);
  const facts = await readStored<GameFacts>(stores, factsKey(gameId));
  const evals = await readStored<GameEvals>(stores, evalsKey(gameId));
  const game = await writeGame(facts, evals, model);
  await stores.site.writeJson(siteKeys.game(gameId), game);
  await stores.table.markDone(queuedOf(game, rows), summarize(game), new Date());
  printGame(facts, game);
}

function readStored<T>(stores: PipelineStores, key: string): Promise<T> {
  return stores.data.readJson<T>(key).then((value) => {
    if (value === undefined) throw new Error(`Nothing is stored under ${key}. Analyse the game first.`);
    return value;
  });
}

// A game analysed before it had a table row keeps an empty event URL.
function queuedOf(game: Game, rows: GameRecord[]): QueuedGame {
  const eventUrl = rows.find((row) => row.id === game.id)?.eventUrl ?? "";
  return { id: game.id, date: game.date, eventId: game.eventId, eventUrl };
}
