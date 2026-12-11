// The queue between the planner and the analyser. Each message is one candidate game, moves included, so the
// analyser needs no call to Lichess to read the game.
import type { Candidate } from "../planner/types";

export interface GameQueue {
  send(candidate: Candidate): Promise<void>;
}

export function messageOf(candidate: Candidate): string {
  return JSON.stringify(candidate);
}

export function candidateOf(message: string): Candidate {
  const candidate = JSON.parse(message) as Candidate;
  if (!candidate.gameId || !candidate.pgn) throw new Error("A queue message must carry a game id and its PGN.");
  return candidate;
}
