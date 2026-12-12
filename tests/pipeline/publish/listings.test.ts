import { describe, expect, it } from "vitest";
import { buildEvent, buildIndex, recentDays, summarize } from "../../../pipeline/src/publish/listings";
import { done, summary } from "./fixture";

describe("buildIndex", () => {
  it("lists the newest day first, then the game done last", () => {
    const rows = [
      done(summary("a", { date: "2026-12-09" })),
      done(summary("b"), "2026-12-10T10:00:00Z"),
      done(summary("c"), "2026-12-10T11:00:00Z"),
    ];
    const index = buildIndex(rows, new Date("2026-12-11T00:00:00Z"));
    expect(index.games.map((game) => game.id)).toEqual(["c", "b", "a"]);
    expect(index.generatedAt).toBe("2026-12-11T00:00:00.000Z");
  });
});

describe("buildEvent", () => {
  it("takes the name from the games, the Lichess link from the rows and the tier of the best game", () => {
    const event = buildEvent("wch", [done(summary("a", { tier: "green" })), done(summary("b", { tier: "gold" }))]);
    expect(event).toMatchObject({ id: "wch", name: "FIDE World Championship 2026", lichessUrl: "https://lichess.org/broadcast/wch/abc", tier: "gold" });
    expect(event?.games).toHaveLength(2);
  });

  it("gives nothing for an event without a done game", () => {
    expect(buildEvent("wch", [])).toBeUndefined();
  });
});

describe("recentDays", () => {
  it("counts back from today in UTC", () => {
    expect(recentDays(new Date("2026-12-01T23:30:00Z"), 3)).toEqual(["2026-12-01", "2026-11-30", "2026-11-29"]);
  });
});

describe("summarize", () => {
  it("drops the sections and keywords", () => {
    const game = { ...summary("a"), keywords: [{ text: "endgame", tier: "blue" as const }], sections: [] };
    expect(summarize(game)).toEqual(summary("a"));
  });

  it("keeps the board of the key moment", () => {
    const fen = "8/8/8/8/8/8/8/K6k w - - 0 40";
    const sections = [
      { kind: "opening" as const, title: "Opening", body: "Text.", ply: 10, fen: "8/8/8/8/8/8/8/8 w - - 0 5" },
      { kind: "moment" as const, title: "Moment", body: "Text.", ply: 79, fen, move: "Kb2", arrow: ["a1", "b2"] as [string, string] },
    ];
    const game = { ...summary("a"), keywords: [], sections };
    expect(summarize(game).key).toEqual({ fen, move: "Kb2", arrow: ["a1", "b2"] });
  });
});
