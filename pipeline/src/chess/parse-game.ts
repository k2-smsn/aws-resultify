// Turns one PGN game into its tag pairs and its plies, each with the position after it and the mover's clock.
import { Chess } from "chess.js";
import { readHeaders, readMovetext, type Headers } from "./pgn";

export interface Ply {
  san: string;
  uci: string;
  // The position after the move.
  fen: string;
  // The mover's clock after the move, in seconds. Undefined when the PGN gives none.
  clockSeconds?: number;
}

export interface ParsedGame {
  headers: Headers;
  plies: Ply[];
}

interface MoveToken {
  san: string;
  comment: string;
}

export function parseGame(pgn: string): ParsedGame {
  const headers = readHeaders(pgn);
  const tokens = tokenizeMovetext(readMovetext(pgn));
  const plies = replayMoves(tokens, headers["FEN"]);
  return { headers, plies };
}

// The start position, then the position after each ply, as the engine evaluates them.
export function positionFens(game: ParsedGame): string[] {
  const start = new Chess(game.headers["FEN"]).fen();
  return [start, ...game.plies.map((ply) => ply.fen)];
}

// Variations, numeric annotation glyphs, move numbers and the result are dropped. A comment belongs to the move
// before it.
function tokenizeMovetext(movetext: string): MoveToken[] {
  const tokens: MoveToken[] = [];
  const flat = stripVariations(movetext);
  for (const match of flat.matchAll(/\{([^}]*)\}|([^\s{}]+)/g)) {
    if (match[1] !== undefined) attachComment(tokens, match[1]);
    else if (isMove(match[2]!)) tokens.push({ san: match[2]!, comment: "" });
  }
  return tokens;
}

function stripVariations(movetext: string): string {
  let depth = 0;
  let inComment = false;
  let flat = "";
  for (const char of movetext) {
    if (char === "{" && depth === 0) inComment = true;
    if (char === "}" && depth === 0) inComment = false;
    if (!inComment && char === "(") depth++;
    if (depth === 0) flat += char;
    if (!inComment && char === ")") depth--;
  }
  return flat;
}

function attachComment(tokens: MoveToken[], comment: string): void {
  const last = tokens.at(-1);
  if (last) last.comment += comment;
}

function isMove(token: string): boolean {
  return !/^(\d+\.+|\$\d+|1-0|0-1|1\/2-1\/2|\*)$/.test(token);
}

function replayMoves(tokens: MoveToken[], startFen: string | undefined): Ply[] {
  const board = new Chess(startFen);
  return tokens.map((token) => {
    const move = board.move(token.san);
    return withClock({ san: move.san, uci: move.lan, fen: board.fen() }, readClock(token.comment));
  });
}

function withClock(ply: Ply, clockSeconds: number | undefined): Ply {
  return clockSeconds === undefined ? ply : { ...ply, clockSeconds };
}

function readClock(comment: string): number | undefined {
  const match = /\[%clk\s+(\d+):(\d{2}):(\d{2}(?:\.\d+)?)\]/.exec(comment);
  if (!match) return undefined;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}
