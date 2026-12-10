// Prints one analysed game for the local runs: tier, score, opening and each section with its facts, then the
// written text when there is any, so both can be checked by eye.
import type { Game, Section } from "@resultify-aws/shared";
import { moveLabel } from "../chess/san";
import type { GameFacts, SectionFacts } from "../facts/types";

export function printGame(facts: GameFacts, game: Game): void {
  console.log([...factLines(facts), ...textLines(game)].join("\n"));
}

function factLines(facts: GameFacts): string[] {
  const { game, score, opening } = facts;
  const parts = Object.entries(score.parts).map(([name, value]) => `${name} ${Math.round(value)}`).join(", ");
  return [
    `  ${game.tier.toUpperCase()} ${score.total}${score.shortDraw ? " (short draw)" : ""}  ${game.result}  ${game.white.name} - ${game.black.name}`,
    `  ${game.eventName} | ${game.stage} | ${game.timeControl} | ${game.readMinutes} min read`,
    `  score: ${parts}`,
    `  opening: ${opening.eco ?? "?"} ${opening.name ?? "unnamed"}, ${opening.bookPlies} plies of theory${opening.outOfBookPly ? `, out of book at ply ${opening.outOfBookPly}` : ""}`,
    ...facts.sections.map(sectionLine),
  ];
}

function sectionLine(section: SectionFacts): string {
  const { ply } = section;
  const chances = `${percent(ply.chanceBefore)} to ${percent(ply.chanceAfter)}`;
  const best = ply.playedBest || !ply.bestSan ? "" : `, best ${ply.bestSan}`;
  const clock = ply.clockSeconds === undefined ? "" : `, clock ${Math.floor(ply.clockSeconds / 60)}:${String(Math.floor(ply.clockSeconds % 60)).padStart(2, "0")}`;
  const tags = section.tags.length ? ` [${section.tags.join(", ")}]` : "";
  return `    ${section.kind.padEnd(8)} ${moveLabel(ply.ply, ply.san).padEnd(12)} ${ply.mover} ${chances}${best}${clock}${tags}`;
}

function percent(chance: number): string {
  return `${Math.round(chance * 100)}%`;
}

// Empty for a facts-only game.
function textLines(game: Game): string[] {
  if (!game.verdict) return [];
  return [
    "",
    `  VERDICT ${game.verdict}`,
    `  KEYWORDS ${game.keywords.map((keyword) => keyword.text).join(", ")}`,
    ...game.sections.flatMap(sectionText),
  ];
}

function sectionText(section: Section): string[] {
  return ["", `  ${moveLabel(section.ply, section.move ?? "")}  ${section.title}`, `  ${section.body}`];
}
