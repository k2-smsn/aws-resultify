// The Home index: the done games of the last days. In a quiet week it is topped up with the newest older games, so
// Home never looks empty between events.
import type { Index } from "@resultify-aws/shared";
import { config } from "../config";
import type { GameRecord, GameTable } from "../storage/game-table";
import { buildIndex, recentDays } from "./listings";

export async function buildHomeIndex(table: GameTable, now: Date): Promise<Index> {
  const recent = await table.listDone(recentDays(now, config.publish.homeDays));
  const rows = hasEnough(recent) ? recent : await table.listDone(recentDays(now, config.publish.homeFillDays));
  return keepFirst(buildIndex(rows, now), Math.max(recent.length, config.publish.homeMinGames));
}

function hasEnough(rows: GameRecord[]): boolean {
  return rows.length >= config.publish.homeMinGames;
}

// The index lists the newest games first, so the games of the last days come before the older ones that top it up.
function keepFirst(index: Index, count: number): Index {
  return { ...index, games: index.games.slice(0, count) };
}
