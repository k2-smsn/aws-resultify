import { describe, expect, it } from "vitest";
import { sideChance, whiteChance } from "../../../pipeline/src/facts/chances";

const WHITE_TO_MOVE = "7k/8/8/8/8/8/8/K7 w - - 0 1";
const BLACK_TO_MOVE = "7k/8/8/8/8/8/8/K7 b - - 0 1";

describe("whiteChance", () => {
  it("gives an even game one half", () => {
    expect(whiteChance({ cp: 0, pv: [] }, WHITE_TO_MOVE)).toBe(0.5);
  });

  it("rises with White's advantage and mirrors for Black", () => {
    const up = whiteChance({ cp: 200, pv: [] }, WHITE_TO_MOVE);
    expect(up).toBeGreaterThan(0.6);
    expect(whiteChance({ cp: -200, pv: [] }, WHITE_TO_MOVE)).toBeCloseTo(1 - up);
  });

  it("clamps huge scores, so two lost positions read almost the same", () => {
    expect(whiteChance({ cp: -1000, pv: [] }, WHITE_TO_MOVE)).toBe(whiteChance({ cp: -9000, pv: [] }, WHITE_TO_MOVE));
  });

  it("counts a forced mate as a won game", () => {
    expect(whiteChance({ mate: 3, pv: [] }, WHITE_TO_MOVE)).toBe(1);
    expect(whiteChance({ mate: -3, pv: [] }, WHITE_TO_MOVE)).toBe(0);
  });

  it("reads mate 0 as the side to move being checkmated", () => {
    expect(whiteChance({ mate: 0, pv: [] }, BLACK_TO_MOVE)).toBe(1);
    expect(whiteChance({ mate: 0, pv: [] }, WHITE_TO_MOVE)).toBe(0);
  });

  it("treats a missing line as even", () => {
    expect(whiteChance(undefined, WHITE_TO_MOVE)).toBe(0.5);
  });
});

describe("sideChance", () => {
  it("turns White's chance into Black's", () => {
    expect(sideChance(0.8, "black")).toBeCloseTo(0.2);
    expect(sideChance(0.8, "white")).toBe(0.8);
  });
});
