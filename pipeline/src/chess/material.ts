// Counts material from a FEN with the usual piece values: pawn 1, knight and bishop 3, rook 5, queen 9.

const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

// The side's material minus the other side's.
export function materialBalance(fen: string, side: "w" | "b"): number {
  const board = fen.split(" ")[0] ?? "";
  let balance = 0;
  for (const char of board) balance += pieceValue(char, side);
  return balance;
}

// Uppercase letters are White's pieces. The king and the digits and slashes of the FEN count 0.
function pieceValue(char: string, side: "w" | "b"): number {
  const value = PIECE_VALUES[char.toLowerCase()] ?? 0;
  const owner = char === char.toUpperCase() ? "w" : "b";
  return owner === side ? value : -value;
}
