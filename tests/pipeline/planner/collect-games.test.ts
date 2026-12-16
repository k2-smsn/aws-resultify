import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { splitPgn } from "../../../pipeline/src/chess/pgn";
import { gamesInRounds } from "../../../pipeline/src/planner/collect-games";
import type { JudgedTour } from "../../../pipeline/src/planner/types";
import type { LichessRound } from "../../../pipeline/src/lichess/types";

const PGN = readFileSync(join(import.meta.dirname, "../../fixtures/london-rapid-round-10.pgn"), "utf8");
const ROUND: LichessRound = { id: "TaN5qxYY", name: "Round 10", slug: "round-10", url: "", startsAt: 0 };
const TOUR: JudgedTour = {
  id: "tour1",
  name: "London Chess Classic",
  tier: 5,
  url: "https://lichess.org/broadcast/london/tour1",
  fideTc: "rapid",
  decision: { elite: true, reason: "test", weight: 1 },
};

function collect(pgn: string, tour: JudgedTour = TOUR) {
  return gamesInRounds(splitPgn(pgn), tour, new Map([[ROUND.id, ROUND]]));
}

describe("gamesInRounds", () => {
  it("keeps a broadcast game with a Lichess link and a safe id", () => {
    const games = collect(PGN);
    expect(games.length).toBeGreaterThan(0);
    expect(games[0]!.gameId).toBe("nTursEhj");
    expect(games[0]!.tourUrl).toBe(TOUR.url);
  });

  it("leaves out a game whose link is not on lichess.org", () => {
    const moved = PGN.replaceAll("https://lichess.org/broadcast", "https://evil.example/broadcast");
    expect(collect(moved)).toEqual([]);
  });

  it("leaves out a game whose id could break a key or path", () => {
    const broken = PGN.replaceAll("/nTursEhj", "/n%2e%2e");
    expect(collect(broken).map((game) => game.gameId)).not.toContain("n%2e%2e");
  });

  it("drops an event link that is not on Lichess", () => {
    expect(collect(PGN, { ...TOUR, url: "javascript:alert(1)" })[0]!.tourUrl).toBe("");
  });
});
