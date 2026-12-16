// The queue between the planner and the analyser. Each message is one candidate game, moves included, so the
// analyser needs no call to Lichess to read the game.
import { isLichessUrl, isSafeId } from "@resultify-aws/shared";
import type { Candidate } from "../planner/types";

export interface GameQueue {
  send(candidate: Candidate): Promise<void>;
}

export function messageOf(candidate: Candidate): string {
  return JSON.stringify(candidate);
}

// A message is checked before any of it is used, because its ids become keys and paths and its link reaches the
// site. A message that fails moves to the dead-letter queue after its retries.
export function candidateOf(message: string): Candidate {
  const candidate = JSON.parse(message) as Partial<Candidate>;
  checkIds(candidate);
  checkMoves(candidate);
  checkLink(candidate);
  return candidate as Candidate;
}

function checkIds(candidate: Partial<Candidate>): void {
  if (!isSafeId(candidate.gameId)) throw new Error("A queue message must carry a game id of letters, digits, _ and -.");
  if (!isSafeId(candidate.tourId)) throw new Error("A queue message must carry a tour id of letters, digits, _ and -.");
}

function checkMoves(candidate: Partial<Candidate>): void {
  if (typeof candidate.pgn !== "string" || candidate.pgn === "") throw new Error("A queue message must carry its PGN.");
}

function checkLink(candidate: Partial<Candidate>): void {
  if (!isLichessUrl(candidate.lichessUrl)) throw new Error("A queue message must carry a Lichess game link.");
  if (candidate.tourUrl !== "" && !isLichessUrl(candidate.tourUrl)) {
    throw new Error("A queue message must carry a Lichess event link or an empty one.");
  }
}
