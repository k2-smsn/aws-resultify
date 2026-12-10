// Decides whether a Lichess broadcast is one of the elite events on the allow list, and says why.
// Variant rules come first, so a chess variant section of an allowed event stays out.
import { ALLOW_LIST, VARIANT_RULES } from "./lists";

export interface EventDecision {
  elite: boolean;
  reason: string;
  // The ranking weight of the event. 0 when it is out.
  weight: number;
}

export function judgeEvent(name: string): EventDecision {
  return matchVariantRules(name) ?? matchAllowList(name) ?? out("not on the allow list");
}

function matchVariantRules(name: string): EventDecision | undefined {
  const rule = VARIANT_RULES.find((candidate) => candidate.pattern.test(name));
  return rule && out(`rule: ${rule.reason}`);
}

function matchAllowList(name: string): EventDecision | undefined {
  const entry = ALLOW_LIST.find((candidate) => candidate.pattern.test(name));
  return entry && { elite: true, reason: `allow list: ${entry.label}`, weight: entry.weight };
}

function out(reason: string): EventDecision {
  return { elite: false, reason, weight: 0 };
}
