// The facts-only local run: analyses the games of one round or one PGN file without the writer and prints each
// game's facts, so they can be checked by eye. It writes the facts and a facts-only game file, but never touches the
// table or the listings, so a game without text is never published.
import { engineSettings } from "../engine/settings";
import type { Candidate } from "../planner/types";
import { analyseGame, type AnalyserStores } from "./analyse-game";
import { chooseCandidates, type CandidateOptions } from "./local-candidates";
import { printGame } from "./print-game";

export async function factsRun(options: CandidateOptions, stores: AnalyserStores): Promise<void> {
  const candidates = await chooseCandidates(options);
  console.log(`${candidates.length} games to analyse, facts only.`);
  for (const candidate of candidates) await analyseOne(candidate, stores);
}

async function analyseOne(candidate: Candidate, stores: AnalyserStores): Promise<void> {
  console.log(`\nAnalysing ${candidate.white.name} - ${candidate.black.name} (${candidate.gameId}).`);
  const started = Date.now();
  const { facts, game } = await analyseGame(candidate, engineSettings(), stores, undefined);
  console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)} s.`);
  printGame(facts, game);
}
