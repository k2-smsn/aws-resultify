// How a game ended on the board, read by replaying its moves from the start position.
import { Chess } from "chess.js";

export type BoardEnding = "checkmate" | "stalemate" | "threefold repetition" | "insufficient material" | "fifty-move rule";

// Undefined when the final position shows no ending, as after a resignation, a draw by agreement or a loss on time.
export function boardEnding(moves: string[]): BoardEnding | undefined {
  const board = replay(moves);
  if (board.isCheckmate()) return "checkmate";
  if (board.isStalemate()) return "stalemate";
  if (board.isThreefoldRepetition()) return "threefold repetition";
  if (board.isInsufficientMaterial()) return "insufficient material";
  if (board.isDrawByFiftyMoves()) return "fifty-move rule";
  return undefined;
}

function replay(moves: string[]): Chess {
  const board = new Chess();
  for (const san of moves) board.move(san);
  return board;
}
