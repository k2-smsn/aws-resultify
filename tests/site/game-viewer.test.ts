import { describe, expect, it } from "vitest";
import type { GameMove, Section } from "../../shared/src/index";
import { frameAt, moveNumber, pointForMove, sectionAt, START_FEN } from "../../site/src/content/game-viewer";

const moves: GameMove[] = [
  { san: "e4", uci: "e2e4", fen: "after-1" },
  { san: "e5", uci: "e7e5", fen: "after-2" },
  { san: "Nf3", uci: "g1f3", fen: "after-3" },
];

const sections: Section[] = [
  { kind: "moment", title: "The knight comes out", body: "Text.", ply: 3, fen: "after-2", move: "Nf3", arrow: ["g1", "f3"] },
];

describe("frameAt", () => {
  it("starts from the start position with nothing marked", () => {
    expect(frameAt(moves, sections, 0)).toEqual({ fen: START_FEN, last: undefined, key: undefined });
  });

  it("marks the last move, and the key move that comes next", () => {
    const frame = frameAt(moves, sections, 2);

    expect(frame.fen).toBe("after-2");
    expect(frame.last).toEqual(["e7", "e5"]);
    expect(frame.key?.number).toBe(1);
    expect(frame.key?.section.move).toBe("Nf3");
  });
});

describe("pointForMove", () => {
  it("stops before a key move so its arrow shows, and after any other move", () => {
    expect(pointForMove(sections, 3)).toBe(2);
    expect(pointForMove(sections, 2)).toBe(2);
  });
});

describe("moveNumber", () => {
  it("numbers White's and Black's moves", () => {
    expect(moveNumber(1)).toBe("1.");
    expect(moveNumber(4)).toBe("2...");
  });
});

describe("sectionAt", () => {
  it("is the last section reached, or the first before any", () => {
    expect(sectionAt(sections, 0)).toBe(0);
    expect(sectionAt(sections, 2)).toBe(0);
    expect(sectionAt([...sections, { ...sections[0]!, ply: 10 }], 9)).toBe(1);
  });
});
