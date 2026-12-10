import { describe, expect, it } from "vitest";
import { readSearch } from "../../../pipeline/src/engine/read-search";

const WHITE_TO_MOVE = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const BLACK_TO_MOVE = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";

// Real Stockfish 19 output for the position after 1. e4, trimmed to the last depths.
const AFTER_E4 = [
  "info depth 17 seldepth 22 multipv 1 score cp -25 nodes 400000 nps 1000000 time 400 pv e7e5 g1f3",
  "info depth 18 seldepth 24 multipv 1 score cp -20 upperbound nodes 500000 nps 1000000 time 500 pv c7c5",
  "info depth 18 seldepth 24 multipv 1 score cp -17 nodes 600000 nps 1000000 time 600 pv e7e5 g1f3 b8c6",
  "info depth 18 seldepth 23 multipv 2 score cp -31 nodes 600000 nps 1000000 time 600 pv c7c5 g1f3",
  "bestmove e7e5 ponder g1f3",
];

describe("readSearch", () => {
  it("keeps the deepest exact line of each MultiPV slot, best first", () => {
    const result = readSearch(BLACK_TO_MOVE, AFTER_E4);
    expect(result.depth).toBe(18);
    expect(result.lines.map((line) => line.pv[0])).toEqual(["e7e5", "c7c5"]);
  });

  it("turns scores to White's point of view when Black is to move", () => {
    const result = readSearch(BLACK_TO_MOVE, AFTER_E4);
    expect(result.lines.map((line) => line.cp)).toEqual([17, 31]);
  });

  it("keeps scores as they are when White is to move", () => {
    const result = readSearch(WHITE_TO_MOVE, ["info depth 10 multipv 1 score cp 22 pv e2e4", "bestmove e2e4"]);
    expect(result.lines).toEqual([{ cp: 22, pv: ["e2e4"] }]);
  });

  it("turns a mate for Black to move into a negative mate", () => {
    const result = readSearch(BLACK_TO_MOVE, ["info depth 30 multipv 1 score mate 2 pv d8h4", "bestmove d8h4"]);
    expect(result.lines[0]).toEqual({ mate: -2, pv: ["d8h4"] });
  });

  it("reads a checkmated position as mate 0 with no moves", () => {
    const mated = "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3";
    const result = readSearch(mated, ["info depth 0 score mate 0", "bestmove (none)"]);
    expect(result).toEqual({ fen: mated, depth: 0, lines: [{ mate: 0, pv: [] }] });
  });
});
