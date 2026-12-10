// Turns engine moves into the notation a reader knows.
import { Chess } from "chess.js";

// The move in standard notation, such as `Nf3`. Undefined when the move is not legal in the position.
export function uciToSan(fen: string, uci: string): string | undefined {
  return lineToSan(fen, [uci])[0];
}

// A move with its number, such as `25.Rd3` for White or `25...Rxd3+` for Black. Ply 1 is White's first move.
export function moveLabel(ply: number, san: string): string {
  const number = Math.ceil(ply / 2);
  return `${number}${ply % 2 === 1 ? "." : "..."}${san}`;
}

// An engine line in standard notation, played out from the position. It stops at the first move that is not legal.
export function lineToSan(fen: string, uciMoves: string[]): string[] {
  const board = new Chess(fen);
  const sans: string[] = [];
  for (const uci of uciMoves) {
    const san = playUci(board, uci);
    if (san === undefined) break;
    sans.push(san);
  }
  return sans;
}

function playUci(board: Chess, uci: string): string | undefined {
  try {
    const promotion = uci[4];
    return board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), ...(promotion ? { promotion } : {}) }).san;
  } catch {
    return undefined;
  }
}
