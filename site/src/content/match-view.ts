// A match is an event whose games are all between the same two players, such as a World Championship. Its strip
// shows each covered game in playing order and the tally of those games. Games the site did not cover are not
// counted, so the tally is never shown as the official match score.
import type { GameSummary, Result } from "@resultify-aws/shared";
import { displayName } from "./format";

export type Outcome = "first" | "second" | "draw";

export interface MatchGame {
  game: GameSummary;
  outcome: Outcome;
}

export interface Match {
  // The two players in the order of the first covered game: White first.
  players: [string, string];
  wins: [number, number];
  draws: number;
  // Oldest first.
  games: MatchGame[];
}

// Undefined for fewer than two games or games between more than two players.
export function matchOf(games: GameSummary[]): Match | undefined {
  const players = matchPlayers(games);
  if (!players) return undefined;
  const ordered = playingOrder(games).map((game) => ({ game, outcome: outcomeOf(game, players) }));
  return { players: [displayName(players[0]), displayName(players[1])], ...tally(ordered), games: ordered };
}

// The two raw names when every game is between them.
function matchPlayers(games: GameSummary[]): [string, string] | undefined {
  const first = playingOrder(games)[0];
  if (games.length < 2 || !first) return undefined;
  const pair = [first.white.name, first.black.name];
  const same = games.every((game) => pair.includes(game.white.name) && pair.includes(game.black.name));
  return same ? [first.white.name, first.black.name] : undefined;
}

// Listings come newest first, so the strip reverses them.
function playingOrder(games: GameSummary[]): GameSummary[] {
  return [...games].reverse();
}

function outcomeOf(game: GameSummary, players: [string, string]): Outcome {
  const winner = winnerName(game.white.name, game.black.name, game.result);
  if (winner === undefined) return "draw";
  return winner === players[0] ? "first" : "second";
}

function winnerName(white: string, black: string, result: Result): string | undefined {
  if (result === "1-0") return white;
  if (result === "0-1") return black;
  return undefined;
}

function tally(games: MatchGame[]): { wins: [number, number]; draws: number } {
  const count = (outcome: Outcome) => games.filter((entry) => entry.outcome === outcome).length;
  return { wins: [count("first"), count("second")], draws: count("draw") };
}
