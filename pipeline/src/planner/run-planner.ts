// One planner run: finds the elite games of the rounds finished since the last complete run, leaves out the games
// the table already has, ranks the rest and queues the top ones for the analyser. The time of the run is kept as
// the next start only when Lichess answered for every round, so a failed round is read again next time.
import { config } from "../config";
import { rankGames } from "../rank/rank-games";
import type { GameTable } from "../storage/game-table";
import type { GameQueue } from "../queue/game-queue";
import { findCandidates } from "./find-candidates";
import { newCandidates, queuedGameOf } from "./new-candidates";
import type { Candidate, Window } from "./types";

export interface PlannerDeps {
  table: GameTable;
  queue: GameQueue;
}

export interface PlannerReport {
  window: Window;
  found: number;
  fresh: number;
  queued: string[];
  complete: boolean;
  failures: string[];
}

export async function runPlanner(deps: PlannerDeps, now: number): Promise<PlannerReport> {
  const window = windowFrom(await deps.table.readLastRunAt(), now);
  const search = await findCandidates(window);
  const fresh = await newCandidates(search.candidates, deps.table);
  const chosen = topGames(fresh);
  await queueAll(chosen, deps, now);
  await keepRunTime(search.complete, deps.table, now);
  return {
    window,
    found: search.candidates.length,
    fresh: fresh.length,
    queued: chosen.map(idOf),
    complete: search.complete,
    failures: search.failures,
  };
}

const HOUR_MS = 60 * 60 * 1000;

export function windowFrom(lastRunAt: number | undefined, now: number): Window {
  const earliest = now - config.planner.maxLookBackHours * HOUR_MS;
  const start = lastRunAt ?? now - config.planner.firstLookBackHours * HOUR_MS;
  return { since: Math.max(start, earliest), until: now };
}

function topGames(candidates: Candidate[]): Candidate[] {
  return rankGames(candidates).slice(0, config.gamesPerRun);
}

// A game is recorded as queued before its message is sent. When the analyser is quick, its done row then cannot be
// overwritten by the queued one.
export async function queueAll(candidates: Candidate[], deps: PlannerDeps, now: number): Promise<void> {
  for (const candidate of candidates) {
    await deps.table.queueGame(queuedGameOf(candidate), new Date(now));
    await deps.queue.send(candidate);
  }
}

async function keepRunTime(complete: boolean, table: GameTable, now: number): Promise<void> {
  if (complete) await table.writeLastRunAt(now);
}

function idOf(candidate: Candidate): string {
  return candidate.gameId;
}
