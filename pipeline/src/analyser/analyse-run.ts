// The local analysis run: analyses the games of one round or one PGN file, writes the game files and prints each
// game's facts and text, so both can be checked by eye. Without a model it stops at the facts.
import { engineSettings } from "../engine/settings";
import type { Candidate } from "../planner/types";
import type { TextModel } from "../writer/types";
import { analyseGame, type AnalyserStores } from "./analyse-game";
import { fileCandidates, roundCandidates } from "./local-candidates";
import { printGame } from "./print-game";

export interface AnalyseRunOptions {
  round: string | undefined;
  pgn: string | undefined;
  gameNumber: number;
}

export async function analyseRun(options: AnalyseRunOptions, stores: AnalyserStores, model: TextModel | undefined): Promise<void> {
  const candidates = await chooseCandidates(options);
  console.log(`${candidates.length} games to analyse${model ? "" : ", facts only"}.`);
  for (const candidate of candidates) await analyseOne(candidate, stores, model);
}

function chooseCandidates(options: AnalyseRunOptions): Promise<Candidate[]> {
  if (options.round) return roundCandidates(options.round);
  if (options.pgn) return fileCandidates(options.pgn, options.gameNumber);
  throw new Error("Pass --round <id> or --pgn <file>.");
}

async function analyseOne(candidate: Candidate, stores: AnalyserStores, model: TextModel | undefined): Promise<void> {
  console.log(`\nAnalysing ${candidate.white.name} - ${candidate.black.name} (${candidate.gameId}).`);
  const started = Date.now();
  const { facts, game } = await analyseGame(candidate, engineSettings(), stores, model);
  console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)} s.`);
  printGame(facts, game);
}
