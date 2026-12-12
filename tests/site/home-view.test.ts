import { describe, expect, it } from "vitest";
import type { Game, GameSummary, Section } from "../../shared/src/index";
import { keySection } from "../../shared/src/index";
import { homeView } from "../../site/src/content/home-view";
import { localDay, longDate } from "../../site/src/content/format";

function game(id: string, eventId: string, tier: GameSummary["tier"] = "blue"): GameSummary {
  return {
    id,
    eventId,
    eventName: `Event ${eventId}`,
    date: "2026-12-10",
    round: "Game 1",
    stage: "Game 1",
    white: { name: "White" },
    black: { name: "Black" },
    result: "1-0",
    timeControl: "classical",
    tier,
    readMinutes: 2,
    verdict: "White won.",
    lichessUrl: "https://lichess.org",
  };
}

function section(kind: Section["kind"], ply: number): Section {
  return { kind, title: kind, body: "Text.", ply, fen: "8/8/8/8/8/8/8/8 w - - 0 1" };
}

describe("homeView", () => {
  it("leads with the newest game and groups the rest by event in a row", () => {
    const view = homeView({ generatedAt: "", games: [game("a", "x"), game("b", "x"), game("c", "y"), game("d", "x")] }, false);

    expect(view.lead?.id).toBe("a");
    expect(view.rest.map((group) => [group.eventId, group.games.map((g) => g.id)])).toEqual([
      ["x", ["b"]],
      ["y", ["c"]],
      ["x", ["d"]],
    ]);
  });

  it("keeps only must-read games in the must view", () => {
    const view = homeView({ generatedAt: "", games: [game("a", "x"), game("b", "x", "gold")] }, true);

    expect(view.lead?.id).toBe("b");
    expect(view.rest).toEqual([]);
  });

  it("has no lead without games", () => {
    expect(homeView({ generatedAt: "", games: [] }, false).lead).toBeUndefined();
  });
});

describe("keySection", () => {
  it("picks the first turning point, or the last section when there is none", () => {
    const withMoment = { sections: [section("opening", 10), section("moment", 40), section("moment", 60)] } as Game;
    const withoutMoment = { sections: [section("opening", 10), section("finish", 90)] } as Game;

    expect(keySection(withMoment)?.ply).toBe(40);
    expect(keySection(withoutMoment)?.kind).toBe("finish");
  });
});

describe("masthead date", () => {
  it("writes the day in words and as yyyy-mm-dd", () => {
    const day = new Date(2026, 11, 12, 9);
    expect(longDate(day)).toBe("Saturday, 12 December 2026");
    expect(localDay(day)).toBe("2026-12-12");
  });
});
