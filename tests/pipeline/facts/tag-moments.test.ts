import { describe, expect, it } from "vitest";
import { findMoments } from "../../../pipeline/src/facts/find-moments";
import { tagMoments } from "../../../pipeline/src/facts/tag-moments";
import type { MomentKind, PlyFacts } from "../../../pipeline/src/facts/types";

// A quiet game: every move keeps White's chance at one half, the material level and the clocks high.
function quietGame(count: number): PlyFacts[] {
  return Array.from({ length: count }, (_, index) => ply(index + 1, {}));
}

function ply(number: number, overrides: Partial<PlyFacts>): PlyFacts {
  return {
    ply: number,
    mover: number % 2 === 1 ? "white" : "black",
    san: "Nf3",
    uci: "g1f3",
    fenBefore: "",
    fenAfter: "",
    chanceBefore: 0.5,
    chanceAfter: 0.5,
    loss: 0,
    playedBest: true,
    bestSan: "Nf3",
    secondChance: 0.48,
    materialBefore: 0,
    materialAfter: 0,
    clockSeconds: 3600,
    ...overrides,
  };
}

// Sets White's chance after each ply, and each mover's chance before and after to match. A move that loses chance
// is not the best move.
function withWhiteChances(plies: PlyFacts[], whiteAfter: number[]): PlyFacts[] {
  return plies.map((facts, index) => {
    const white = whiteAfter[index]!;
    const whiteBefore = index === 0 ? 0.5 : whiteAfter[index - 1]!;
    const own = (value: number) => (facts.mover === "white" ? value : 1 - value);
    const chanceBefore = own(whiteBefore);
    const chanceAfter = own(white);
    const loss = Math.max(0, chanceBefore - chanceAfter);
    return { ...facts, chanceBefore, chanceAfter, loss, playedBest: loss === 0 };
  });
}

function kindsAt(plies: PlyFacts[], number: number, result: "1-0" | "0-1" | "1/2-1/2" = "1/2-1/2"): MomentKind[] {
  return tagMoments(plies, "classical", result).find((moment) => moment.ply === number)?.kinds ?? [];
}

describe("tagMoments", () => {
  it("finds nothing in a quiet game", () => {
    expect(tagMoments(quietGame(20), "classical", "1/2-1/2")).toEqual([]);
  });

  it("tells a blunder from a mistake by the chance lost", () => {
    const plies = quietGame(6);
    plies[2] = ply(3, { chanceAfter: 0.38, loss: 0.12, playedBest: false });
    plies[4] = ply(5, { chanceAfter: 0.3, loss: 0.2, playedBest: false });
    expect(kindsAt(plies, 3)).toEqual(["mistake"]);
    expect(kindsAt(plies, 5)).toEqual(["blunder"]);
  });

  it("finds an only move when the second line is far worse", () => {
    const plies = quietGame(6);
    plies[3] = ply(4, { secondChance: 0.2 });
    expect(kindsAt(plies, 4)).toEqual(["only-move"]);
  });

  it("does not call taking back a piece an only move", () => {
    const plies = quietGame(6);
    plies[2] = ply(3, { san: "Bxf6", uci: "g5f6" });
    plies[3] = ply(4, { san: "gxf6", uci: "g7f6", secondChance: 0.1 });
    expect(kindsAt(plies, 4)).toEqual([]);
  });

  it("finds a sacrifice that stays down material and keeps the chance", () => {
    const plies = quietGame(10);
    plies[2] = ply(3, { san: "Bxh7+", uci: "d3h7", materialBefore: 0, materialAfter: 1 });
    plies[3] = ply(4, { san: "Kxh7", uci: "g8h7" });
    plies[4] = ply(5, { materialBefore: -2, materialAfter: -2 });
    plies[6] = ply(7, { materialBefore: -2, materialAfter: -2 });
    expect(kindsAt(plies, 3)).toEqual(["sacrifice"]);
  });

  it("does not call losing a piece that was lost anyway a sacrifice", () => {
    const plies = quietGame(10);
    plies[2] = ply(3, { san: "hxg5", uci: "h6g5", materialBefore: 9, materialAfter: 12 });
    plies[3] = ply(4, { san: "Qxd1", uci: "d2d1" });
    plies[4] = ply(5, { materialBefore: 3, materialAfter: 3 });
    plies[6] = ply(7, { materialBefore: 3, materialAfter: 3 });
    expect(kindsAt(plies, 3)).toEqual([]);
  });

  it("does not call a trade taken back at once a sacrifice", () => {
    const plies = quietGame(10);
    plies[2] = ply(3, { materialBefore: 0, materialAfter: 3 });
    plies[4] = ply(5, { materialBefore: -3, materialAfter: 0 });
    expect(kindsAt(plies, 3)).toEqual([]);
  });

  it("finds the turning point of a won game at the move that left the even game", () => {
    const whiteAfter = [0.5, 0.5, 0.5, 0.55, 0.7, 0.72, 0.8, 0.85, 0.9, 0.95];
    const plies = withWhiteChances(quietGame(10), whiteAfter);
    expect(kindsAt(plies, 5, "1-0")).toContain("turning-point");
  });

  it("finds the turning point of a draw where the advantage slipped", () => {
    const whiteAfter = [0.5, 0.6, 0.8, 0.85, 0.5, 0.5, 0.5, 0.5];
    const plies = withWhiteChances(quietGame(8), whiteAfter);
    expect(kindsAt(plies, 5)).toEqual(["turning-point", "blunder"]);
  });

  it("tells time trouble once when a clock first falls low in an open game, and on every other moment", () => {
    const plies = quietGame(10).map((facts) => (facts.ply >= 5 ? { ...facts, clockSeconds: 100 } : facts));
    plies[8] = { ...plies[8]!, chanceAfter: 0.3, loss: 0.2, playedBest: false };
    expect(kindsAt(plies, 5)).toEqual(["time-trouble"]);
    expect(kindsAt(plies, 7)).toEqual([]);
    expect(kindsAt(plies, 9)).toEqual(["blunder", "time-trouble"]);
  });

  it("leaves out a clock falling low once the game is decided", () => {
    const plies = quietGame(6).map((facts) =>
      facts.ply >= 5 ? { ...facts, clockSeconds: 100, chanceBefore: 0.02, chanceAfter: 0.02 } : facts,
    );
    expect(kindsAt(plies, 5)).toEqual([]);
  });
});

describe("findMoments", () => {
  it("keeps only the strongest plain only moves of a long defence", () => {
    const plies = quietGame(30).map((facts) => (facts.ply > 10 ? { ...facts, secondChance: 0.5 - facts.ply / 100 } : facts));
    plies[25] = { ...plies[25]!, chanceAfter: 0.3, loss: 0.2, playedBest: false };
    const moments = findMoments(plies, "classical", "1/2-1/2");
    expect(moments.filter((moment) => moment.kinds.join() === "only-move").map((moment) => moment.ply)).toEqual([29, 30]);
    expect(moments.some((moment) => moment.kinds.includes("blunder"))).toBe(true);
  });
});
