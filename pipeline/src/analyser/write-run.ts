// The `--write` local run: writes the text of games already analysed, from their stored facts and engine
// evaluations, without running the engine again. It is the quick loop for tuning the prompt and the validator.
import type { GameEvals } from "../engine/types";
import { evalsKey } from "../engine/game-evals";
import type { GameFacts } from "../facts/types";
import type { TextModel } from "../writer/types";
import { writeGame } from "../writer/write-game";
import { factsKey, gameKey, type AnalyserStores } from "./analyse-game";
import { printGame } from "./print-game";

export async function writeRun(gameIds: string[], stores: AnalyserStores, model: TextModel): Promise<void> {
  for (const gameId of gameIds) await writeOne(gameId, stores, model);
}

async function writeOne(gameId: string, stores: AnalyserStores, model: TextModel): Promise<void> {
  console.log(`\nWriting ${gameId}.`);
  const facts = await readStored<GameFacts>(stores, factsKey(gameId));
  const evals = await readStored<GameEvals>(stores, evalsKey(gameId));
  const game = await writeGame(facts, evals, model);
  await stores.content.writeJson(gameKey(gameId), game);
  printGame(facts, game);
}

function readStored<T>(stores: AnalyserStores, key: string): Promise<T> {
  return stores.data.readJson<T>(key).then((value) => {
    if (value === undefined) throw new Error(`Nothing is stored under ${key}. Analyse the game first.`);
    return value;
  });
}
