// Turns engine moves into the notation a reader knows.
import { Chess } from "chess.js";

// The move in standard notation, such as `Nf3`. Undefined when the move is not legal in the position.
export function uciToSan(fen: string, uci: string): string | undefined {
  try {
    const board = new Chess(fen);
    const promotion = uci[4];
    return board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), ...(promotion ? { promotion } : {}) }).san;
  } catch {
    return undefined;
  }
}

// A move with its number, such as `25.Rd3` for White or `25...Rxd3+` for Black. Ply 1 is White's first move.
export function moveLabel(ply: number, san: string): string {
  const number = Math.ceil(ply / 2);
  return `${number}${ply % 2 === 1 ? "." : "..."}${san}`;
}
