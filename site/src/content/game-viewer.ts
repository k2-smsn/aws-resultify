// What the board beside a game shows at each point of the game. A point is the number of moves played, from 0 for
// the start position to the last move. The board shows the position after those moves with the last move marked.
// When the next move is one the text tells, the board shows that move as its arrow over squares marked in sand, the
// way the text's own boards do, so the key moves stay marked while the reader steps through the game.
import type { GameMove, Section } from "@resultify-aws/shared";

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export interface ViewerFrame {
  fen: string;
  // The two squares of the last move played. Undefined at the start.
  last: [string, string] | undefined;
  // The section whose move comes next, with its number in the text. Undefined when the next move is not a key move.
  key: { section: Section; number: number } | undefined;
}

export function frameAt(moves: GameMove[], sections: Section[], played: number): ViewerFrame {
  const previous = moves[played - 1];
  return {
    fen: previous?.fen ?? START_FEN,
    last: previous ? squaresOf(previous.uci) : undefined,
    key: keyBefore(sections, played),
  };
}

// The point just before a section's move, where the board shows that move as its arrow.
export function pointOf(section: Section): number {
  return section.ply - 1;
}

// The point a click on a move goes to: just before it when it is a key move, so its arrow shows, otherwise just after it.
export function pointForMove(sections: Section[], ply: number): number {
  return sections.some((section) => section.ply === ply) ? ply - 1 : ply;
}

// The section the board is at: the last one whose point has been reached, or the first before any is reached.
export function sectionAt(sections: Section[], point: number): number {
  const reached = sections.filter((section) => pointOf(section) <= point).length;
  return Math.max(0, reached - 1);
}

export function clampPoint(point: number, moves: GameMove[]): number {
  return Math.min(Math.max(point, 0), moves.length);
}

// A move as it is written in a move list: `12.` before White's move, `12...` before Black's.
export function moveNumber(ply: number): string {
  const full = Math.ceil(ply / 2);
  return ply % 2 === 1 ? `${full}.` : `${full}...`;
}

function squaresOf(uci: string): [string, string] {
  return [uci.slice(0, 2), uci.slice(2, 4)];
}

function keyBefore(sections: Section[], played: number): ViewerFrame["key"] {
  const index = sections.findIndex((section) => section.ply === played + 1);
  const section = sections[index];
  return section ? { section, number: index + 1 } : undefined;
}
