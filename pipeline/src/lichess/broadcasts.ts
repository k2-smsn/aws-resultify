// Single Lichess Broadcast API reads.
import { lichessJson, lichessText } from "./http";
import type { RoundDetail, TopPage, TourDetail } from "./types";

export function getTopPage(page: number): Promise<TopPage> {
  return lichessJson<TopPage>(`/api/broadcast/top?page=${page}`);
}

export function getTour(tourId: string): Promise<TourDetail> {
  return lichessJson<TourDetail>(`/api/broadcast/${tourId}`);
}

export function getTourPgn(tourId: string): Promise<string> {
  return lichessText(`/api/broadcast/${tourId}.pgn`, "application/x-chess-pgn");
}

// The `-` parts stand for the tour and round slugs, which Lichess ignores when the round id is given.
export function getRound(roundId: string): Promise<RoundDetail> {
  return lichessJson<RoundDetail>(`/api/broadcast/-/-/${roundId}`);
}

export function getRoundPgn(roundId: string): Promise<string> {
  return lichessText(`/api/broadcast/round/${roundId}.pgn`, "application/x-chess-pgn");
}
