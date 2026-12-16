// Downloads the elite tours that have rounds finished inside the window and keeps the games worth reading.
// One PGN for the whole tour is fetched instead of one for each round, because Lichess rate limits round downloads
// after a few dozen requests. A tour Lichess fails to send is listed as a failure instead of stopping the run.
import { isLichessUrl, isSafeId, type Player, type Result } from "@resultify-aws/shared";
import { readHeaders, splitPgn, type Headers } from "../chess/pgn";
import { config } from "../config";
import { getTour, getTourPgn } from "../lichess/broadcasts";
import type { LichessRound } from "../lichess/types";
import type { Candidate, JudgedTour, Window } from "./types";

export interface CollectedGames {
  candidates: Candidate[];
  failures: string[];
}

export async function collectGames(tours: JudgedTour[], window: Window): Promise<CollectedGames> {
  const results: CollectedGames[] = [];
  for (const tour of tours) results.push(await collectTour(tour, window));
  return mergeResults(results);
}

async function collectTour(tour: JudgedTour, window: Window): Promise<CollectedGames> {
  try {
    const rounds = await fetchRoundsInWindow(tour.id, window);
    const games = rounds.size === 0 ? [] : splitPgn(await getTourPgn(tour.id));
    return { candidates: gamesInRounds(games, tour, rounds), failures: [] };
  } catch (error) {
    return { candidates: [], failures: [`tour ${tour.id} ${tour.name}: ${errorText(error)}`] };
  }
}

function mergeResults(results: CollectedGames[]): CollectedGames {
  return {
    candidates: results.flatMap((result) => result.candidates),
    failures: results.flatMap((result) => result.failures),
  };
}

async function fetchRoundsInWindow(tourId: string, window: Window): Promise<Map<string, LichessRound>> {
  const detail = await getTour(tourId);
  const inWindow = detail.rounds.filter((round) => finishedInWindow(round, window));
  return new Map(inWindow.map((round) => [round.id, round]));
}

function finishedInWindow(round: LichessRound, window: Window): boolean {
  const finishedAt = round.finishedAt ?? (round.finished ? round.startsAt : undefined);
  return finishedAt !== undefined && finishedAt >= window.since && finishedAt < window.until;
}

// Turns the games of a tour or round PGN into candidates. A game whose round is not in `rounds` is left out.
export function gamesInRounds(games: string[], tour: JudgedTour, rounds: Map<string, LichessRound>): Candidate[] {
  return games.flatMap((pgn) => {
    const headers = readHeaders(pgn);
    const round = rounds.get(roundIdOf(headers));
    return (round && toCandidate(headers, pgn, tour, round)) ?? [];
  });
}

// The `BroadcastURL` tag ends with the round id, as in `.../round-10/TaN5qxYY`.
function roundIdOf(headers: Headers): string {
  return lastPathPart(headers["BroadcastURL"] ?? "");
}

// Unfinished games, chess variants, games from a set position, games with an engine player and games below the
// rating floor are left out.
function toCandidate(headers: Headers, pgn: string, tour: JudgedTour, round: LichessRound): Candidate | undefined {
  const result = readResult(headers["Result"]);
  const lichessUrl = headers["GameURL"] ?? headers["Site"] ?? "";
  const white = readPlayer(headers, "White");
  const black = readPlayer(headers, "Black");
  if (!result || !isStandardGame(headers) || hasEnginePlayer(headers)) return undefined;
  if (!isTrustedSource(lichessUrl, tour) || !isStrongEnough(white, black)) return undefined;
  return {
    gameId: lastPathPart(lichessUrl),
    tourId: tour.id,
    tourName: tour.name,
    tourUrl: isLichessUrl(tour.url) ? tour.url : "",
    roundId: round.id,
    roundName: round.name,
    date: gameDate(round, headers),
    white,
    black,
    result,
    timeControlTag: headers["TimeControl"],
    fideTc: tour.fideTc,
    lichessUrl,
    eventWeight: tour.decision.weight,
    pgn,
  };
}

function readResult(tag: string | undefined): Result | undefined {
  return tag === "1-0" || tag === "0-1" || tag === "1/2-1/2" ? tag : undefined;
}

// The game link must point to Lichess, and the game and tour ids must be safe to use as keys and paths, because
// broadcast PGN tags are typed by the broadcaster.
function isTrustedSource(lichessUrl: string, tour: JudgedTour): boolean {
  return isLichessUrl(lichessUrl) && isSafeId(lastPathPart(lichessUrl)) && isSafeId(tour.id);
}

function isStandardGame(headers: Headers): boolean {
  const variant = headers["Variant"];
  return (variant === undefined || variant === "Standard") && headers["FEN"] === undefined;
}

function hasEnginePlayer(headers: Headers): boolean {
  return headers["WhiteTitle"] === "BOT" || headers["BlackTitle"] === "BOT";
}

function isStrongEnough(white: Player, black: Player): boolean {
  return ((white.rating ?? 0) + (black.rating ?? 0)) / 2 >= config.elite.minAverageRating;
}

function lastPathPart(url: string): string {
  return url.replace(/\/+$/, "").split("/").at(-1) ?? url;
}

// The round start is the reliable date. The PGN date tag is a fallback, written as `2026.12.05`.
function gameDate(round: LichessRound, headers: Headers): string {
  if (round.startsAt !== undefined) return new Date(round.startsAt).toISOString().slice(0, 10);
  return (headers["UTCDate"] ?? headers["Date"] ?? "").replaceAll(".", "-");
}

function readPlayer(headers: Headers, side: "White" | "Black"): Player {
  const player: Player = { name: headers[side] ?? "?" };
  const rating = Number(headers[`${side}Elo`]);
  const title = headers[`${side}Title`];
  const fed = headers[`${side}Fed`];
  if (Number.isFinite(rating) && rating > 0) player.rating = rating;
  if (title) player.title = title;
  if (fed) player.fed = fed;
  return player;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
