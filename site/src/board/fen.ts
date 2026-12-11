// Reads the piece placement of a FEN into the 64 squares of a board, from a8 to h1 row by row.
export type Piece = "K" | "Q" | "R" | "B" | "N" | "P" | "k" | "q" | "r" | "b" | "n" | "p";

export interface Square {
  name: string;
  piece: Piece | undefined;
}

const FILES = "abcdefgh";
const PIECES = new Set("KQRBNPkqrbnp");

export function boardOf(fen: string): Square[] {
  const rows = (fen.split(" ")[0] ?? "").split("/");
  if (rows.length !== 8) throw new Error(`Not a FEN board: ${fen}`);
  return rows.flatMap((row, index) => rowSquares(row, 8 - index));
}

function rowSquares(row: string, rank: number): Square[] {
  const pieces = [...row].flatMap(expandEmpty);
  if (pieces.length !== 8) throw new Error(`A FEN row must have 8 squares: ${row}`);
  return pieces.map((piece, file) => ({ name: `${FILES[file]}${rank}`, piece }));
}

function expandEmpty(char: string): (Piece | undefined)[] {
  if (PIECES.has(char)) return [char as Piece];
  const count = Number(char);
  if (!Number.isInteger(count) || count < 1 || count > 8) throw new Error(`Not a FEN character: ${char}`);
  return Array.from({ length: count }, () => undefined);
}

// The column and row of a square on a board drawn with White at the bottom, each from 0 to 7.
export function squarePosition(name: string): { x: number; y: number } {
  return { x: FILES.indexOf(name[0] ?? ""), y: 8 - Number(name[1]) };
}
