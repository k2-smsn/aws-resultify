// Finds every finished game of an elite international event inside a time window.
import { listRecentTours } from "../lichess/list-recent-tours";
import { collectGames } from "./collect-games";
import { judgeTours } from "./judge-tours";
import type { CandidateSearch, JudgedTour, Window } from "./types";

export async function findCandidates(window: Window): Promise<CandidateSearch> {
  const entries = await listRecentTours(window.since);
  const tours = await judgeTours(entries);
  const { candidates, failures } = await collectGames(eliteOnly(tours), window);
  return { tours, candidates, failures, complete: isComplete(failures) };
}

function eliteOnly(tours: JudgedTour[]): JudgedTour[] {
  return tours.filter((tour) => tour.decision.elite);
}

function isComplete(failures: string[]): boolean {
  return failures.length === 0;
}
