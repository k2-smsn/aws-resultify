import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseGame } from "../../../pipeline/src/chess/parse-game";
import { splitPgn } from "../../../pipeline/src/chess/pgn";
import type { GameEvals } from "../../../pipeline/src/engine/types";
import { buildGameFacts } from "../../../pipeline/src/facts/build-facts";
import { buildSections } from "../../../pipeline/src/facts/build-sections";
import type { OpeningFacts, PlyFacts } from "../../../pipeline/src/facts/types";
import type { Candidate } from "../../../pipeline/src/planner/types";

// Niemann against Carlsen, London Chess Classic 2026 Super Rapidplay, round 10, 0-1, with Stockfish evaluations at
// depth 18 and MultiPV 2. White went wrong with 25.Rd3 and lost with 27.c5.
const PGN = splitPgn(readFileSync(new URL("../../fixtures/london-rapid-round-10.pgn", import.meta.url), "utf8"))[0]!;
const EVALS = JSON.parse(readFileSync(new URL("../../fixtures/evals-nTursEhj.json", import.meta.url), "utf8")) as GameEvals;
const OPENING: OpeningFacts = { name: "Italian Game: Hungarian Defense", eco: "C50", bookPlies: 25, outOfBookPly: 26 };

const CANDIDATE: Candidate = {
  gameId: "nTursEhj",
  tourId: "tour",
  tourName: "London Chess Classic 2026: Super Rapidplay",
  tourUrl: "https://lichess.org/broadcast/london-chess-classic-2026--super-rapidplay/round-10/TaN5qxYY",
  roundId: "TaN5qxYY",
  roundName: "Round 10",
  date: "2026-11-19",
  white: { name: "Niemann, Hans Moke", rating: 2694, title: "GM" },
  black: { name: "Carlsen, Magnus", rating: 2792, title: "GM" },
  result: "0-1",
  timeControlTag: "15+10",
  fideTc: undefined,
  lichessUrl: "https://lichess.org/broadcast/x/round-10/TaN5qxYY/nTursEhj",
  eventWeight: 0,
  pgn: PGN,
};

describe("buildGameFacts on a real game", () => {
  const facts = buildGameFacts({ candidate: CANDIDATE, game: parseGame(PGN), evals: EVALS, opening: OPENING });
  const sectionAt = (ply: number) => facts.sections.find((section) => section.ply.ply === ply);

  it("reads the time control and the stage", () => {
    expect(facts.game.timeControl).toBe("rapid");
    expect(facts.game.stage).toBe("Round 10");
  });

  it("finds the turning point and the blunder", () => {
    expect(sectionAt(49)?.tags).toContain("turning-point");
    expect(sectionAt(53)?.tags).toContain("blunder");
    expect(sectionAt(53)?.ply.bestSan).toBeDefined();
  });

  it("opens at the novelty and ends at the last move", () => {
    expect(facts.sections[0]).toMatchObject({ kind: "opening", ply: { ply: 26, san: "a5" } });
    expect(facts.sections.at(-1)).toMatchObject({ kind: "finish", ply: { ply: 80, san: "g6" } });
  });

  it("fills every fact of the game file and leaves the text to the writer", () => {
    const { game } = facts;
    expect(game.sections.length).toBeLessThanOrEqual(10);
    expect(game.sections.every((section) => section.fen && section.move && section.arrow && section.title === "")).toBe(true);
    expect(game.verdict).toBe("");
    expect(["blue", "green"]).toContain(game.tier);
  });
});

describe("buildSections", () => {
  const plies = Array.from({ length: 12 }, (_, index) => ({ ply: index + 1 }) as PlyFacts);

  it("folds a moment on the last move into the finish", () => {
    const sections = buildSections(plies, { ...OPENING, bookPlies: 5, outOfBookPly: 6 }, [
      { ply: 9, kinds: ["blunder"], importance: 1 },
      { ply: 12, kinds: ["blunder"], importance: 1 },
    ]);
    expect(sections.map((section) => [section.kind, section.ply.ply, section.tags])).toEqual([
      ["opening", 6, []],
      ["moment", 9, ["blunder"]],
      ["finish", 12, ["blunder"]],
    ]);
  });

  it("keeps one section when the whole game is theory", () => {
    const sections = buildSections(plies, { ...OPENING, bookPlies: 40, outOfBookPly: undefined }, []);
    expect(sections.map((section) => section.kind)).toEqual(["opening"]);
  });
});
