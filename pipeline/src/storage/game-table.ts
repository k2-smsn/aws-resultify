// The table of games and run state. On AWS it is one DynamoDB table, and the local runner keeps it in one JSON file.
// A game row is queued by the planner, then marked done or failed by the analyser. Only done games carry a summary,
// and only they are listed by day and by event, so the listings never show a game without its checked text.
import type { GameSummary } from "@resultify-aws/shared";

export type GameStatus = "queued" | "done" | "failed";

// What the planner knows about a game before it is analysed.
export interface QueuedGame {
  id: string;
  date: string;
  eventId: string;
  // The event's page on Lichess. Empty when unknown, such as for a game read from a local PGN file.
  eventUrl: string;
}

export interface GameRecord extends QueuedGame {
  status: GameStatus;
  // An ISO time of the last change of status.
  updatedAt: string;
  // Present only when the game is done.
  summary?: GameSummary;
  // Present only when the game failed.
  error?: string;
}

export interface GameTable {
  // The rows of the games asked for that exist, in any order. A missing game is left out.
  getGames(ids: string[]): Promise<GameRecord[]>;
  queueGame(game: QueuedGame, now: Date): Promise<void>;
  markDone(game: QueuedGame, summary: GameSummary, now: Date): Promise<void>;
  markFailed(game: QueuedGame, error: string, now: Date): Promise<void>;
  // The done games of the days asked for, each day as `yyyy-mm-dd`.
  listDone(days: string[]): Promise<GameRecord[]>;
  // The done games of one event.
  listEvent(eventId: string): Promise<GameRecord[]>;
  // Every done game, in any order, to rebuild every page after a site deploy.
  listAllDone(): Promise<GameRecord[]>;
  // Unix milliseconds of the last complete planner run. Undefined before the first one.
  readLastRunAt(): Promise<number | undefined>;
  writeLastRunAt(at: number): Promise<void>;
}

// ROWS
// Both tables build a row the same way, so a row means the same thing locally and on AWS.

export function queuedRow(game: QueuedGame, now: Date): GameRecord {
  return { ...game, status: "queued", updatedAt: now.toISOString() };
}

export function doneRow(game: QueuedGame, summary: GameSummary, now: Date): GameRecord {
  return { ...game, status: "done", updatedAt: now.toISOString(), summary };
}

export function failedRow(game: QueuedGame, error: string, now: Date): GameRecord {
  return { ...game, status: "failed", updatedAt: now.toISOString(), error };
}
