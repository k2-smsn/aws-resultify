// Replays moves in standard notation from the start position, giving each move with its long form and the position
// after it. A move that is not legal throws, so a broken move list never reaches a game file.
import { Chess } from "chess.js";
import type { GameMove } from "@resultify-aws/shared";

export function replayMoves(sans: string[]): GameMove[] {
  const board = new Chess();
  return sans.map((san) => playOne(board, san));
}

function playOne(board: Chess, san: string): GameMove {
  const move = board.move(san);
  return { san: move.san, uci: `${move.from}${move.to}${move.promotion ?? ""}`, fen: board.fen() };
}
