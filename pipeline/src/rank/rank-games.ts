// Orders candidate games by event weight, then stage, then the strength of the players.
import type { Player } from "@resultify-aws/shared";
import { config } from "../config";
import type { Candidate, RankedCandidate } from "../planner/types";
import { stageOf } from "./stage";

export function rankGames(candidates: Candidate[]): RankedCandidate[] {
  return candidates.map(scoreGame).sort(compareRanked);
}

function scoreGame(candidate: Candidate): RankedCandidate {
  return {
    ...candidate,
    stage: stageOf(candidate.roundName),
    playerScore: playerScore(candidate.white, candidate.black),
  };
}

// The average rating above the floor, plus a bonus when both players are at the very top. A missing rating counts
// as 0, so unrated games sink.
export function playerScore(white: Player, black: Player): number {
  const { ratingFloor, bothPlayersBonusRating, bothPlayersBonus } = config.rank;
  const whiteRating = white.rating ?? 0;
  const blackRating = black.rating ?? 0;
  const aboveFloor = Math.max(0, (whiteRating + blackRating) / 2 - ratingFloor);
  const bothTop = whiteRating >= bothPlayersBonusRating && blackRating >= bothPlayersBonusRating;
  return aboveFloor + (bothTop ? bothPlayersBonus : 0);
}

function compareRanked(a: RankedCandidate, b: RankedCandidate): number {
  return b.eventWeight - a.eventWeight || b.stage.weight - a.stage.weight || b.playerScore - a.playerScore;
}
