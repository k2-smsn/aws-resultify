// What the site covers and how it rates games, as the masthead and the footer tell the reader. The events follow the
// allow list in `pipeline/src/elite/lists.ts`, and the tier lines follow the score in
// `pipeline/src/facts/score-game.ts`.
import type { Tier } from "@resultify-aws/shared";

export const COVERED_EVENTS = [
  "World Championship",
  "Candidates",
  "World Cup",
  "World Rapid & Blitz",
  "Tata Steel Masters",
  "Grand Chess Tour",
  "Esports World Cup",
  "MOVE Cup",
  "Speed Chess Championship",
] as const;

export const ABOUT_SITE =
  "The top games of elite international chess, checked by the Stockfish engine and told in plain words by AI, " +
  "each in under 2 minutes. A rating from Skip to Must read tells you which games deserve your time.";

// How the site works, for the footer.
export const HOW_IT_WORKS =
  "Every hour, Resultify reads the rounds that just finished at the top events, picks the games worth knowing and " +
  "tells each one in a few short sections, with the boards that matter.";

// The tiers from the best down, each with what it means for the reader.
export const TIER_MEANINGS: { tier: Tier; meaning: string }[] = [
  { tier: "gold", meaning: "Make time for it: big swings, a sacrifice or an only move, often on a big stage." },
  { tier: "green", meaning: "A real fight with at least one moment worth seeing on the board." },
  { tier: "blue", meaning: "Well played and worth a look, with fewer turning points." },
  { tier: "grey", meaning: "Quiet or short, such as an early draw. The summary tells the story." },
];
