// Data contracts shared by the pipeline and the site.
// Code fills every fact. The writer fills only the verdict, the keywords and each section's title and body.

export const TIERS = ["grey", "blue", "green", "gold"] as const;
export type Tier = (typeof TIERS)[number];

// The word a reader sees for each tier, on the site and in the feed.
export const TIER_WORDS: Record<Tier, string> = {
  grey: "Skip",
  blue: "Solid",
  green: "Interesting",
  gold: "Must read",
};

export type Result = "1-0" | "0-1" | "1/2-1/2";
export type TimeControl = "classical" | "rapid" | "blitz" | "armageddon";

export interface Player {
  name: string;
  rating?: number;
  title?: string;
  fed?: string;
}

export interface Keyword {
  text: string;
  tier: Tier;
}

// A game has at most 10 sections: one opening, up to 8 moments and one finish.
export interface Section {
  kind: "opening" | "moment" | "finish";
  title: string;
  body: string;
  ply: number;
  fen: string;
  move?: string;
  arrow?: [string, string];
}

export interface Game {
  id: string;
  eventId: string;
  eventName: string;
  date: string;
  round: string;
  stage: string;
  white: Player;
  black: Player;
  result: Result;
  timeControl: TimeControl;
  tier: Tier;
  readMinutes: number;
  verdict: string;
  keywords: Keyword[];
  sections: Section[];
  lichessUrl: string;
}

// The board of a game's key moment, for the small board on a game card.
export interface KeyBoard {
  fen: string;
  move?: string;
  arrow?: [string, string];
}

// The fields a game card needs, so listings stay small. A summary written before key boards existed has none.
export type GameSummary = Omit<Game, "sections" | "keywords"> & { key?: KeyBoard };

// The section that stands for the whole game: its first turning point, or its last section when it had none.
export function keySection(game: Pick<Game, "sections">): Section | undefined {
  return game.sections.find((section) => section.kind === "moment") ?? game.sections.at(-1);
}

export interface EventSummary {
  id: string;
  name: string;
  lichessUrl: string;
  tier: Tier;
  games: GameSummary[];
}

export interface Index {
  generatedAt: string;
  games: GameSummary[];
}
