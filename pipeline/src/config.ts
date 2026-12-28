// Every tunable of the pipeline lives here, so tuning never means hunting through the code.

export const config = {
  region: "ap-southeast-2",
  gamesPerRun: 10,

  // LICHESS
  // Lichess asks clients to wait a full minute after a 429 before the next request.
  lichess: {
    baseUrl: "https://lichess.org",
    explorerUrl: "https://explorer.lichess.ovh",
    userAgent: "resultify-aws pipeline",
    rateLimitWaitMs: 60_000,
    maxRetries: 2,
    // A dropped connection is tried again after a short pause.
    networkRetries: 2,
    networkRetryWaitMs: 3_000,
    // The past list of `/api/broadcast/top` refuses pages after the fifth with "resource too old".
    maxTopPages: 5,
  },

  // PLANNER
  // The planner reads the rounds finished since its last complete run. The first run looks back
  // `firstLookBackHours`, and no run looks back more than `maxLookBackHours`, because only fresh games are news.
  planner: {
    firstLookBackHours: 24,
    maxLookBackHours: 72,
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
    // One thread reaches a fixed depth soonest on the analyser's 3008 MB, which give it under 2 vCPUs. More threads only
    // take turns on them: held to two cores, 4 threads took over 3 times as long as 1.
    threads: 1,
    hashMb: 256,
    multiPv: 2,
    startTimeoutMs: 15_000,
    // One position at depth 18 with two lines takes a few seconds, so a minute means the engine is stuck.
    positionTimeoutMs: 60_000,
    maxRestarts: 2,
  },

  // ANALYSER
  analyser: {
    // The engine starts no new position in the last part of the Lambda's time. It covers one position at its time limit
    // and the write of the outcome.
    reserveMs: 90_000,
  },

  // FACTS
  // Moments are found from winning chances, not raw centipawns, so a swing in a position that is already lost
  // counts for little. A chance is a number from 0 to 1 for the side named.
  facts: {
    // Lichess turns centipawns into a winning chance with `1 / (1 + exp(-k * cp))`, clamped to 10 pawns.
    chanceSlope: 0.00368208,
    cpClamp: 1000,
    // Chance losses that make a move a mistake or a blunder. They match the Lichess analysis, which uses 0.2 and 0.3 on
    // a scale from -1 to 1.
    mistakeLoss: 0.1,
    blunderLoss: 0.15,
    // A game has turned at the move after which the side ahead climbed from below `turningFrom` to stay at or above
    // `turningHold` until the end.
    turningHold: 0.75,
    turningFrom: 0.6,
    // A move is the only one when the best line keeps at least `onlyMoveFloor` and the second line is at least
    // `onlyMoveGap` worse.
    onlyMoveFloor: 0.35,
    onlyMoveGap: 0.2,
    // A sacrifice leaves the mover at least this many points of material down after each of their next two moves, and loses no more than
    // `sacrificeMaxLoss` of the mover's chance.
    sacrificePoints: 2,
    sacrificeMaxLoss: 0.06,
    sacrificeFloor: 0.3,
    // A side at or above this chance has won already, so giving material back is not a sacrifice, and a clock running
    // low in a game already decided is not time trouble worth telling.
    decidedChance: 0.9,
    // A clock under this many seconds after a move is time trouble.
    timeTroubleSeconds: { classical: 300, rapid: 60, blitz: 15, armageddon: 15 },
    maxMoments: 8,
    // A long defence can be a string of only moves. A game keeps this many moments that are nothing but an only move,
    // the strongest ones, so they neither fill the sections nor the drama score.
    maxPlainOnlyMoves: 2,
    // A moment matters by the chance it swung, plus a weight for each kind it is.
    momentWeights: {
      "turning-point": 0.5,
      sacrifice: 0.4,
      "only-move": 0.3,
      blunder: 0.3,
      mistake: 0.1,
      "time-trouble": 0.05,
    },
    // The masters explorer is asked about at most this many plies, and a position seen in fewer master games than
    // `theoryMinGames` is out of theory.
    maxBookPlies: 40,
    theoryMinGames: 1,
    // FIDE estimates a game's length as the base time plus 60 moves of increment. Up to 10 minutes is blitz and
    // under 60 is rapid. A `TimeControl` base up to 120 is read as minutes, a larger one as seconds.
    estimateMoves: 60,
    blitzMaxSeconds: 600,
    rapidMaxSeconds: 3600,
    minuteBaseMax: 120,
    // A draw shorter than this many plies is a short draw, and its score is cut by `shortDrawFactor`.
    shortDrawPlies: 50,
    shortDrawFactor: 0.3,
    // The tier score adds these parts, each up to its cap, and gives a number from 0 to 100.
    score: {
      // Points for each unit of moment importance.
      dramaPerImportance: 10,
      dramaCap: 40,
      decisive: 10,
      stageCap: 15,
      playersCap: 10,
      // The player score from the ranking that earns the full players part.
      playersFull: 150,
      sacrifice: 10,
      onlyMove: 5,
      longGamePlies: 100,
      longGame: 10,
    },
    // The lowest score of each tier above grey.
    tierFloors: { blue: 25, green: 45, gold: 65 },
    // Reading time: words for the verdict and for each section, read at this many words a minute.
    verdictWords: 40,
    sectionWords: 60,
    wordsPerMinute: 230,
  },

  // WRITER
  // Bedrock writes the verdict, the keywords and each section's title and body from the facts. The validator checks
  // the text, and a draft that breaks a rule is sent back once with its problems listed.
  writer: {
    // The Australian cross-region inference profile keeps requests inside Australia. Claude Haiku 5.5 is the target
    // model, but Bedrock does not offer it to this account yet, so the writer runs on Claude Haiku 4.5.
    modelId: "au.anthropic.claude-haiku-4-5-20251001-v1:0",
    maxTokens: 4000,
    // The SDK tries a throttled or failed call this many times in all, waiting longer after each try.
    maxAttempts: 6,
    // How many moves of each engine line the brief shows. The text may name only moves the brief shows.
    linePlies: 6,
    // The engine's preferred line is shown only when the move played lost at least this much of the mover's chance,
    // so a move nearly as good as the best is not presented as a missed chance.
    preferredMinLoss: 0.03,
    // The brief tells a side's position in words, not numbers. A side whose chance is at least `from` gets the
    // word, checked from the top down.
    chanceWords: [
      { from: 0.9, word: "winning" },
      { from: 0.7, word: "clearly better" },
      { from: 0.58, word: "slightly better" },
      { from: 0.42, word: "about equal" },
      { from: 0.3, word: "slightly worse" },
      { from: 0.1, word: "clearly worse" },
      { from: 0, word: "lost" },
    ],
    verdictSentences: { min: 1, max: 2 },
    bodySentences: { min: 2, max: 4 },
    keywords: { min: 1, max: 3 },
    keywordWords: 3,
    titleWords: 8,
  },

  // PUBLISHER
  // The publisher rebuilds the listings from the table and writes a page for each game and event, with its own head,
  // so a shared link shows the game and not the bare site.
  publish: {
    siteName: "Resultify",
    // The Home grid lists the done games of this many days, today included. Older games stay on their event page.
    homeDays: 7,
    // When those days hold fewer games than this, Home is topped up with the newest done games of `homeFillDays`.
    homeMinGames: 12,
    homeFillDays: 30,
    // The address of the local site, which the feed links to when the local runner publishes.
    localSiteUrl: "http://localhost:5173",
    // The RSS feed lists this many of the newest published games.
    feedGames: 30,
    feedDescription:
      "The top games of elite international chess, checked by Stockfish and told in plain words, each with a rating " +
      "from Skip to Must read.",
  },

  // The window `--dry` looks back over.
  dryRunDays: 28,
} as const;
