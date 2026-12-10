// The facts the pipeline finds in a game with plain code. The writer turns them into text, and never adds a fact.
import type { Game, Section, Tier } from "@resultify-aws/shared";

export type Side = "white" | "black";

export type MomentKind = "blunder" | "mistake" | "turning-point" | "only-move" | "sacrifice" | "time-trouble";

// One ply and what the engine says about it. Every chance is the mover's, from 0 to 1.
export interface PlyFacts {
  // 1 for White's first move.
  ply: number;
  mover: Side;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  // The mover's chance with the best move, then after the move played.
  chanceBefore: number;
  chanceAfter: number;
  // How much of the mover's chance the move gave away. 0 when the move kept or raised it.
  loss: number;
  playedBest: boolean;
  // The engine's best move in the position before, in standard notation. Undefined in a finished position.
  bestSan: string | undefined;
  // The mover's chance with the engine's second best move. Undefined when the engine saw only one line.
  secondChance: number | undefined;
  // The mover's material minus the opponent's, in pawns, before and after the move.
  materialBefore: number;
  materialAfter: number;
  // The mover's clock after the move, in seconds.
  clockSeconds: number | undefined;
}

export interface Moment {
  ply: number;
  kinds: MomentKind[];
  // How much the moment matters, used to keep the strongest ones.
  importance: number;
}

export interface OpeningFacts {
  name: string | undefined;
  eco: string | undefined;
  // The plies the masters explorer confirmed as theory.
  bookPlies: number;
  // The first ply never seen in master games. Undefined when every ply asked about is theory, or when the explorer
  // could not answer.
  outOfBookPly: number | undefined;
}

export interface SectionFacts {
  kind: Section["kind"];
  tags: MomentKind[];
  ply: PlyFacts;
}

export interface ScoreParts {
  drama: number;
  decisive: number;
  stage: number;
  players: number;
  special: number;
  length: number;
}

export interface GameScore {
  parts: ScoreParts;
  shortDraw: boolean;
  // From 0 to 100.
  total: number;
  tier: Tier;
}

// Everything the writer needs for one game. `game` is complete apart from the text fields, which are empty.
export interface GameFacts {
  game: Game;
  // Every move of the game in standard notation, White's first move first.
  moves: string[];
  opening: OpeningFacts;
  sections: SectionFacts[];
  score: GameScore;
}
