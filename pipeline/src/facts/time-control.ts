// Sorts a game into classical, rapid, blitz or armageddon. The FIDE category Lichess lists for the tour is the most
// reliable source. Without it, the length of the game is estimated from the first clocks, or from the `TimeControl`
// tag, which organisers write in many forms, such as `5400+30`, `15+10` or `120'/40m + 30'/end`.
import type { TimeControl } from "@resultify-aws/shared";
import type { Ply } from "../chess/parse-game";
import { config } from "../config";

export interface TimeControlInput {
  fideTc: string | undefined;
  tag: string | undefined;
  roundName: string;
  plies: Ply[];
}

// A game with no hint at all counts as classical, the usual format of the allowed events. The clocks of the game
// overrule the category when they show a faster game, because some online events, such as the Esports World Cup,
// are listed as standard although they are played at 10 minutes.
export function classifyTimeControl(input: TimeControlInput): TimeControl {
  if (isArmageddon(input)) return "armageddon";
  const category = fromFideCategory(input.fideTc);
  if (category !== undefined) return fasterOf(category, fromClocks(input));
  const estimate = estimateSeconds(input.tag, input.plies);
  return estimate === undefined ? "classical" : fromEstimate(estimate);
}

const FIDE_CATEGORIES: Record<string, TimeControl> = { standard: "classical", rapid: "rapid", blitz: "blitz" };

// Slowest first.
const SPEEDS: TimeControl[] = ["classical", "rapid", "blitz"];

function fasterOf(category: TimeControl, clocked: TimeControl | undefined): TimeControl {
  if (clocked === undefined) return category;
  return SPEEDS.indexOf(clocked) > SPEEDS.indexOf(category) ? clocked : category;
}

// The speed the first clocks show, with the increment of the tag. Undefined when the game has no clocks.
function fromClocks(input: TimeControlInput): TimeControl | undefined {
  const increment = parseTag(input.tag)?.increment ?? 0;
  const base = baseFromClocks(input.plies, increment);
  return base === undefined ? undefined : fromEstimate(base + config.facts.estimateMoves * increment);
}

function isArmageddon(input: TimeControlInput): boolean {
  return /armageddon/i.test(input.roundName) || /armageddon/i.test(input.tag ?? "");
}

function fromFideCategory(fideTc: string | undefined): TimeControl | undefined {
  return fideTc === undefined ? undefined : FIDE_CATEGORIES[fideTc.toLowerCase()];
}

function fromEstimate(seconds: number): TimeControl {
  const { blitzMaxSeconds, rapidMaxSeconds } = config.facts;
  if (seconds <= blitzMaxSeconds) return "blitz";
  return seconds < rapidMaxSeconds ? "rapid" : "classical";
}

function estimateSeconds(tag: string | undefined, plies: Ply[]): number | undefined {
  const parsed = parseTag(tag);
  const increment = parsed?.increment ?? 0;
  const base = baseFromClocks(plies, increment) ?? parsed?.base;
  return base === undefined ? undefined : base + config.facts.estimateMoves * increment;
}

// The first number is the base time and a number after `+` is the increment in seconds. A move count before `/`,
// as in `40/5400+30`, is skipped.
function parseTag(tag: string | undefined): { base: number; increment: number | undefined } | undefined {
  const match = /^\s*(?:\d+\/)?(\d+)(?:\+(\d+))?/.exec(tag ?? "");
  if (!match) return undefined;
  const base = Number(match[1]);
  return { base: base <= config.facts.minuteBaseMax ? base * 60 : base, increment: match[2] ? Number(match[2]) : undefined };
}

// The clocks after the first move of each side, less the increment, rounded to the minute.
function baseFromClocks(plies: Ply[], increment: number): number | undefined {
  const clocks = plies.slice(0, 2).flatMap((ply) => (ply.clockSeconds === undefined ? [] : [ply.clockSeconds]));
  if (clocks.length === 0) return undefined;
  return Math.round((Math.max(...clocks) - increment) / 60) * 60;
}
