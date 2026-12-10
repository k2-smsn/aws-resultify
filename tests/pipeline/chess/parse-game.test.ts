import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseGame } from "../../../pipeline/src/chess/parse-game";
import { readHeaders, splitPgn } from "../../../pipeline/src/chess/pgn";

// Three real games from round 10 of the London Chess Classic 2026 Super Rapidplay, as Lichess sends them.
const ROUND = readFileSync(new URL("../../fixtures/london-rapid-round-10.pgn", import.meta.url), "utf8");

describe("splitPgn and readHeaders", () => {
  it("splits a round into its games and reads their tag pairs", () => {
    const games = splitPgn(ROUND);
    const first = readHeaders(games[0]!);
    expect(games).toHaveLength(3);
    expect(first["White"]).toBe("Niemann, Hans Moke");
    expect(first["Black"]).toBe("Carlsen, Magnus");
    expect(first["Result"]).toBe("0-1");
    expect(first["WhiteElo"]).toBe("2694");
    expect(first["TimeControl"]).toBe("15+10");
  });

  it("splits a round sent with Windows newlines", () => {
    expect(splitPgn(ROUND.replace(/\n/g, "\r\n"))).toHaveLength(3);
  });
});

describe("parseGame", () => {
  const game = parseGame(splitPgn(ROUND)[0]!);

  it("replays every move and keeps the position after it", () => {
    expect(game.plies[0]).toMatchObject({ san: "e4", uci: "e2e4" });
    expect(game.plies[0]?.fen).toBe("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1");
    expect(game.plies.length).toBeGreaterThan(40);
  });

  it("reads the mover's clock after each move in seconds", () => {
    expect(game.plies[0]?.clockSeconds).toBe(15 * 60 + 18);
    expect(game.plies[1]?.clockSeconds).toBe(15 * 60 + 19);
  });

  it("ignores variations and annotation glyphs", () => {
    const parsed = parseGame('[Event "x"]\n\n1. e4 $1 (1. d4 d5) 1... e5 { [%clk 0:01:00] } 2. Nf3 *');
    expect(parsed.plies.map((ply) => ply.san)).toEqual(["e4", "e5", "Nf3"]);
    expect(parsed.plies[1]?.clockSeconds).toBe(60);
  });
});
