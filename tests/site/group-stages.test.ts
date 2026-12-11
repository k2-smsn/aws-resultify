import { describe, expect, it } from "vitest";
import type { GameSummary } from "@resultify-aws/shared";
import { groupByStage, stageGroupOf } from "../../site/src/content/group-stages";

function game(id: string, stage: string): GameSummary {
  return { id, stage } as GameSummary;
}

describe("site stage groups", () => {
  it("groups by the stage without its game number", () => {
    expect(stageGroupOf("Semifinal, Game 2")).toBe("Semifinal");
    expect(stageGroupOf("Round 5")).toBe("Round 5");
    expect(stageGroupOf("Game 12")).toBe("Game 12");
  });

  it("keeps the newest stage first and the games in their order", () => {
    const groups = groupByStage([
      game("a", "Final, Game 2"),
      game("b", "Final, Game 1"),
      game("c", "Semifinal, Game 2"),
      game("d", "Semifinal, Game 1"),
    ]);
    expect(groups.map((group) => [group.stage, group.games.map((g) => g.id)])).toEqual([
      ["Final", ["a", "b"]],
      ["Semifinal", ["c", "d"]],
    ]);
  });
});
