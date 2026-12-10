// Evaluates one game from a PGN file with the local engine and prints each move's evaluation, the biggest swings
// and the final evaluation next to the result, so the engine output can be checked by eye.
import { readFile } from "node:fs/promises";
import { Chess } from "chess.js";
import { parseGame, type ParsedGame } from "../chess/parse-game";
import { splitPgn } from "../chess/pgn";
import type { DataStore } from "../storage/storage";
import { getGameEvals, type GameEvalsResult } from "./game-evals";
import { engineSettings } from "./settings";
import type { EngineLine, PositionEval } from "./types";

export interface CheckEvalsOptions {
  pgnPath: string;
  // The game's place in the file, counted from 1.
  gameNumber: number;
}

interface Swing {
  ply: number;
  san: string;
  from: number;
  to: number;
}

// A swing of this many pawns or more is listed.
const SWING_PAWNS = 1.5;
// Scores are capped at this many pawns and a forced mate counts as the cap, so the moves of a game that is already
// lost do not crowd out the swings that decided it.
const CAP_PAWNS = 10;
const OPENING_PLIES = 12;
const SHOWN_SWINGS = 5;

export async function checkEvals(options: CheckEvalsOptions, store: DataStore): Promise<void> {
  const pgn = await readGamePgn(options);
  const game = parseGame(pgn);
  const started = Date.now();
  const result = await getGameEvals(gameIdOf(game, options), positionFens(game), engineSettings(), store);
  console.log(formatReport(game, result, Date.now() - started));
}

async function readGamePgn(options: CheckEvalsOptions): Promise<string> {
  const games = splitPgn(await readFile(options.pgnPath, "utf8"));
  const pgn = games[options.gameNumber - 1];
  if (!pgn) throw new Error(`${options.pgnPath} has ${games.length} games, so game ${options.gameNumber} does not exist.`);
  return pgn;
}

// The Lichess game id is the last part of the `GameURL` tag. A game without one is named after its place in the file.
function gameIdOf(game: ParsedGame, options: CheckEvalsOptions): string {
  const url = game.headers["GameURL"];
  if (url) return url.replace(/\/+$/, "").split("/").at(-1) ?? url;
  return `local-${options.gameNumber}`;
}

function positionFens(game: ParsedGame): string[] {
  const start = new Chess(game.headers["FEN"]).fen();
  return [start, ...game.plies.map((ply) => ply.fen)];
}

function formatReport(game: ParsedGame, result: GameEvalsResult, elapsedMs: number): string {
  const pawns = result.evals.positions.map(positionPawns);
  return [
    formatHeader(game, result, elapsedMs),
    formatMoves(game, result.evals.positions),
    formatSwings(findSwings(game, pawns)),
    formatSummary(game, pawns),
  ].join("\n\n");
}

function formatHeader(game: ParsedGame, result: GameEvalsResult, elapsedMs: number): string {
  const { evals } = result;
  const source = result.fromCache ? "read from the cache" : `computed in ${(elapsedMs / 1000).toFixed(1)} s`;
  return [
    `${game.headers["White"]} - ${game.headers["Black"]}  ${game.headers["Result"]}`,
    `${evals.gameId}: ${evals.positions.length} positions, ${evals.engine}, depth ${evals.depth}, MultiPV ${evals.multiPv}, ${source}`,
  ].join("\n");
}

function formatMoves(game: ParsedGame, positions: PositionEval[]): string {
  const rows = game.plies.map((ply, index) => {
    const position = positions[index + 1]!;
    const before = positions[index]!;
    const moveNumber = `${Math.floor(index / 2) + 1}${index % 2 === 0 ? "." : "..."}`;
    return `  ${moveNumber.padEnd(6)} ${ply.san.padEnd(8)} ${lineText(position.lines[0])}  best was ${before.lines[0]?.pv[0] ?? "-"}`;
  });
  return ["MOVES (evaluation after the move, then the engine's best move in the position before)", ...rows].join("\n");
}

function findSwings(game: ParsedGame, pawns: number[]): Swing[] {
  const swings = game.plies.map((ply, index) => ({ ply: index + 1, san: ply.san, from: pawns[index]!, to: pawns[index + 1]! }));
  return swings
    .filter((swing) => Math.abs(swing.to - swing.from) >= SWING_PAWNS)
    .sort((a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from))
    .slice(0, SHOWN_SWINGS);
}

function formatSwings(swings: Swing[]): string {
  const rows = swings.map((swing) => `  ply ${String(swing.ply).padEnd(4)} ${swing.san.padEnd(8)} ${signed(swing.from)} becomes ${signed(swing.to)}`);
  return [`BIGGEST SWINGS (${SWING_PAWNS} pawns or more)`, ...(rows.length ? rows : ["  none"])].join("\n");
}

function formatSummary(game: ParsedGame, pawns: number[]): string {
  const opening = pawns.slice(1, OPENING_PLIES + 1);
  const average = opening.reduce((sum, value) => sum + value, 0) / Math.max(opening.length, 1);
  return [
    "SUMMARY",
    `  average over the first ${opening.length} plies: ${signed(average)}`,
    `  final evaluation: ${signed(pawns.at(-1) ?? 0)}, result ${game.headers["Result"]}`,
  ].join("\n");
}

// The best line's score in pawns from White's point of view, within the cap.
function positionPawns(position: PositionEval): number {
  const best = position.lines[0];
  if (!best) return 0;
  if (best.mate !== undefined) return mateSign(best.mate, position.fen) * CAP_PAWNS;
  return Math.max(-CAP_PAWNS, Math.min(CAP_PAWNS, (best.cp ?? 0) / 100));
}

// A mate of 0 means the side to move is checkmated, so the other side has won.
function mateSign(mate: number, fen: string): number {
  if (mate !== 0) return Math.sign(mate);
  return fen.split(" ")[1] === "b" ? 1 : -1;
}

function lineText(line: EngineLine | undefined): string {
  if (!line) return "   ?  ";
  if (line.mate !== undefined) return `#${line.mate}`.padStart(6);
  return signed((line.cp ?? 0) / 100).padStart(6);
}

function signed(value: number): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}`;
}
