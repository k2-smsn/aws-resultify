// The parts of the Lichess Broadcast API answers the pipeline reads. Times are Unix milliseconds.

export interface LichessTour {
  id: string;
  name: string;
  slug: string;
  url: string;
  tier?: number;
  dates?: number[];
  // `fideTC` is the FIDE rating category, such as "standard", "rapid" or "blitz".
  info?: { format?: string; tc?: string; fideTC?: string };
}

export interface LichessRound {
  id: string;
  name: string;
  slug: string;
  url: string;
  startsAt?: number;
  finishedAt?: number;
  finished?: boolean;
}

export interface TopEntry {
  tour: LichessTour;
  round?: LichessRound;
  // The group name, such as "London Chess Classic 2026", when the tour is one section of a larger event.
  group?: string;
}

export interface TopPage {
  active: TopEntry[];
  past: { currentPage: number; nextPage: number | null; currentPageResults: TopEntry[] };
}

export interface TourDetail {
  tour: LichessTour;
  rounds: LichessRound[];
  group?: { id: string; name: string; tours: { id: string; name: string }[] };
}

export interface RoundDetail {
  round: LichessRound;
  tour: LichessTour;
}

// A position in the masters opening explorer. The counts are master games that reached it.
export interface ExplorerPosition {
  white: number;
  draws: number;
  black: number;
  // Null when the position has no opening name of its own.
  opening: { eco: string; name: string } | null;
}
