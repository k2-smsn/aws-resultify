import { describe, expect, it } from "vitest";
import { scoreGame, type ScoreInput } from "../../../pipeline/src/facts/score-game";

const ELITE = { name: "a", rating: 2780 };

function input(overrides: Partial<ScoreInput>): ScoreInput {
  return { moments: [], plyCount: 80, result: "1/2-1/2", roundName: "Round 3", white: ELITE, black: ELITE, ...overrides };
}

describe("scoreGame", () => {
  it("makes a quiet draw grey", () => {
    expect(scoreGame(input({})).tier).toBe("grey");
  });

  it("cuts a short draw even in a final", () => {
    const score = scoreGame(input({ plyCount: 30, roundName: "Final", moments: [{ ply: 20, kinds: ["only-move"], importance: 0.6 }] }));
    expect(score.shortDraw).toBe(true);
    expect(score.tier).toBe("grey");
  });

  it("makes a long decisive final full of moments gold", () => {
    const moments = [
      { ply: 31, kinds: ["sacrifice" as const], importance: 0.5 },
      { ply: 44, kinds: ["turning-point" as const, "blunder" as const], importance: 1.1 },
      { ply: 60, kinds: ["only-move" as const], importance: 0.6 },
    ];
    const score = scoreGame(input({ moments, plyCount: 110, result: "1-0", roundName: "Final" }));
    expect(score.tier).toBe("gold");
    expect(score.total).toBeLessThanOrEqual(100);
  });
});
