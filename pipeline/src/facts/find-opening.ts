// The opening name and the first move out of theory. The name comes from the PGN, where Lichess writes the deepest
// named position of the game, and from the masters explorer when the PGN has none. Theory is what the masters
// explorer has seen. The explorer is not needed to publish a game, so when it fails the game keeps the name and no
// novelty.
import type { Headers } from "../chess/pgn";
import type { Ply } from "../chess/parse-game";
import { config } from "../config";
import { getMastersPosition } from "../lichess/explorer";
import type { ExplorerPosition } from "../lichess/types";
import type { OpeningFacts } from "./types";

interface BookDepth {
  bookPlies: number;
  outOfBookPly: number | undefined;
  name: string | undefined;
  eco: string | undefined;
}

export async function findOpening(headers: Headers, plies: Ply[]): Promise<OpeningFacts> {
  const book = await findBookDepth(plies.map((ply) => ply.uci)).catch(unknownBook);
  return {
    name: headers["Opening"] ?? book.name,
    eco: headers["ECO"] ?? book.eco,
    bookPlies: book.bookPlies,
    outOfBookPly: book.outOfBookPly,
  };
}

// A binary search over the plies, since a position the masters never reached has no later position they reached,
// apart from rare transpositions. About six requests cover the 40 plies asked about.
async function findBookDepth(ucis: string[]): Promise<BookDepth> {
  const limit = Math.min(ucis.length, config.facts.maxBookPlies);
  let low = 0;
  let high = limit;
  let named: Pick<BookDepth, "name" | "eco"> = { name: undefined, eco: undefined };
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    const position = await getMastersPosition(ucis.slice(0, middle));
    if (gamesIn(position) < config.facts.theoryMinGames) {
      high = middle - 1;
    } else {
      low = middle;
      named = nameOf(position) ?? named;
    }
  }
  return { bookPlies: low, outOfBookPly: low < limit ? low + 1 : undefined, ...named };
}

function gamesIn(position: ExplorerPosition): number {
  return position.white + position.draws + position.black;
}

function nameOf(position: ExplorerPosition): Pick<BookDepth, "name" | "eco"> | undefined {
  return position.opening ? { name: position.opening.name, eco: position.opening.eco } : undefined;
}

function unknownBook(error: unknown): BookDepth {
  console.warn(`The masters explorer failed, so the game has no novelty: ${error instanceof Error ? error.message : error}`);
  return { bookPlies: 0, outOfBookPly: undefined, name: undefined, eco: undefined };
}
