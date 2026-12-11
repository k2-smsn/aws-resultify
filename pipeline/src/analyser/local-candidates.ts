// Candidates for the local runner, read from one Lichess round or from a PGN file.
// A round must belong to an elite event, so it gets the same filter and ranking as the planner. A PGN file is a
// check tool and skips the allow list, but its games still pass the result, variant and rating rules.
import { readFile } from "node:fs/promises";
import { readHeaders, splitPgn, type Headers } from "../chess/pgn";
import { config } from "../config";
import { getRound, getRoundPgn } from "../lichess/broadcasts";
import type { LichessRound } from "../lichess/types";
import { gamesInRounds } from "../planner/collect-games";
import { judgeTour } from "../planner/judge-tours";
import type { Candidate, JudgedTour } from "../planner/types";
import { rankGames } from "../rank/rank-games";

export interface CandidateOptions {
  round: string | undefined;
  pgn: string | undefined;
  gameNumber: number;
}

export function chooseCandidates(options: CandidateOptions): Promise<Candidate[]> {
  if (options.round) return roundCandidates(options.round);
  if (options.pgn) return fileCandidates(options.pgn, options.gameNumber);
  throw new Error("Pass --round <id> or --pgn <file>.");
}

export async function roundCandidates(roundId: string): Promise<Candidate[]> {
  const detail = await getRound(roundId);
  const tour = requireElite(judgeTour(detail.tour));
  const games = splitPgn(await getRoundPgn(roundId));
  const candidates = gamesInRounds(games, tour, new Map([[detail.round.id, detail.round]]));
  return rankGames(candidates).slice(0, config.gamesPerRun);
}

export async function fileCandidates(path: string, gameNumber: number): Promise<Candidate[]> {
  const pgn = requireGame(splitPgn(await readFile(path, "utf8")), path, gameNumber);
  const headers = readHeaders(pgn);
  const round = localRound(headers);
  return gamesInRounds([pgn], localTour(headers), new Map([[round.id, round]]));
}

function requireElite(tour: JudgedTour): JudgedTour {
  if (!tour.decision.elite) throw new Error(`${tour.name} is not an elite event (${tour.decision.reason}).`);
  return tour;
}

function requireGame(games: string[], path: string, gameNumber: number): string {
  const pgn = games[gameNumber - 1];
  if (!pgn) throw new Error(`${path} has ${games.length} games, so game ${gameNumber} does not exist.`);
  return pgn;
}

function localTour(headers: Headers): JudgedTour {
  const name = headers["BroadcastName"] ?? headers["Event"] ?? "Local file";
  return { id: "local", name, tier: undefined, url: "", fideTc: undefined, decision: { elite: true, reason: "local file", weight: 0 } };
}

// The `BroadcastURL` tag ends with the round slug and id, as in `.../round-10/TaN5qxYY`. Without it the round is
// named from the `Round` tag.
function localRound(headers: Headers): LichessRound {
  const parts = (headers["BroadcastURL"] ?? "").replace(/\/+$/, "").split("/");
  const id = parts.at(-1) ?? "";
  const slug = parts.at(-2) ?? "";
  const name = slug ? slugToName(slug) : `Round ${(headers["Round"] ?? "?").split(".")[0]}`;
  const startsAt = Date.parse(`${(headers["UTCDate"] ?? headers["Date"] ?? "").replaceAll(".", "-")}T00:00:00Z`);
  return { id, name, slug, url: headers["BroadcastURL"] ?? "", ...(Number.isFinite(startsAt) ? { startsAt } : {}) };
}

function slugToName(slug: string): string {
  const words = slug.split("-").join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
