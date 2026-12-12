import { describe, expect, it } from "vitest";
import { replayMoves } from "../../../pipeline/src/chess/replay-moves";

describe("replayMoves", () => {
  it("gives each move its long form and the position after it", () => {
    const moves = replayMoves(["e4", "e5", "Nf3"]);

    expect(moves.map((move) => move.uci)).toEqual(["e2e4", "e7e5", "g1f3"]);
    expect(moves[2]?.fen).toBe("rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2");
  });

  it("throws on an illegal move", () => {
    expect(() => replayMoves(["e5"])).toThrow();
  });
});
