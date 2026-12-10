// The moments of a game worth a section: every ply that matters is tagged, repeats of plain only moves are dropped,
// then the strongest are kept in game order.
import type { Result, TimeControl } from "@resultify-aws/shared";
import { config } from "../config";
import type { GameEvals } from "../engine/types";
import type { ParsedGame } from "../chess/parse-game";
import { describePly } from "./describe-ply";
import { tagMoments } from "./tag-moments";
import type { Moment, PlyFacts } from "./types";

export function describePlies(game: ParsedGame, evals: GameEvals): PlyFacts[] {
  return game.plies.map((ply, index) => describePly(ply, index + 1, evals.positions[index]!, evals.positions[index + 1]!));
}

export function findMoments(plies: PlyFacts[], timeControl: TimeControl, result: Result): Moment[] {
  const tagged = tagMoments(plies, timeControl, result);
  const limited = limitPlainOnlyMoves(tagged, config.facts.maxPlainOnlyMoves);
  return keepStrongest(limited, config.facts.maxMoments);
}

function limitPlainOnlyMoves(moments: Moment[], count: number): Moment[] {
  const plain = moments.filter(isPlainOnlyMove);
  const kept = new Set(keepStrongest(plain, count));
  return moments.filter((moment) => !isPlainOnlyMove(moment) || kept.has(moment));
}

function isPlainOnlyMove(moment: Moment): boolean {
  return moment.kinds.length === 1 && moment.kinds[0] === "only-move";
}

function keepStrongest(moments: Moment[], count: number): Moment[] {
  return [...moments]
    .sort((a, b) => b.importance - a.importance)
    .slice(0, count)
    .sort((a, b) => a.ply - b.ply);
}
