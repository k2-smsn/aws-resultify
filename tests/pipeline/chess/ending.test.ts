import { describe, expect, it } from "vitest";
import { boardEnding } from "../../../pipeline/src/chess/ending";

describe("boardEnding", () => {
  it("sees a checkmate", () => {
    expect(boardEnding(["f3", "e5", "g4", "Qh4#"])).toBe("checkmate");
  });

  it("sees a threefold repetition", () => {
    expect(boardEnding(["Nf3", "Nf6", "Ng1", "Ng8", "Nf3", "Nf6", "Ng1", "Ng8"])).toBe("threefold repetition");
  });

  it("gives nothing when the board shows no ending", () => {
    expect(boardEnding(["e4", "e5", "Nf3"])).toBeUndefined();
  });
});
