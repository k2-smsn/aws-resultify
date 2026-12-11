// The brief as the model reads it: the game first, then one block per section with what the engine says.
import type { Player } from "@resultify-aws/shared";
import { config } from "../config";
import { moveLabel } from "../chess/san";
import type { GameFacts, OpeningFacts, SectionFacts, Side } from "../facts/types";
import type { BoardEnding } from "../chess/ending";
import type { MoveRef, SectionContext } from "./types";

export function renderBrief(facts: GameFacts, contexts: SectionContext[], ending: BoardEnding | undefined): string {
  return [
    gameBlock(facts, ending),
    "SECTIONS",
    `Write exactly ${facts.sections.length} sections, in this order.`,
    ...facts.sections.map((section, index) => sectionBlock(facts, section, contexts[index]!, index + 1)),
  ].join("\n\n");
}

function gameBlock(facts: GameFacts, ending: BoardEnding | undefined): string {
  const { game } = facts;
  return [
    "GAME",
    `White: ${playerLine(game.white)}`,
    `Black: ${playerLine(game.black)}`,
    `Event: ${game.eventName}, ${game.stage}`,
    `Time control: ${game.timeControl}`,
    `Result: ${resultLine(facts)}`,
    `Ending: ${endingLine(ending)}`,
    `Opening: ${openingLine(facts.opening, facts.moves)}`,
    `Moves: ${movetext(facts.moves)}`,
  ].join("\n");
}

function playerLine(player: Player): string {
  const details = [player.title, player.rating].filter((detail) => detail !== undefined);
  return details.length ? `${player.name} (${details.join(", ")})` : player.name;
}

function resultLine(facts: GameFacts): string {
  const { game, moves } = facts;
  const length = `after ${Math.ceil(moves.length / 2)} moves`;
  if (game.result === "1-0") return `1-0, White (${game.white.name}) won ${length}.`;
  if (game.result === "0-1") return `0-1, Black (${game.black.name}) won ${length}.`;
  return `1/2-1/2, a draw ${length}.`;
}

function endingLine(ending: BoardEnding | undefined): string {
  if (ending) return `${ending} on the board after the last move.`;
  return "not shown on the board. It was a resignation, a draw by agreement or a loss on time, and the brief does not say which, so do not say how the game ended beyond the result.";
}

function openingLine(opening: OpeningFacts, moves: string[]): string {
  const name = opening.name ? `${opening.name}${opening.eco ? ` (${opening.eco})` : ""}.` : "Not named.";
  const ply = opening.outOfBookPly;
  const novelty = ply === undefined ? "" : ` The first move never seen in master games: ${moveLabel(ply, moves[ply - 1]!)}.`;
  return `${name}${novelty}`;
}

// Every move is numbered, for the same reason as in `lineText`.
function movetext(moves: string[]): string {
  return moves.map((san, index) => moveLabel(index + 1, san)).join(" ");
}

function sectionBlock(facts: GameFacts, section: SectionFacts, context: SectionContext, number: number): string {
  const { ply } = section;
  const mover = sideName(ply.mover);
  const last = ply.ply === facts.moves.length;
  return [
    `Section ${number} (${section.kind}): ${moveLabel(ply.ply, ply.san)} by ${mover} (${playerOf(facts, ply.mover).name}).`,
    `Before the move ${mover} was ${chanceWord(ply.chanceBefore)}. After it ${mover} was ${chanceWord(ply.chanceAfter)}.`,
    ...materialLine(mover, ply.materialBefore, context.materialSettled),
    ...lineText("The engine preferred", context.best),
    ...lineText(last ? "The game ended here, so this engine line was never played" : "The engine's line after the move", context.reply),
    ...clockLine(mover, section.tags.includes("time-trouble") ? ply.clockSeconds : undefined),
    `Tags: ${section.tags.length ? section.tags.join(", ") : "none"}.`,
  ].join("\n");
}

function sideName(side: Side): string {
  return side === "white" ? "White" : "Black";
}

function playerOf(facts: GameFacts, side: Side): Player {
  return side === "white" ? facts.game.white : facts.game.black;
}

function chanceWord(chance: number): string {
  return config.writer.chanceWords.find((entry) => chance >= entry.from)!.word;
}

// Told only when one side is ahead in material. The balance after is taken once the captures that followed are
// over, so an exchange in progress is not told as material won or lost.
function materialLine(mover: string, before: number, after: number): string[] {
  if (before === 0 && after === 0) return [];
  return [`Material for ${mover}: ${materialWord(before)} before the move, ${materialWord(after)} once the captures that followed were over.`];
}

function materialWord(points: number): string {
  if (points === 0) return "even";
  const amount = Math.abs(points);
  return `${amount} ${amount === 1 ? "point" : "points"} ${points > 0 ? "up" : "down"}`;
}

// Every move carries its own number, Black's too, such as `63...Qb2+ 64.Kf1 64...h3`. In the usual shorthand a Black
// move after a White one has no number, and the model then guesses it and often guesses wrong.
function lineText(intro: string, line: MoveRef[]): string[] {
  if (line.length === 0) return [];
  return [`${intro}: ${line.map((ref) => ref.label).join(" ")}`];
}

// Shown only for time trouble, because a clock anywhere else invites guesses about the players' time.
function clockLine(mover: string, seconds: number | undefined): string[] {
  if (seconds === undefined) return [];
  return [`${mover}'s clock after the move: ${clockText(seconds)}.`];
}

function clockText(seconds: number): string {
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = String(whole % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}
