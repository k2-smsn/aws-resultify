// Types the planner passes between finding, filtering and ranking games.
import type { Player, Result } from "@resultify-aws/shared";
import type { EventDecision } from "../elite/judge-event";
import type { Stage } from "../rank/stage";

// A time window in Unix milliseconds, from `since` up to but not including `until`.
export interface Window {
  since: number;
  until: number;
}

export interface JudgedTour {
  id: string;
  name: string;
  tier: number | undefined;
  url: string;
  // The FIDE rating category Lichess lists for the tour, such as "standard" or "rapid". Undefined when not listed.
  fideTc: string | undefined;
  decision: EventDecision;
}

// A finished game from an elite event, before ranking.
export interface Candidate {
  gameId: string;
  tourId: string;
  tourName: string;
  // The event page on Lichess. Empty when unknown.
  tourUrl: string;
  roundId: string;
  roundName: string;
  date: string;
  white: Player;
  black: Player;
  result: Result;
  timeControlTag: string | undefined;
  fideTc: string | undefined;
  lichessUrl: string;
  eventWeight: number;
  // The game as Lichess sent it, moves included.
  pgn: string;
}

export interface RankedCandidate extends Candidate {
  stage: Stage;
  playerScore: number;
}

export interface CandidateSearch {
  tours: JudgedTour[];
  candidates: Candidate[];
  // False when Lichess failed to answer for at least one round, so the next run must look at the same window again.
  complete: boolean;
  failures: string[];
}
