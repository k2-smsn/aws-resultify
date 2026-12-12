// How facts read on screen: names, results, dates, move labels and tier words.
import type { Result, Tier, TimeControl } from "@resultify-aws/shared";

// PGN names are written `Surname, Given`, and a reader expects `Given Surname`. A name without a comma stays.
export function displayName(name: string): string {
  const [surname, given] = name.split(",").map((part) => part.trim());
  return given ? `${given} ${surname}` : name.trim();
}

export function resultText(result: Result): string {
  return result === "1/2-1/2" ? "½-½" : result;
}

// Undefined for a draw.
export function winnerOf(result: Result): "white" | "black" | undefined {
  if (result === "1-0") return "white";
  if (result === "0-1") return "black";
  return undefined;
}

// A game date is a UTC day written `yyyy-mm-dd`. It reads as `Tue 8 Dec`, with the year only when it is not the
// current one.
export function dateLabel(date: string, today: Date): string {
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime())) return date;
  const sameYear = day.getUTCFullYear() === today.getUTCFullYear();
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: "UTC",
  }).format(day);
}

// The masthead date, such as `Saturday, 12 December 2026`, in the reader's own time zone.
export function longDate(today: Date): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
    today,
  );
}

// The reader's own day as `yyyy-mm-dd`, the machine form of `longDate`.
export function localDay(today: Date): string {
  return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(today);
}

// The move with its number, read from the position before it: `26.Kd2` for White, `26...Rxe2` for Black.
export function moveLabel(fenBefore: string, move: string): string {
  const [, side, , , , fullMove] = fenBefore.split(" ");
  const number = fullMove ?? "";
  return side === "b" ? `${number}...${move}` : `${number}.${move}`;
}

// The time control is shown only when it is not classical.
export function timeControlTag(timeControl: TimeControl): string | undefined {
  return timeControl === "classical" ? undefined : timeControl[0]!.toUpperCase() + timeControl.slice(1);
}

export const TIER_WORDS: Record<Tier, string> = {
  grey: "Skip",
  blue: "Solid",
  green: "Interesting",
  gold: "Must read",
};

// The must-read tier, which the Home filter keeps.
export const MUST_READ: Tier = "gold";
