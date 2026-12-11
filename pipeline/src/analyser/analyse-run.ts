// The local analysis run with text: analyses the new games of one round or one PGN file, records each in the table,
// prints its facts and text, then publishes them into `local-content/site/` as the publisher would. A game the table
// already has is skipped unless `again` is set. A game that fails is recorded and the run goes on with the next one.
import { engineSettings } from "../engine/settings";
import { newCandidates, queuedGameOf } from "../planner/new-candidates";
import type { Candidate } from "../planner/types";
import type { TextModel } from "../writer/types";
import { chooseCandidates, type CandidateOptions } from "./local-candidates";
import { printGame } from "./print-game";
import { processGame, type PipelineStores } from "./process-game";
import { publishLocal } from "./publish-local";

export interface AnalyseRunOptions extends CandidateOptions {
  again: boolean;
}

export async function analyseRun(options: AnalyseRunOptions, stores: PipelineStores, model: TextModel): Promise<void> {
  const found = await chooseCandidates(options);
  const candidates = await skipStored(found, stores, options.again);
  console.log(`${candidates.length} games to analyse, ${found.length - candidates.length} already stored.`);
  const doneIds = await analyseEach(candidates, stores, model);
  await publishLocal(doneIds, stores);
}

function skipStored(candidates: Candidate[], stores: PipelineStores, again: boolean): Promise<Candidate[]> {
  return again ? Promise.resolve(candidates) : newCandidates(candidates, stores.table);
}

async function analyseEach(candidates: Candidate[], stores: PipelineStores, model: TextModel): Promise<string[]> {
  const doneIds: string[] = [];
  for (const candidate of candidates) {
    if (await analyseOne(candidate, stores, model)) doneIds.push(candidate.gameId);
  }
  return doneIds;
}

// True when the game is done.
async function analyseOne(candidate: Candidate, stores: PipelineStores, model: TextModel): Promise<boolean> {
  console.log(`\nAnalysing ${candidate.white.name} - ${candidate.black.name} (${candidate.gameId}).`);
  const started = Date.now();
  await stores.table.queueGame(queuedGameOf(candidate), new Date());
  try {
    const { facts, game } = await processGame(candidate, engineSettings(), stores, model);
    console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)} s.`);
    printGame(facts, game);
    return true;
  } catch (error) {
    console.log(`Failed and recorded: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}
