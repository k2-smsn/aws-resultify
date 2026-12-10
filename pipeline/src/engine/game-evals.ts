// The engine evaluations of one game: read from the eval cache when a matching run is stored, otherwise computed
// position by position and stored under `evals/{gameId}.json`. A stored run matches when it covers the same
// positions at the same depth and MultiPV, so changing those settings runs the engine again.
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
  const cached = await store.readJson<GameEvals>(evalsKey(gameId));
  if (cached && matchesRun(cached, fens, settings)) return { evals: cached, fromCache: true };
  const evals = await computeGameEvals(gameId, fens, settings);
  await store.writeJson(evalsKey(gameId), evals);
  return { evals, fromCache: false };
}

export function evalsKey(gameId: string): string {
  return `evals/${gameId}.json`;
}

function matchesRun(cached: GameEvals, fens: string[], settings: EngineSettings): boolean {
  return (
    cached.depth === settings.depth &&
    cached.multiPv === settings.multiPv &&
    cached.positions.length === fens.length &&
    cached.positions.every((position, index) => position.fen === fens[index])
  );
}

async function computeGameEvals(gameId: string, fens: string[], settings: EngineSettings): Promise<GameEvals> {
  const session = new EngineSession(settings);
  try {
    const positions = await evaluateInOrder(session, fens);
    return { gameId, engine: session.name, depth: settings.depth, multiPv: settings.multiPv, positions };
  } finally {
    session.close();
  }
}

async function evaluateInOrder(session: EngineSession, fens: string[]): Promise<PositionEval[]> {
  const positions: PositionEval[] = [];
  for (const fen of fens) positions.push(await session.evaluate(fen));
  return positions;
}
