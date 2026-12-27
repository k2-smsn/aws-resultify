// The lists behind the elite filter. Every pattern is matched against the full Lichess tour name, such as
// "FIDE World Chess Championship 2026", "Tata Steel Chess 2026 | Masters", "GCT: Sinquefield Cup 2026" or
// "Esports World Cup 2026 | Playoffs".
// Patterns are anchored to the way Lichess names each event, so look-alikes such as "Amelia Grand Chess Tour",
// "FIDE World Cup Cadets" or "German Championship Candidates" stay out.

export interface AllowEntry {
  label: string;
  pattern: RegExp;
  weight: number;
}

export interface Rule {
  reason: string;
  pattern: RegExp;
}

// ALLOW LIST
// Only these events are in. The first match gives the event its ranking weight. Women's sections, the Tata Steel
// Challengers and the Tata Steel India events are left out.
export const ALLOW_LIST: AllowEntry[] = [
  {
    label: "World Championship",
    pattern: /^FIDE World (Chess )?Championship( Match)? \d{4}\b/i,
    weight: 100,
  },
  { label: "Candidates", pattern: /^FIDE Candidates\b(?!.*\bWomen)/i, weight: 95 },
  { label: "World Cup", pattern: /^FIDE World Cup \d{4}\b/i, weight: 90 },
  // The open sections only. The team and youth championships put other words before "Championships", so they stay out.
  {
    label: "World Rapid & Blitz",
    pattern: /^FIDE World Rapid & Blitz Championships \d{4}\b(?!.*\bWomen)/i,
    weight: 85,
  },
  { label: "Tata Steel Masters", pattern: /^Tata Steel Chess \d{4}\b.*\bMasters\b/i, weight: 80 },
  {
    label: "Grand Chess Tour",
    pattern: /^GCT:|^\d{4} Grand Chess Tour\b|\| Grand Chess Tour \d{4}$/i,
    weight: 80,
  },
  // The main event only. Its Last Chance Qualifiers are open online events.
  { label: "Esports World Cup", pattern: /^Esports World Cup \d{4}\b(?!.*\bQualifier)/i, weight: 75 },
  // A rapid invitational of eight top players in Barcelona. Anchored to the start, so "Brilliant Move Cup" stays out.
  { label: "MOVE Cup", pattern: /^MOVE Cup\b/i, weight: 75 },
  // Chess.com's knockout of top players, relayed on Lichess for some rounds. Its qualifiers are open online events,
  // and the women's and junior editions start with other words, so the anchor keeps them out.
  {
    label: "Speed Chess Championship",
    pattern: /^Chess\.com Speed Chess Championship \d{4}\b(?!.*\bQualifier)/i,
    weight: 75,
  },
];

// VARIANT RULES
// These come before the allow list, because the engine and the writer only handle standard chess.
export const VARIANT_RULES: Rule[] = [
  { reason: "not standard chess", pattern: /\b(Freestyle|Fischer Random|Chess ?960|Chess9LX|Crazyhouse|Bughouse)\b/i },
];
