// Reads the stage of a game from its Lichess round name, such as "Final", "Semifinals | Game 2" or "Round 5".
import { config } from "../config";

export type StageKind = keyof typeof config.rank.stageWeights;

export interface Stage {
  kind: StageKind;
  label: string;
  weight: number;
}

// A round that names several stages, such as "Final Tiebreaks", takes the heaviest one.
export function stageOf(roundName: string): Stage {
  const kinds = matchingKinds(roundName);
  const kind = heaviest(kinds);
  return { kind, label: roundName.trim(), weight: config.rank.stageWeights[kind] };
}

export const STAGE_PATTERNS: [StageKind, RegExp][] = [
  ["semifinal", /\bsemi[- ]?finals?\b/i],
  ["quarterfinal", /\bquarter[- ]?finals?\b/i],
  ["final", /(?<!semi[- ]?|quarter[- ]?)\bfinals?\b/i],
  ["tiebreak", /\btie[- ]?breaks?\b|\barmageddon\b|\bplay[- ]?offs?\b/i],
];

function matchingKinds(roundName: string): StageKind[] {
  return STAGE_PATTERNS.filter(([, pattern]) => pattern.test(roundName)).map(([kind]) => kind);
}

function heaviest(kinds: StageKind[]): StageKind {
  const weights = config.rank.stageWeights;
  return kinds.reduce<StageKind>((best, kind) => (weights[kind] > weights[best] ? kind : best), "other");
}
