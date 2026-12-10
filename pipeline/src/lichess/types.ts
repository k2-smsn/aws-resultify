// The parts of the Lichess Broadcast API answers the pipeline reads. Times are Unix milliseconds.

export interface LichessTour {
  id: string;
  name: string;
  slug: string;
  url: string;
  tier?: number;
  dates?: number[];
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
