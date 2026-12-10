// The `--no-ai` local run: analyses the games of one round or one PGN file up to the facts, writes the facts-only
// game files and prints each game's tier, opening and moments, so the facts can be checked by eye.
import { moveLabel } from "../chess/san";
import { engineSettings } from "../engine/settings";
import type { GameFacts, SectionFacts } from "../facts/types";
import type { Candidate } from "../planner/types";
import { analyseGame, type AnalyserStores } from "./analyse-game";
import { fileCandidates, roundCandidates } from "./local-candidates";

export interface FactsRunOptions {
  round: string | undefined;
  pgn: string | undefined;
  gameNumber: number;
}

export async function factsRun(options: FactsRunOptions, stores: AnalyserStores): Promise<void> {
  const candidates = await chooseCandidates(options);
  console.log(`${candidates.length} games to analyse.`);
  for (const candidate of candidates) printFacts(await analyseOne(candidate, stores));
}

function chooseCandidates(options: FactsRunOptions): Promise<Candidate[]> {
  if (options.round) return roundCandidates(options.round);
  if (options.pgn) return fileCandidates(options.pgn, options.gameNumber);
  throw new Error("--no-ai needs --round <id> or --pgn <file>.");
}

async function analyseOne(candidate: Candidate, stores: AnalyserStores): Promise<GameFacts> {
  console.log(`\nAnalysing ${candidate.white.name} - ${candidate.black.name} (${candidate.gameId}).`);
  const started = Date.now();
  const facts = await analyseGame(candidate, engineSettings(), stores);
  console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)} s.`);
  return facts;
}

function printFacts(facts: GameFacts): void {
  const { game, score, opening } = facts;
  const parts = Object.entries(score.parts).map(([name, value]) => `${name} ${Math.round(value)}`).join(", ");
  console.log(
    [
      `  ${game.tier.toUpperCase()} ${score.total}${score.shortDraw ? " (short draw)" : ""}  ${game.result}  ${game.white.name} - ${game.black.name}`,
      `  ${game.eventName} | ${game.stage} | ${game.timeControl} | ${game.readMinutes} min read`,
      `  score: ${parts}`,
      `  opening: ${opening.eco ?? "?"} ${opening.name ?? "unnamed"}, ${opening.bookPlies} plies of theory${opening.outOfBookPly ? `, out of book at ply ${opening.outOfBookPly}` : ""}`,
      ...facts.sections.map(sectionLine),
    ].join("\n"),
  );
}

function sectionLine(section: SectionFacts): string {
  const { ply } = section;
  const chances = `${percent(ply.chanceBefore)} to ${percent(ply.chanceAfter)}`;
  const best = ply.playedBest || !ply.bestSan ? "" : `, best ${ply.bestSan}`;
  const clock = ply.clockSeconds === undefined ? "" : `, clock ${Math.floor(ply.clockSeconds / 60)}:${String(Math.floor(ply.clockSeconds % 60)).padStart(2, "0")}`;
  const tags = section.tags.length ? ` [${section.tags.join(", ")}]` : "";
  return `    ${section.kind.padEnd(8)} ${moveLabel(ply.ply, ply.san).padEnd(12)} ${ply.mover} ${chances}${best}${clock}${tags}`;
}

function percent(chance: number): string {
  return `${Math.round(chance * 100)}%`;
}
