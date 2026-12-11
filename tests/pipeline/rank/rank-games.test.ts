import { describe, expect, it } from "vitest";
import type { Candidate } from "../../../pipeline/src/planner/types";
import { playerScore, rankGames } from "../../../pipeline/src/rank/rank-games";
import { stageOf } from "../../../pipeline/src/rank/stage";

describe("stageOf", () => {
  it.each([
    ["Final", "final"],
    ["Finals and third-place match", "final"],
    ["Final | Tiebreaks", "final"],
    ["Semifinals", "semifinal"],
    ["Semi-final Game 2", "semifinal"],
    ["Quarterfinals", "quarterfinal"],
    ["Round 4 Tiebreaks", "tiebreak"],
    ["Armageddon", "tiebreak"],
    ["Round 5", "other"],
    ["Game 12", "other"],
  ])("reads %s as %s", (roundName, kind) => {
    expect(stageOf(roundName).kind).toBe(kind);
  });
});

describe("playerScore", () => {
  it("counts the average rating above 2650", () => {
    expect(playerScore({ name: "a", rating: 2700 }, { name: "b", rating: 2660 })).toBe(30);
  });

  it("adds a bonus when both players are 2750 or higher", () => {
    expect(playerScore({ name: "a", rating: 2750 }, { name: "b", rating: 2790 })).toBe(120 + 50);
  });

  it("gives 0 below the floor and for a missing rating", () => {
    expect(playerScore({ name: "a", rating: 2600 }, { name: "b" })).toBe(0);
  });
});

function candidate(gameId: string, eventWeight: number, roundName: string, rating: number): Candidate {
  return {
    gameId,
    tourId: "t",
    tourName: "Tour",
    tourUrl: "",
    roundId: "r",
    roundName,
    date: "2026-12-01",
    white: { name: "White", rating },
    black: { name: "Black", rating },
    result: "1-0",
    timeControlTag: undefined,
    fideTc: undefined,
    lichessUrl: `https://lichess.org/broadcast/x/y/r/${gameId}`,
    eventWeight,
    pgn: "",
  };
}

describe("rankGames", () => {
  it("orders by event weight, then stage, then players", () => {
    const ranked = rankGames([
      candidate("strongPlayers", 60, "Round 1", 2800),
      candidate("final", 60, "Final", 2650),
      candidate("worldChampionship", 100, "Game 3", 2600),
      candidate("semifinal", 60, "Semifinals", 2780),
    ]);
    expect(ranked.map((game) => game.gameId)).toEqual(["worldChampionship", "final", "semifinal", "strongPlayers"]);
  });
});
