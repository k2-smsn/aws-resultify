// Analyses one game: moves, engine evaluations, opening, facts and, when a model is given, the text. The facts go to
// the data store, so the text can be written again without the engine, and the game file goes to the content store,
// where the site reads it. When the writer fails, the game file is not written, so no unchecked text is published.
import type { Game } from "@resultify-aws/shared";
import { parseGame, positionFens, type ParsedGame } from "../chess/parse-game";
import { getGameEvals } from "../engine/game-evals";
import type { EngineSettings, GameEvals } from "../engine/types";
import { buildGameFacts } from "../facts/build-facts";
import { findOpening } from "../facts/find-opening";
import type { GameFacts } from "../facts/types";
import type { Candidate } from "../planner/types";
import type { DataStore } from "../storage/storage";
import type { TextModel } from "../writer/types";
import { writeGame } from "../writer/write-game";

export interface AnalyserStores {
  // Working data, such as `evals/` and `facts/`.
  data: DataStore;
  // What the site serves under `content/`.
  content: DataStore;
}

export interface AnalysedGame {
  facts: GameFacts;
  game: Game;
}

// Without a model the game file is the facts-only one, with empty text fields.
export async function analyseGame(
  candidate: Candidate,
  settings: EngineSettings,
  stores: AnalyserStores,
  model: TextModel | undefined,
): Promise<AnalysedGame> {
  const game = requireMoves(parseGame(candidate.pgn), candidate.gameId);
  const { evals } = await getGameEvals(candidate.gameId, positionFens(game), settings, stores.data);
  const opening = await findOpening(game.headers, game.plies);
  const facts = buildGameFacts({ candidate, game, evals, opening });
  await stores.data.writeJson(factsKey(candidate.gameId), facts);
  const written = await textOf(facts, evals, model);
  await stores.content.writeJson(gameKey(candidate.gameId), written);
  return { facts, game: written };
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

function textOf(facts: GameFacts, evals: GameEvals, model: TextModel | undefined): Promise<Game> {
  return model ? writeGame(facts, evals, model) : Promise.resolve(facts.game);
}
