// Small game summaries and rows for the publisher tests.
import type { GameSummary } from "../../../shared/src/index";
import { doneRow, type GameRecord, type QueuedGame } from "../../../pipeline/src/storage/game-table";

export function summary(id: string, overrides: Partial<GameSummary> = {}): GameSummary {
  return {
    id,
    eventId: "wch",
    eventName: "FIDE World Championship 2026",
    date: "2026-12-10",
    round: "Game 12",
    stage: "Game 12",
    white: { name: "Gukesh, D.", rating: 2780 },
    black: { name: "Ding, Liren", rating: 2760 },
    result: "0-1",
    timeControl: "classical",
    tier: "blue",
    readMinutes: 2,
    verdict: "Black won a long endgame.",
    lichessUrl: `https://lichess.org/broadcast/x/game-12/r/${id}`,
    ...overrides,
  };
}

export function queued(game: GameSummary): QueuedGame {
  return { id: game.id, date: game.date, eventId: game.eventId, eventUrl: "https://lichess.org/broadcast/wch/abc" };
}

export function done(game: GameSummary, at = "2026-12-10T12:00:00Z"): GameRecord {
  return doneRow(queued(game), game, new Date(at));
}
