// Types shared by the writer: the brief the model reads, the text it gives back and the model it talks to.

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

// The engine lines shown for one section. `best` is the line the engine preferred in the position before the move,
// empty when the move played was the best or nearly as good. `reply` is the engine's line after the move, empty at
// the end of the game.
export interface SectionLines {
  best: MoveRef[];
  reply: MoveRef[];
}

// The moves the text may name: every move of the game and every move of the engine lines in the brief. Labels and
// moves are kept without check signs, so `Rxd3` and `Rxd3+` count as the same move.
export interface AllowedMoves {
  labels: Set<string>;
  sans: Set<string>;
}

export interface GameBrief {
  gameId: string;
  text: string;
  sectionCount: number;
  allowed: AllowedMoves;
}

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

// A language model that answers a conversation with JSON that follows `WRITER_SCHEMA`. Bedrock in production, a
// fake in tests.
export interface TextModel {
  complete(system: string, messages: ChatMessage[]): Promise<string>;
}
