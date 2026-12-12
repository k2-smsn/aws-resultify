// Finds every fact of one game from its moves, the engine evaluations and the opening: time control, moments,
// sections and the tier.
import type { ParsedGame } from "../chess/parse-game";
import type { GameEvals } from "../engine/types";
import type { Candidate } from "../planner/types";
import { assembleGame } from "./assemble-game";
import { buildSections } from "./build-sections";
import { describePlies, findMoments } from "./find-moments";
import { scoreGame } from "./score-game";
import { classifyTimeControl } from "./time-control";
import type { GameFacts, OpeningFacts } from "./types";

export interface FactsInput {
  candidate: Candidate;
  game: ParsedGame;
  evals: GameEvals;
  opening: OpeningFacts;
}

export function buildGameFacts(input: FactsInput): GameFacts {
  const { candidate, game, evals, opening } = input;
  const timeControl = classifyTimeControl({
    fideTc: candidate.fideTc,
    tag: candidate.timeControlTag,
    roundName: candidate.roundName,
    plies: game.plies,
  });
  const plies = describePlies(game, evals);
  const moments = findMoments(plies, timeControl, candidate.result);
  const sections = buildSections(plies, opening, moments);
  const score = scoreGame({
    moments,
    plyCount: plies.length,
    result: candidate.result,
    roundName: candidate.roundName,
    white: candidate.white,
    black: candidate.black,
  });
  return {
    game: assembleGame(candidate, { timeControl, tier: score.tier, sections, plies: game.plies }),
    moves: sanMoves(game),
    opening,
    sections,
    score,
  };
}

function sanMoves(game: ParsedGame): string[] {
  return game.plies.map((ply) => ply.san);
}
