// The "already stored" check: leaves out every candidate the table has a row for, whatever its status. A queued game
// is on its way, a done game is published, and a failed game went to the dead-letter queue, so trying it again each
// hour would only repeat the failure.
import type { GameTable, QueuedGame } from "../storage/game-table";
import type { Candidate } from "./types";

export async function newCandidates(candidates: Candidate[], table: GameTable): Promise<Candidate[]> {
  const stored = await table.getGames(candidates.map((candidate) => candidate.gameId));
  const storedIds = new Set(stored.map((row) => row.id));
  return candidates.filter((candidate) => !storedIds.has(candidate.gameId));
}

// The row the planner writes for a game it queues.
export function queuedGameOf(candidate: Candidate): QueuedGame {
  return { id: candidate.gameId, date: candidate.date, eventId: candidate.tourId, eventUrl: candidate.tourUrl };
}
