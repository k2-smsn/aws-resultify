// A one-off fill of an empty site: queues the newest elite games of a past window that the table does not have yet,
// newest first, however long ago their rounds ended. The hourly planner's last run time is left alone, so its own
// window is not changed.
import type { Candidate, Window } from "./types";
import { findCandidates } from "./find-candidates";
import { newCandidates } from "./new-candidates";
import { queueAll, type PlannerDeps } from "./run-planner";

export async function backfill(deps: PlannerDeps, window: Window, count: number): Promise<string[]> {
  const search = await findCandidates(window);
  failOnGaps(search.failures);
  const fresh = await newCandidates(search.candidates, deps.table);
  const chosen = newestFirst(fresh).slice(0, count);
  await queueAll(chosen, deps, window.until);
  return chosen.map((candidate) => candidate.gameId);
}

// A round Lichess did not answer for may hold newer games than the ones found, so the fill stops instead.
function failOnGaps(failures: string[]): void {
  if (failures.length > 0) throw new Error(`Lichess did not answer for: ${failures.join(", ")}. Try again later.`);
}

function newestFirst(candidates: Candidate[]): Candidate[] {
  return [...candidates].sort((a, b) => b.date.localeCompare(a.date));
}
