// What the engine says about one ply, from the mover's point of view.
import { materialBalance } from "../chess/material";
import type { Ply } from "../chess/parse-game";
import { uciToSan } from "../chess/san";
import type { PositionEval } from "../engine/types";
import { sideChance, sideToMove, whiteChance } from "./chances";
import type { PlyFacts, Side } from "./types";

// `before` is the position the move was played in, `after` the position it gave.
export function describePly(ply: Ply, plyNumber: number, before: PositionEval, after: PositionEval): PlyFacts {
  const mover = sideToMove(before.fen);
  const chanceBefore = moverChance(before, 0, mover);
  const chanceAfter = moverChance(after, 0, mover);
  return {
    ply: plyNumber,
    mover,
    san: ply.san,
    uci: ply.uci,
    fenBefore: before.fen,
    fenAfter: after.fen,
    chanceBefore,
    chanceAfter,
    loss: lossOf(chanceBefore, chanceAfter),
    playedBest: playedBest(before, ply.uci),
    bestSan: bestSan(before),
    secondChance: before.lines[1] ? moverChance(before, 1, mover) : undefined,
    materialBefore: materialBalance(before.fen, colorOf(mover)),
    materialAfter: materialBalance(after.fen, colorOf(mover)),
    clockSeconds: ply.clockSeconds,
  };
}

function colorOf(side: Side): "w" | "b" {
  return side === "white" ? "w" : "b";
}

function moverChance(position: PositionEval, lineIndex: number, mover: Side): number {
  return sideChance(whiteChance(position.lines[lineIndex], position.fen), mover);
}

function lossOf(chanceBefore: number, chanceAfter: number): number {
  return Math.max(0, chanceBefore - chanceAfter);
}

function playedBest(before: PositionEval, uci: string): boolean {
  return before.lines[0]?.pv[0] === uci;
}

function bestSan(before: PositionEval): string | undefined {
  const best = before.lines[0]?.pv[0];
  return best === undefined ? undefined : uciToSan(before.fen, best);
}
