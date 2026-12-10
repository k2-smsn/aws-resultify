// The brief the model writes from: the facts of the game in plain text, the engine lines of each section, and the
// moves the text may name.
import { config } from "../config";
import { lineToSan, moveLabel } from "../chess/san";
import type { GameEvals, PositionEval } from "../engine/types";
import type { GameFacts, SectionFacts } from "../facts/types";
import { plainMove } from "./move-mentions";
import { renderBrief } from "./render-brief";
import type { AllowedMoves, GameBrief, MoveRef, SectionLines } from "./types";

export function buildBrief(facts: GameFacts, evals: GameEvals): GameBrief {
  const lines = facts.sections.map((section) => sectionLines(section, evals));
  return {
    gameId: facts.game.id,
    text: renderBrief(facts, lines),
    sectionCount: facts.sections.length,
    allowed: allowedMoves(gameMoves(facts.moves), lines),
  };
}

// `positions[ply - 1]` is the position the move was played in, `positions[ply]` the position it gave.
function sectionLines(section: SectionFacts, evals: GameEvals): SectionLines {
  const { ply } = section.ply;
  return {
    best: showsPreferred(section) ? bestLine(evals.positions[ply - 1], ply) : [],
    reply: bestLine(evals.positions[ply], ply + 1),
  };
}

function showsPreferred(section: SectionFacts): boolean {
  return !section.ply.playedBest && section.ply.loss >= config.writer.preferredMinLoss;
}

function bestLine(position: PositionEval | undefined, firstPly: number): MoveRef[] {
  const pv = position?.lines[0]?.pv ?? [];
  if (!position || pv.length === 0) return [];
  return lineToSan(position.fen, pv.slice(0, config.writer.linePlies)).map((san, index) => moveRef(firstPly + index, san));
}

function gameMoves(moves: string[]): MoveRef[] {
  return moves.map((san, index) => moveRef(index + 1, san));
}

function moveRef(ply: number, san: string): MoveRef {
  return { ply, san, label: moveLabel(ply, san) };
}

function allowedMoves(game: MoveRef[], lines: SectionLines[]): AllowedMoves {
  const refs = [...game, ...lines.flatMap((line) => [...line.best, ...line.reply])];
  return {
    labels: new Set(refs.map((ref) => moveLabel(ref.ply, plainMove(ref.san)))),
    sans: new Set(refs.map((ref) => plainMove(ref.san))),
  };
}
