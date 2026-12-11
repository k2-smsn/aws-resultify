// Analyses one queued game with its text and records the outcome in the table: done with the card summary, or
// failed with the error. A failure is thrown on after it is recorded, so a queue can try the game again.
import type { GameTable } from "../storage/game-table";
import type { EngineSettings } from "../engine/types";
import type { Candidate } from "../planner/types";
import { queuedGameOf } from "../planner/new-candidates";
import { summarize } from "../publish/listings";
import type { TextModel } from "../writer/types";
import { analyseGame, type AnalysedGame, type AnalyserStores } from "./analyse-game";

export interface PipelineStores extends AnalyserStores {
  table: GameTable;
}

export async function processGame(
  candidate: Candidate,
  settings: EngineSettings,
  stores: PipelineStores,
  model: TextModel,
): Promise<AnalysedGame> {
  const queued = queuedGameOf(candidate);
  try {
    const analysed = await analyseGame(candidate, settings, stores, model);
    await stores.table.markDone(queued, summarize(analysed.game), new Date());
    return analysed;
  } catch (error) {
    await stores.table.markFailed(queued, errorText(error), new Date());
    throw error;
  }
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
