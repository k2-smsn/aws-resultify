import { describe, expect, it } from "vitest";
import { lineToSan, uciToSan } from "../../../pipeline/src/chess/san";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("lineToSan", () => {
  it("plays an engine line out in standard notation", () => {
    expect(lineToSan(START, ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5"])).toEqual(["e4", "e5", "Nf3", "Nc6", "Bb5"]);
  });

  it("stops at the first move that is not legal", () => {
    expect(lineToSan(START, ["e2e4", "e2e4", "g1f3"])).toEqual(["e4"]);
  });

  it("reads one move, or nothing for an illegal one", () => {
    expect(uciToSan(START, "g1f3")).toBe("Nf3");
    expect(uciToSan(START, "g1g3")).toBeUndefined();
  });
});
