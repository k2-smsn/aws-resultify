// Turns a Lichess round name into the stage a reader sees, such as "Semifinal, Game 2" for "Semifinals | Game 2" or
// "Round 4, Tiebreak" for "Round 4 Tiebreaks". A name with no known part is shown as it is.
import { STAGE_PATTERNS, type StageKind } from "../rank/stage";

export function readerStageLabel(roundName: string): string {
  const parts = [roundPart(roundName), ...stageParts(roundName), gamePart(roundName)].filter(isText);
  return parts.length > 0 ? parts.join(", ") : roundName.trim();
}

const STAGE_WORDS: Record<Exclude<StageKind, "other">, string> = {
  final: "Final",
  semifinal: "Semifinal",
  quarterfinal: "Quarterfinal",
  tiebreak: "Tiebreak",
};

function roundPart(roundName: string): string | undefined {
  const match = /\bround\s*(\d+)/i.exec(roundName);
  return match ? `Round ${match[1]}` : undefined;
}

// Armageddon is a kind of tiebreak, but readers know it by its own name.
function stageParts(roundName: string): string[] {
  return STAGE_PATTERNS.filter(([, pattern]) => pattern.test(roundName)).map(([kind]) =>
    kind === "tiebreak" && /armageddon/i.test(roundName) ? "Armageddon" : STAGE_WORDS[kind as keyof typeof STAGE_WORDS],
  );
}

function gamePart(roundName: string): string | undefined {
  const match = /\bgame\s*(\d+)/i.exec(roundName);
  return match ? `Game ${match[1]}` : undefined;
}

function isText(part: string | undefined): part is string {
  return part !== undefined;
}
