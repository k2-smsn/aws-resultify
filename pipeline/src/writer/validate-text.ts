// Checks the model's text against the brief. Every problem is a sentence the model can act on, and an empty list
// means the text can be published. A move is real when it is a move of the game or of an engine line in the brief,
// and a move written with a number must have the number it has there.
import { config } from "../config";
import { findMoveMentions, type MoveMention } from "./move-mentions";
import type { AllowedMoves, GameBrief, SectionText, WriterText } from "./types";

export function findProblems(text: WriterText, brief: GameBrief): string[] {
  return [
    ...verdictProblems(text.verdict),
    ...keywordProblems(text.keywords),
    ...sectionCountProblems(text.sections, brief.sectionCount),
    ...text.sections.flatMap((section, index) => sectionProblems(section, index + 1)),
    ...moveProblems(textFields(text), brief.allowed),
    ...endingProblems(textFields(text), brief),
  ];
}

// Words that say how a game ended off the board, which the brief never knows.
const OFF_BOARD_ENDING = /\b(resign\w*|agreed|agreement|flag\w*|on time|timed? out)\b/i;

interface TextField {
  name: string;
  text: string;
}

function verdictProblems(verdict: string): string[] {
  const { min, max } = config.writer.verdictSentences;
  return countProblems("The verdict", sentenceCount(verdict), min, max, "sentences");
}

function keywordProblems(keywords: string[]): string[] {
  const { keywords: range, keywordWords } = config.writer;
  return [
    ...countProblems("The keywords list", keywords.length, range.min, range.max, "keywords"),
    ...keywords
      .filter((keyword) => wordCount(keyword) === 0 || wordCount(keyword) > keywordWords)
      .map((keyword) => `The keyword "${keyword}" must have 1 to ${keywordWords} words.`),
  ];
}

function sectionCountProblems(sections: SectionText[], expected: number): string[] {
  if (sections.length === expected) return [];
  return [`There are ${sections.length} sections, but the brief has ${expected}. Write exactly one per section.`];
}

function sectionProblems(section: SectionText, number: number): string[] {
  const { bodySentences, titleWords } = config.writer;
  const titleLength = wordCount(section.title);
  return [
    ...(titleLength === 0 || titleLength > titleWords ? [`Section ${number} needs a title of 1 to ${titleWords} words.`] : []),
    ...countProblems(`Section ${number} body`, sentenceCount(section.body), bodySentences.min, bodySentences.max, "sentences"),
  ];
}

function countProblems(name: string, count: number, min: number, max: number, unit: string): string[] {
  if (count >= min && count <= max) return [];
  return [`${name} has ${count} ${unit}, it needs ${min} to ${max}.`];
}

function textFields(text: WriterText): TextField[] {
  return [
    { name: "The verdict", text: text.verdict },
    ...text.keywords.map((keyword) => ({ name: "A keyword", text: keyword })),
    ...text.sections.flatMap((section, index) => [
      { name: `Section ${index + 1} title`, text: section.title },
      { name: `Section ${index + 1} body`, text: section.body },
    ]),
  ];
}

function moveProblems(fields: TextField[], allowed: AllowedMoves): string[] {
  return fields.flatMap((field) =>
    findMoveMentions(field.text).flatMap((mention) => mentionProblem(field.name, mention, allowed)),
  );
}

function mentionProblem(field: string, mention: MoveMention, allowed: AllowedMoves): string[] {
  if (mention.label !== undefined && allowed.labels.has(mention.label)) return [];
  if (mention.label !== undefined && allowed.sans.has(mention.san)) {
    return [`${field} names ${mention.text}, but no move ${mention.san} has that number in the game or an engine line.`];
  }
  if (mention.label === undefined && allowed.sans.has(mention.san)) return [];
  return [`${field} names ${mention.text}, which is not a move of the game or of an engine line in the brief.`];
}

function endingProblems(fields: TextField[], brief: GameBrief): string[] {
  if (brief.ending) return [];
  return fields
    .filter((field) => OFF_BOARD_ENDING.test(field.text))
    .map((field) => `${field.name} says how the game ended ("${field.text.match(OFF_BOARD_ENDING)![0]}"), but the brief does not know whether it was a resignation, an agreed draw or a loss on time. Give only the result.`);
}

// Moves are taken out first, so the dot of `25.Rd3` does not end a sentence.
function sentenceCount(text: string): number {
  const prose = findMoveMentions(text).reduce((rest, mention) => rest.replace(mention.text, "move"), text);
  return prose
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => /[A-Za-z]/.test(sentence)).length;
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
