// Every tunable of the pipeline lives here, so tuning never means hunting through the code.

export const config = {
  region: "ap-southeast-2",
  gamesPerRun: 10,
  bedrockModelId: "au.anthropic.claude-haiku-5-5",

  // LICHESS
  // Lichess asks clients to wait a full minute after a 429 before the next request.
  lichess: {
    baseUrl: "https://lichess.org",
    userAgent: "resultify-aws pipeline",
    rateLimitWaitMs: 60_000,
    maxRetries: 2,
    // A dropped connection is tried again after a short pause.
    networkRetries: 2,
    networkRetryWaitMs: 3_000,
    // The past list of `/api/broadcast/top` refuses pages after the fifth with "resource too old".
    maxTopPages: 5,
  },

  // ELITE FILTER
  // Only the events on the allow list in `elite/lists.ts` are in.
  elite: {
    // Lichess rates official broadcasts from 3 to 5, and rates every allowed event 5. Groups listed at this tier are
    // opened, so their other sections are judged too.
    groupExpandTier: 5,
    // A game whose average rating is below this is left out, such as a game from an open section of an allowed
    // event. A missing rating counts as 0.
    minAverageRating: 2500,
  },

  // RANKING
  // Games are ordered by event weight first, then stage weight, then player score.
  rank: {
    stageWeights: {
      final: 40,
      tiebreak: 30,
      semifinal: 20,
      quarterfinal: 10,
      other: 0,
    },
    ratingFloor: 2650,
    bothPlayersBonusRating: 2750,
    bothPlayersBonus: 50,
  },

  // ENGINE
  // Stockfish searches every position of a game to a fixed depth. MultiPV 2 keeps the second best line too, which
  // shows when a move was the only good one.
  engine: {
    depth: 18,
    threads: 4,
    hashMb: 256,
    multiPv: 2,
    startTimeoutMs: 15_000,
    // One position at depth 18 with two lines takes a few seconds on four threads, so a minute means the engine is
    // stuck.
    positionTimeoutMs: 60_000,
    maxRestarts: 2,
  },

  // The window `--dry` looks back over.
  dryRunDays: 28,
} as const;
