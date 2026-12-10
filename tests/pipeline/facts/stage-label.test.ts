import { describe, expect, it } from "vitest";
import { readerStageLabel } from "../../../pipeline/src/facts/stage-label";

describe("readerStageLabel", () => {
  it.each([
    ["Game 12", "Game 12"],
    ["Round 5", "Round 5"],
    ["Semifinals | Game 2", "Semifinal, Game 2"],
    ["Quarter-finals Game 1", "Quarterfinal, Game 1"],
    ["Final", "Final"],
    ["Final | Tiebreaks", "Final, Tiebreak"],
    ["Round 4 Tiebreaks", "Round 4, Tiebreak"],
    ["Armageddon", "Armageddon"],
    ["Play-in", "Play-in"],
  ])("turns %s into %s", (roundName, label) => {
    expect(readerStageLabel(roundName)).toBe(label);
  });
});
