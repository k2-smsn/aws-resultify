// The listings the site reads: the Home index of recent games and one listing per event. Both are built from done
// rows of the table every time, so a missed or repeated publish heals on the next one.
import {
  keySection,
  TIERS,
  type EventSummary,
  type Game,
  type GameSummary,
  type Index,
  type KeyBoard,
  type Tier,
} from "@resultify-aws/shared";
import type { GameRecord } from "../storage/game-table";

export function buildIndex(rows: GameRecord[], now: Date): Index {
  return { generatedAt: now.toISOString(), games: newestFirst(rows).flatMap(summaryOf) };
}

// Undefined for an event with no done game.
export function buildEvent(eventId: string, rows: GameRecord[]): EventSummary | undefined {
  const games = newestFirst(rows).flatMap(summaryOf);
  const first = games[0];
  if (!first) return undefined;
  return { id: eventId, name: first.eventName, lichessUrl: eventUrlOf(rows), tier: topTier(games), games };
}

// The days the Home grid lists, today first, each as `yyyy-mm-dd` in UTC like the game dates.
export function recentDays(now: Date, count: number): string[] {
  return Array.from({ length: count }, (_, back) => new Date(now.getTime() - back * 86_400_000).toISOString().slice(0, 10));
}

// The fields of a game a card needs, with the board of its key moment.
export function summarize(game: Game): GameSummary {
  const { sections: _sections, keywords: _keywords, moves: _moves, ...summary } = game;
  const key = keyBoardOf(game);
  return key ? { ...summary, key } : summary;
}

// Undefined for a game with no section.
function keyBoardOf(game: Game): KeyBoard | undefined {
  const section = keySection(game);
  if (!section) return undefined;
  return { fen: section.fen, ...(section.move && { move: section.move }), ...(section.arrow && { arrow: section.arrow }) };
}

// By game day, then by when each game was done, the newest first.
function newestFirst(rows: GameRecord[]): GameRecord[] {
  return [...rows].sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));
}

function summaryOf(row: GameRecord): GameSummary[] {
  return row.summary ? [row.summary] : [];
}

function eventUrlOf(rows: GameRecord[]): string {
  return rows.find((row) => row.eventUrl)?.eventUrl ?? "";
}

// An event takes the tier of its best game.
function topTier(games: GameSummary[]): Tier {
  return TIERS[Math.max(...games.map((game) => TIERS.indexOf(game.tier)))] ?? "grey";
}
