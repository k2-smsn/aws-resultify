// Analyses one game: moves, engine evaluations, opening and facts. The facts go to the data store for the writer,
// and the facts-only game file goes to the content store, where the site reads it.
import { parseGame, positionFens, type ParsedGame } from "../chess/parse-game";
import { getGameEvals } from "../engine/game-evals";
import type { EngineSettings } from "../engine/types";
import { buildGameFacts } from "../facts/build-facts";
import { findOpening } from "../facts/find-opening";
import type { GameFacts } from "../facts/types";
import type { Candidate } from "../planner/types";
import type { DataStore } from "../storage/storage";

export interface AnalyserStores {
  // Working data, such as `evals/` and `facts/`.
  data: DataStore;
  // What the site serves under `content/`.
  content: DataStore;
}

export async function analyseGame(candidate: Candidate, settings: EngineSettings, stores: AnalyserStores): Promise<GameFacts> {
  const game = requireMoves(parseGame(candidate.pgn), candidate.gameId);
  const { evals } = await getGameEvals(candidate.gameId, positionFens(game), settings, stores.data);
  const opening = await findOpening(game.headers, game.plies);
  const facts = buildGameFacts({ candidate, game, evals, opening });
  await stores.data.writeJson(factsKey(candidate.gameId), facts);
  await stores.content.writeJson(gameKey(candidate.gameId), facts.game);
  return facts;
}

export function factsKey(gameId: string): string {
  return `facts/${gameId}.json`;
}

export function gameKey(gameId: string): string {
  return `games/${gameId}.json`;
}

// A game decided without moves, such as a forfeit, has nothing to read.
function requireMoves(game: ParsedGame, gameId: string): ParsedGame {
  if (game.plies.length === 0) throw new Error(`Game ${gameId} has no moves.`);
  return game;
}
