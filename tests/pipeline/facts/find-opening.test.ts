import { afterEach, describe, expect, it, vi } from "vitest";
import type { Ply } from "../../../pipeline/src/chess/parse-game";
import { findOpening } from "../../../pipeline/src/facts/find-opening";
import { getMastersPosition } from "../../../pipeline/src/lichess/explorer";

vi.mock("../../../pipeline/src/lichess/explorer", () => ({ getMastersPosition: vi.fn() }));

const explorer = vi.mocked(getMastersPosition);
const PLIES: Ply[] = Array.from({ length: 30 }, (_, index) => ({ san: "x", uci: `m${index + 1}`, fen: "" }));

// The masters know the first `depth` plies, and name the position after ply 3.
function mastersKnow(depth: number): void {
  explorer.mockImplementation(async (ucis) => ({
    white: ucis.length <= depth ? 5 : 0,
    draws: 0,
    black: 0,
    opening: ucis.length === 3 ? { eco: "B22", name: "Sicilian Defense: Alapin Variation" } : null,
  }));
}

afterEach(() => {
  explorer.mockReset();
  vi.restoreAllMocks();
});

describe("findOpening", () => {
  it("finds the first ply out of theory with a handful of requests", async () => {
    mastersKnow(17);
    const opening = await findOpening({}, PLIES);
    expect(opening).toMatchObject({ bookPlies: 17, outOfBookPly: 18 });
    expect(explorer.mock.calls.length).toBeLessThanOrEqual(6);
  });

  it("prefers the opening name of the PGN", async () => {
    mastersKnow(17);
    const opening = await findOpening({ Opening: "Sicilian Defense", ECO: "B20" }, PLIES);
    expect(opening).toMatchObject({ name: "Sicilian Defense", eco: "B20" });
  });

  it("reports no novelty when the game is theory as far as it asks", async () => {
    mastersKnow(100);
    expect((await findOpening({}, PLIES)).outOfBookPly).toBeUndefined();
  });

  it("keeps the name and drops the novelty when the explorer fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    explorer.mockRejectedValue(new Error("down"));
    const opening = await findOpening({ Opening: "Italian Game" }, PLIES);
    expect(opening).toEqual({ name: "Italian Game", eco: undefined, bookPlies: 0, outOfBookPly: undefined });
  });
});
