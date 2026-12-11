// Types shared by the writer: the brief the model reads, the text it gives back and the model it talks to.
import type { BoardEnding } from "../chess/ending";

// The text the model writes for one game. `sections` follows the order of the game's sections.
export interface WriterText {
  verdict: string;
  keywords: string[];
  sections: SectionText[];
}

export interface SectionText {
  title: string;
  body: string;
}

// A move as the reader sees it, such as `25.Rd3` or `25...Rxd3+`.
export interface MoveRef {
  ply: number;
  san: string;
  label: string;
}

// What the brief adds to one section beyond its facts. `best` is the line the engine preferred in the position before
// the move, empty when the move played was the best or nearly as good. `reply` is the engine's line after the move,
// empty in a finished position. `materialSettled` is the mover's material balance once the captures that follow the
// move in the game are over, because right after a capture the balance is often only halfway through an exchange.
export interface SectionContext {
  best: MoveRef[];
  reply: MoveRef[];
  materialSettled: number;
}

// The moves the text may name: every move of the game and every move of the engine lines in the brief. Labels and
// moves are kept without check signs, so `Rxd3` and `Rxd3+` count as the same move. `played` holds the labels of
// the game's own moves, so a move that is only in an engine line can be told apart.
export interface AllowedMoves {
  labels: Set<string>;
  sans: Set<string>;
  played: Set<string>;
}

export interface GameBrief {
  gameId: string;
  text: string;
  sectionCount: number;
  allowed: AllowedMoves;
  // How the game ended on the board. Undefined when the board does not show it.
  ending: BoardEnding | undefined;
}

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

// A language model that answers a conversation with JSON that follows the schema it is given. Bedrock in production,
// a fake in tests.
export interface TextModel {
  complete(system: string, messages: ChatMessage[], schema: object): Promise<string>;
}
