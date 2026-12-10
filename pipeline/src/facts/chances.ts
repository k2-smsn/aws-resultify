// Winning chances from engine lines. Centipawns are clamped before the curve, and a forced mate counts as a won game,
// so a swing between two lost positions changes the chance very little.
import { config } from "../config";
import type { EngineLine } from "../engine/types";
import type { Side } from "./types";

// White's chance from 0 to 1. A missing line, as in a stalemate, counts as even.
export function whiteChance(line: EngineLine | undefined, fen: string): number {
  if (!line) return 0.5;
  if (line.mate !== undefined) return mateChance(line.mate, fen);
  return cpChance(line.cp ?? 0);
}

export function sideChance(whiteValue: number, side: Side): number {
  return side === "white" ? whiteValue : 1 - whiteValue;
}

// The side to move in a FEN.
export function sideToMove(fen: string): Side {
  return fen.split(" ")[1] === "b" ? "black" : "white";
}

function cpChance(cp: number): number {
  const { chanceSlope, cpClamp } = config.facts;
  const clamped = Math.max(-cpClamp, Math.min(cpClamp, cp));
  return 1 / (1 + Math.exp(-chanceSlope * clamped));
}

// A mate of 0 means the side to move is already checkmated.
function mateChance(mate: number, fen: string): number {
  if (mate === 0) return sideToMove(fen) === "white" ? 0 : 1;
  return mate > 0 ? 1 : 0;
}
