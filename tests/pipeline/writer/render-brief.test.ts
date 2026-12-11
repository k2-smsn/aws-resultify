import { describe, expect, it } from "vitest";
import { buildBrief } from "../../../pipeline/src/writer/build-brief";
import { EVALS, FACTS } from "./fixture";

// A move token is a move in SAN, with or without its number, such as `Nf3`, `25.Rd3`, `25...Rxd3` or `O-O`.
const MOVE = /^(\d+\.(\.\.)?)?([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?|O-O(-O)?)[+#]?$/;
const NUMBERED = /^\d+\.(\.\.)?\S/;

function moveTokens(line: string): string[] {
  return line.split(": ").slice(1).join(": ").split(" ").filter((token) => MOVE.test(token));
}

describe("renderBrief", () => {
  it("numbers every move of the game and of each engine line, Black's too", () => {
    const lines = buildBrief(FACTS, EVALS).text.split("\n");
    const moveLines = lines.filter((line) => /^(Moves|The engine)/.test(line));

    expect(moveLines.length).toBeGreaterThan(1);
    for (const line of moveLines) {
      const tokens = moveTokens(line);
      expect(tokens.length).toBeGreaterThan(0);
      for (const token of tokens) expect(token).toMatch(NUMBERED);
      expect(tokens.some((token) => token.includes("..."))).toBe(true);
    }
  });
});
