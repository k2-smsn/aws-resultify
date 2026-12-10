// Tags every ply that matters with the kinds of moment it is. A ply can be several at once, such as a blunder made
// in time trouble that also turned the game.
import type { Result, TimeControl } from "@resultify-aws/shared";
import { config } from "../config";
import { sideChance } from "./chances";
import type { Moment, MomentKind, PlyFacts, Side } from "./types";

interface GameContext {
  turningPly: number | undefined;
  troubleSeconds: number;
  // The first ply at which each player's clock fell into time trouble.
  troubleStarts: Set<number>;
}

type Detector = (plies: PlyFacts[], index: number, context: GameContext) => boolean;

export function tagMoments(plies: PlyFacts[], timeControl: TimeControl, result: Result): Moment[] {
  const troubleSeconds = config.facts.timeTroubleSeconds[timeControl];
  const context: GameContext = {
    turningPly: findTurningPly(plies, result),
    troubleSeconds,
    troubleStarts: findTroubleStarts(plies, troubleSeconds),
  };
  return plies.map((ply, index) => momentAt(plies, index, context)).filter(hasKinds);
}

// Time trouble is checked last, because it is only told when the ply is a moment already or when a clock first
// falls low.
const DETECTORS: [MomentKind, Detector][] = [
  ["turning-point", (plies, index, context) => plies[index]!.ply === context.turningPly],
  ["blunder", (plies, index) => plies[index]!.loss >= config.facts.blunderLoss],
  ["mistake", (plies, index) => isMistake(plies[index]!)],
  ["only-move", (plies, index) => isOnlyMove(plies, index)],
  ["sacrifice", (plies, index) => isSacrifice(plies, index)],
];

function momentAt(plies: PlyFacts[], index: number, context: GameContext): Moment {
  const kinds = DETECTORS.filter(([, detect]) => detect(plies, index, context)).map(([kind]) => kind);
  if (isTimeTrouble(plies[index]!, kinds, context)) kinds.push("time-trouble");
  return { ply: plies[index]!.ply, kinds, importance: importanceOf(plies[index]!, kinds) };
}

function hasKinds(moment: Moment): boolean {
  return moment.kinds.length > 0;
}

function isMistake(ply: PlyFacts): boolean {
  return ply.loss >= config.facts.mistakeLoss && ply.loss < config.facts.blunderLoss;
}

// The best move kept the game and the second best did not. Taking back a piece just taken is left out, because it
// is forced in a way every reader sees.
function isOnlyMove(plies: PlyFacts[], index: number): boolean {
  const ply = plies[index]!;
  const { onlyMoveFloor, onlyMoveGap } = config.facts;
  if (!ply.playedBest || ply.secondChance === undefined || isRecapture(plies, index)) return false;
  return ply.chanceBefore >= onlyMoveFloor && ply.chanceBefore - ply.secondChance >= onlyMoveGap;
}

function isRecapture(plies: PlyFacts[], index: number): boolean {
  const ply = plies[index]!;
  const previous = plies[index - 1];
  return previous !== undefined && ply.san.includes("x") && previous.san.includes("x") && toSquare(ply) === toSquare(previous);
}

function toSquare(ply: PlyFacts): string {
  return ply.uci.slice(2, 4);
}

// The reply takes on the square the move went to, and the mover is still down material after each of their next two
// moves, yet the move kept the mover's chance. So a trade taken back at once is not a sacrifice, and neither is a
// piece lost elsewhere that was lost anyway. A side that has won already and gives material back is left out.
function isSacrifice(plies: PlyFacts[], index: number): boolean {
  const ply = plies[index]!;
  const { sacrificePoints, sacrificeMaxLoss, sacrificeFloor, decidedChance } = config.facts;
  const next = plies[index + 2];
  const later = plies[index + 4];
  if (!next || !isTakenOnArrival(ply, plies[index + 1]!) || ply.chanceBefore >= decidedChance) return false;
  const stillDown = (own: PlyFacts) => ply.materialBefore - own.materialAfter >= sacrificePoints;
  const kept = ply.loss <= sacrificeMaxLoss && ply.chanceAfter >= sacrificeFloor;
  return kept && stillDown(next) && (later === undefined || stillDown(later));
}

// A clock that first falls low is told only while the game is still open.
function isTakenOnArrival(ply: PlyFacts, reply: PlyFacts): boolean {
  return reply.san.includes("x") && toSquare(reply) === toSquare(ply);
}

function isTimeTrouble(ply: PlyFacts, kinds: MomentKind[], context: GameContext): boolean {
  const low = ply.clockSeconds !== undefined && ply.clockSeconds < context.troubleSeconds;
  return low && (kinds.length > 0 || (context.troubleStarts.has(ply.ply) && isOpen(ply.chanceBefore)));
}

function isOpen(chance: number): boolean {
  const { decidedChance } = config.facts;
  return chance > 1 - decidedChance && chance < decidedChance;
}

function importanceOf(ply: PlyFacts, kinds: MomentKind[]): number {
  const swing = Math.max(ply.loss, ply.playedBest && ply.secondChance !== undefined ? ply.chanceBefore - ply.secondChance : 0);
  return kinds.reduce((sum, kind) => sum + config.facts.momentWeights[kind], swing);
}

// In a decisive game, the first ply after the winner was last below `turningFrom`, if the winner then stayed at or
// above `turningHold` to the end. It is often the loser's mistake. In a draw, the ply after which neither side was clearly ahead again, if one side was before it.
function findTurningPly(plies: PlyFacts[], result: Result): number | undefined {
  const whiteAfter = plies.map((ply) => sideChance(ply.chanceAfter, ply.mover));
  return result === "1/2-1/2" ? findDrawTurn(plies, whiteAfter) : findWinTurn(plies, whiteAfter, winnerOf(result));
}

function winnerOf(result: Result): Side {
  return result === "1-0" ? "white" : "black";
}

function findWinTurn(plies: PlyFacts[], whiteAfter: number[], winner: Side): number | undefined {
  const { turningHold, turningFrom } = config.facts;
  const winnerChance = whiteAfter.map((value) => sideChance(value, winner));
  const start = firstOfLastRun(winnerChance, (chance) => chance >= turningHold);
  if (start === undefined) return undefined;
  const lastLow = winnerChance.slice(0, start).findLastIndex((chance) => chance < turningFrom);
  return lastLow === -1 ? undefined : plies[lastLow + 1]!.ply;
}

function findDrawTurn(plies: PlyFacts[], whiteAfter: number[]): number | undefined {
  const { turningHold } = config.facts;
  const level = (chance: number) => chance > 1 - turningHold && chance < turningHold;
  const start = firstOfLastRun(whiteAfter, level);
  if (start === undefined || start === 0) return undefined;
  return plies[start]!.ply;
}

// The index where the final run of values that pass the test begins. Undefined when the last value fails.
function firstOfLastRun(values: number[], test: (value: number) => boolean): number | undefined {
  if (values.length === 0 || !test(values.at(-1)!)) return undefined;
  let start = values.length - 1;
  while (start > 0 && test(values[start - 1]!)) start--;
  return start;
}

function findTroubleStarts(plies: PlyFacts[], troubleSeconds: number): Set<number> {
  const starts = new Set<number>();
  for (const side of ["white", "black"] as const) {
    const first = plies.find((ply) => ply.mover === side && ply.clockSeconds !== undefined && ply.clockSeconds < troubleSeconds);
    if (first) starts.add(first.ply);
  }
  return starts;
}
