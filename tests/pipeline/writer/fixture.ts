// Niemann against Carlsen, London Chess Classic 2026 Super Rapidplay, round 10, 0-1, with its facts built from the
// stored Stockfish evaluations. White went wrong with 25.Rd3 and lost with 27.c5.
import { readFileSync } from "node:fs";
import { parseGame } from "../../../pipeline/src/chess/parse-game";
import { splitPgn } from "../../../pipeline/src/chess/pgn";
import type { GameEvals } from "../../../pipeline/src/engine/types";
import { buildGameFacts } from "../../../pipeline/src/facts/build-facts";
import type { Candidate } from "../../../pipeline/src/planner/types";
import type { WriterText } from "../../../pipeline/src/writer/types";

const PGN = splitPgn(readFileSync(new URL("../../fixtures/london-rapid-round-10.pgn", import.meta.url), "utf8"))[0]!;

export const EVALS = JSON.parse(readFileSync(new URL("../../fixtures/evals-nTursEhj.json", import.meta.url), "utf8")) as GameEvals;

export const CANDIDATE: Candidate = {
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

export const FACTS = buildGameFacts({
  candidate: CANDIDATE,
  game: parseGame(PGN),
  evals: EVALS,
  opening: { name: "Italian Game: Hungarian Defense", eco: "C50", bookPlies: 25, outOfBookPly: 26 },
});

// A draft that follows every rule. The fixture game has five sections.
export const GOOD_TEXT: WriterText = {
  verdict: "Carlsen ground out a rapid endgame win against Niemann. One rook move turned a level ending into a lost one.",
  keywords: ["pawn endgame", "rook trade"],
  sections: [
    { title: "A quiet novelty", body: "Carlsen left theory with 13...a5. The queenless position stayed level." },
    { title: "The wrong rook move", body: "25.Rd3 let Black trade into a better pawn ending. Trading with 25.Rxd8 first would have kept the balance." },
    { title: "The only good push", body: "Carlsen found 26...b5. Every other move let White off the hook." },
    { title: "Fixing the pawns", body: "27.c5 locked the queenside on the wrong squares. The engine wanted 27.cxb5 cxb5 instead." },
    { title: "Out of moves", body: "After 40...g6 White ran out of useful moves. Black's king was too strong." },
  ],
};

// A draft as the model sends it, with the sections keyed by number.
export function answerJson(text: WriterText): string {
  const sections = Object.fromEntries(text.sections.map((section, index) => [`section_${index + 1}`, section]));
  return JSON.stringify({ ...text, sections });
}
