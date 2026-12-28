// The engine evaluations of one game, kept in the eval cache under `evals/{gameId}.json`. The run is stored after every
// position, so a run that was cut off goes on from its last position instead of from the start. A stored run matches
// when its positions are the first ones of the game at the same depth and MultiPV, so changing those settings runs the
// engine again.
import type { DataStore } from "../storage/storage";
import { EngineSession } from "./engine-session";
import type { EngineSettings, GameEvals, PositionEval } from "./types";

export interface GameEvalsResult {
  evals: GameEvals;
  fromCache: boolean;
}

export async function getGameEvals(
  gameId: string,
  fens: string[],
  settings: EngineSettings,
  store: DataStore,
): Promise<GameEvalsResult> {
  const stored = await readRun(gameId, fens, settings, store);
  if (stored.positions.length === fens.length) return { evals: stored, fromCache: true };
  return { evals: await finishRun(stored, fens, settings, store), fromCache: false };
}

export function evalsKey(gameId: string): string {
  return `evals/${gameId}.json`;
}

// The stored run when it matches, otherwise a run with no positions yet.
async function readRun(gameId: string, fens: string[], settings: EngineSettings, store: DataStore): Promise<GameEvals> {
  const cached = await store.readJson<GameEvals>(evalsKey(gameId));
  if (cached && matchesRun(cached, fens, settings)) return cached;
  return { gameId, engine: "unknown engine", depth: settings.depth, multiPv: settings.multiPv, positions: [] };
}

function matchesRun(cached: GameEvals, fens: string[], settings: EngineSettings): boolean {
  return (
    cached.depth === settings.depth &&
    cached.multiPv === settings.multiPv &&
    cached.positions.length <= fens.length &&
    cached.positions.every((position, index) => position.fen === fens[index])
  );
}

async function finishRun(run: GameEvals, fens: string[], settings: EngineSettings, store: DataStore): Promise<GameEvals> {
  const session = new EngineSession(settings);
  try {
    return await evaluateRest(run, fens, session, settings, store);
  } finally {
    session.close();
  }
}

async function evaluateRest(
  stored: GameEvals,
  fens: string[],
  session: EngineSession,
  settings: EngineSettings,
  store: DataStore,
): Promise<GameEvals> {
  let run = stored;
  for (const fen of fens.slice(stored.positions.length)) {
    requireTime(run, fens.length, settings.stopAt);
    run = addPosition(run, await session.evaluate(fen), session.name);
    await store.writeJson(evalsKey(run.gameId), run);
  }
  return run;
}

function addPosition(run: GameEvals, position: PositionEval, engine: string): GameEvals {
  return { ...run, engine, positions: [...run.positions, position] };
}

// Stopping here lets the caller record the failure, which a Lambda cut off at its time limit cannot do.
function requireTime(run: GameEvals, total: number, stopAt: number | undefined): void {
  if (stopAt === undefined || Date.now() < stopAt) return;
  const progress = `${run.positions.length} of ${total} positions`;
  throw new Error(`The engine ran out of time on game ${run.gameId} after ${progress}. The next try goes on from there.`);
}
