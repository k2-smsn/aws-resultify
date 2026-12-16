import { describe, expect, it } from "vitest";
import type { Ply } from "../../../pipeline/src/chess/parse-game";
import { classifyTimeControl } from "../../../pipeline/src/facts/time-control";

function plies(...clocks: number[]): Ply[] {
  return clocks.map((clockSeconds) => ({ san: "e4", uci: "e2e4", fen: "", clockSeconds }));
}

function classify(tag: string | undefined, fideTc?: string, roundName = "Round 1", moves: Ply[] = []) {
  return classifyTimeControl({ fideTc, tag, roundName, plies: moves });
}

describe("classifyTimeControl", () => {
  it("trusts the FIDE category of the tour first", () => {
    expect(classify("15+10", "standard")).toBe("classical");
    expect(classify(undefined, "rapid")).toBe("rapid");
    expect(classify(undefined, "blitz")).toBe("blitz");
  });

  it.each([
    ["5400+30", "classical"],
    ["40/5400+30:1800+30", "classical"],
    ["120'/40m + 30'/end, 30/move from move 41", "classical"],
    ["15+10", "rapid"],
    ["900+10", "rapid"],
    ["3+2", "blitz"],
    ["180+2", "blitz"],
  ])("reads the tag %s as %s", (tag, expected) => {
    expect(classify(tag)).toBe(expected);
  });

  it("prefers the first clocks to the base time of the tag", () => {
    expect(classify("180+2", undefined, "Round 1", plies(7198, 7195))).toBe("classical");
  });

  it("lets the first clocks overrule a category that is too slow", () => {
    expect(classify("600", "standard", "Round 1", plies(598, 598))).toBe("blitz");
    expect(classify("900+10", "standard", "Round 1", plies(898, 899))).toBe("rapid");
  });

  it("keeps the category when the clocks show a slower game", () => {
    expect(classify(undefined, "rapid", "Round 1", plies(7198, 7195))).toBe("rapid");
    expect(classify("5400+30", "standard", "Round 1", plies(5428, 5425))).toBe("classical");
  });

  it("finds armageddon in the round name", () => {
    expect(classify("5+3", "blitz", "Final | Armageddon")).toBe("armageddon");
  });

  it("calls a game with no hint classical", () => {
    expect(classify(undefined)).toBe("classical");
  });
});
