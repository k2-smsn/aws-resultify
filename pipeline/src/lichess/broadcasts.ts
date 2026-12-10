// Single Lichess Broadcast API reads.
import { lichessJson, lichessText } from "./http";
import type { TopPage, TourDetail } from "./types";

export function getTopPage(page: number): Promise<TopPage> {
  return lichessJson<TopPage>(`/api/broadcast/top?page=${page}`);
}

export function getTour(tourId: string): Promise<TourDetail> {
  return lichessJson<TourDetail>(`/api/broadcast/${tourId}`);
}

export function getTourPgn(tourId: string): Promise<string> {
  return lichessText(`/api/broadcast/${tourId}.pgn`, "application/x-chess-pgn");
}
