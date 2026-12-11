// The brief the model writes from: the facts of the game in plain text, the engine lines of each section, and the
// moves the text may name.
import { config } from "../config";
import { boardEnding } from "../chess/ending";
import { materialBalance } from "../chess/material";
import { lineToSan, moveLabel } from "../chess/san";
import type { GameEvals, PositionEval } from "../engine/types";
import type { GameFacts, SectionFacts } from "../facts/types";
import { plainMove } from "./move-mentions";
import { renderBrief } from "./render-brief";
import type { AllowedMoves, GameBrief, MoveRef, SectionContext } from "./types";

export function buildBrief(facts: GameFacts, evals: GameEvals): GameBrief {
  const contexts = facts.sections.map((section) => sectionContext(section, facts.moves, evals));
  const ending = boardEnding(facts.moves);
  return {
    gameId: facts.game.id,
    ending,
    text: renderBrief(facts, contexts, ending),
    sectionCount: facts.sections.length,
    allowed: allowedMoves(gameMoves(facts.moves), contexts),
  };
}

// `positions[ply - 1]` is the position the move was played in and `positions[ply]` the position it gave.
function sectionContext(section: SectionFacts, moves: string[], evals: GameEvals): SectionContext {
  const { ply, mover } = section.ply;
  return {
    best: showsPreferred(section) ? bestLine(evals.positions[ply - 1], ply) : [],
    reply: bestLine(evals.positions[ply], ply + 1),
    materialSettled: materialBalance(evals.positions[settledPly(ply, moves)]!.fen, mover === "white" ? "w" : "b"),
  };
}

// The ply after which the game's next move is no longer a capture. `moves[ply]` is the move after ply `ply`.
function settledPly(ply: number, moves: string[]): number {
  let settled = ply;
  while (moves[settled]?.includes("x")) settled += 1;
  return settled;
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

function allowedMoves(game: MoveRef[], contexts: SectionContext[]): AllowedMoves {
  const refs = [...game, ...contexts.flatMap((context) => [...context.best, ...context.reply])];
  return {
    labels: new Set(refs.map((ref) => moveLabel(ref.ply, plainMove(ref.san)))),
    sans: new Set(refs.map((ref) => plainMove(ref.san))),
    played: new Set(game.map((ref) => moveLabel(ref.ply, plainMove(ref.san)))),
  };
}
