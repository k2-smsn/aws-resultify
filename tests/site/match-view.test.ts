import { describe, expect, it } from "vitest";
import type { GameSummary, Result } from "../../shared/src/index";
import { matchOf } from "../../site/src/content/match-view";

function game(id: string, white: string, black: string, result: Result): GameSummary {
  return {
    id,
    eventId: "wch",
    eventName: "World Championship",
    date: "2026-12-10",
    round: id,
    stage: id,
    white: { name: white },
    black: { name: black },
    result,
    timeControl: "classical",
    tier: "blue",
    readMinutes: 2,
    verdict: "A game.",
    lichessUrl: "https://lichess.org",
  };
}

describe("matchOf", () => {
  it("counts the covered games in playing order for each player", () => {
    const newestFirst = [
      game("g3", "Gukesh, D", "Sindarov, Javokhir", "0-1"),
      game("g2", "Sindarov, Javokhir", "Gukesh, D", "1/2-1/2"),
      game("g1", "Gukesh, D", "Sindarov, Javokhir", "1-0"),
    ];
    const match = matchOf(newestFirst);

    expect(match?.players).toEqual(["D Gukesh", "Javokhir Sindarov"]);
    expect(match?.wins).toEqual([1, 1]);
    expect(match?.draws).toBe(1);
    expect(match?.games.map((entry) => [entry.game.id, entry.outcome])).toEqual([
      ["g1", "first"],
      ["g2", "draw"],
      ["g3", "second"],
    ]);
  });

  it("is no match with more than two players or a single game", () => {
    expect(matchOf([game("a", "A", "B", "1-0"), game("b", "A", "C", "1-0")])).toBeUndefined();
    expect(matchOf([game("a", "A", "B", "1-0")])).toBeUndefined();
  });
});
