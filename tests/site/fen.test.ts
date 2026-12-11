import { describe, expect, it } from "vitest";
import { boardOf, squarePosition } from "../../site/src/board/fen";

describe("site board", () => {
  it("reads the start position from a8 to h1", () => {
    const squares = boardOf("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    expect(squares).toHaveLength(64);
    expect(squares[0]).toEqual({ name: "a8", piece: "r" });
    expect(squares[63]).toEqual({ name: "h1", piece: "R" });
    expect(squares[27]).toEqual({ name: "d5", piece: undefined });
  });

  it("refuses a broken board", () => {
    expect(() => boardOf("8/8/8 w - - 0 1")).toThrow();
    expect(() => boardOf("9/8/8/8/8/8/8/8 w - - 0 1")).toThrow();
  });

  it("places White at the bottom", () => {
    expect(squarePosition("a8")).toEqual({ x: 0, y: 0 });
    expect(squarePosition("h1")).toEqual({ x: 7, y: 7 });
  });
});
