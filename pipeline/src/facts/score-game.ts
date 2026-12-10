// The must-read score of a game, from 0 to 100, and the tier it gives. The score adds parts for drama, a decisive
// result, the stage, the players, a sacrifice or an only move, and a long fight. A short draw keeps only a fraction.
import type { Player, Result, Tier } from "@resultify-aws/shared";
import { config } from "../config";
import { playerScore } from "../rank/rank-games";
import { stageOf } from "../rank/stage";
import type { GameScore, Moment, ScoreParts } from "./types";

export interface ScoreInput {
  moments: Moment[];
  plyCount: number;
  result: Result;
  roundName: string;
  white: Player;
  black: Player;
}

export function scoreGame(input: ScoreInput): GameScore {
  const parts = scoreParts(input);
  const shortDraw = isShortDraw(input.result, input.plyCount);
  const total = totalOf(parts, shortDraw);
  return { parts, shortDraw, total, tier: tierOf(total) };
}

function scoreParts(input: ScoreInput): ScoreParts {
  return {
    drama: dramaPart(input.moments),
    decisive: input.result === "1/2-1/2" ? 0 : config.facts.score.decisive,
    stage: stagePart(input.roundName),
    players: playersPart(input.white, input.black),
    special: specialPart(input.moments),
    length: input.plyCount >= config.facts.score.longGamePlies ? config.facts.score.longGame : 0,
  };
}

function dramaPart(moments: Moment[]): number {
  const { dramaPerImportance, dramaCap } = config.facts.score;
  const importance = moments.reduce((sum, moment) => sum + moment.importance, 0);
  return Math.min(dramaCap, importance * dramaPerImportance);
}

function stagePart(roundName: string): number {
  const heaviest = Math.max(...Object.values(config.rank.stageWeights));
  return (stageOf(roundName).weight / heaviest) * config.facts.score.stageCap;
}

function playersPart(white: Player, black: Player): number {
  const { playersFull, playersCap } = config.facts.score;
  return Math.min(1, playerScore(white, black) / playersFull) * playersCap;
}

function specialPart(moments: Moment[]): number {
  const has = (kind: Moment["kinds"][number]) => moments.some((moment) => moment.kinds.includes(kind));
  return (has("sacrifice") ? config.facts.score.sacrifice : 0) + (has("only-move") ? config.facts.score.onlyMove : 0);
}

function isShortDraw(result: Result, plyCount: number): boolean {
  return result === "1/2-1/2" && plyCount < config.facts.shortDrawPlies;
}

function totalOf(parts: ScoreParts, shortDraw: boolean): number {
  const sum = Object.values(parts).reduce((total, part) => total + part, 0);
  return Math.round(Math.min(100, shortDraw ? sum * config.facts.shortDrawFactor : sum));
}

function tierOf(total: number): Tier {
  const { blue, green, gold } = config.facts.tierFloors;
  if (total >= gold) return "gold";
  if (total >= green) return "green";
  return total >= blue ? "blue" : "grey";
}
