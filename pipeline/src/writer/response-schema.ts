// The JSON shape the model must answer with, and the reading of an answer back into `WriterText`. The sections are an
// object with one required key per section of the brief, `section_1` first, so structured output holds the model to
// the exact number of sections. Sentence and keyword counts are left to the validator, because a schema cannot hold
// them.
import type { SectionText, WriterText } from "./types";

export function writerSchema(sectionCount: number): object {
  const keys = sectionKeys(sectionCount);
  return {
    type: "object",
    additionalProperties: false,
    required: ["verdict", "keywords", "sections"],
    properties: {
      verdict: { type: "string", description: "Why the game is worth reading, or that it is not." },
      keywords: { type: "array", items: { type: "string" }, description: "Short keywords for the game." },
      sections: {
        type: "object",
        description: "One entry per section of the brief: section_1 for Section 1, and so on.",
        additionalProperties: false,
        required: keys,
        properties: Object.fromEntries(keys.map((key) => [key, SECTION_SCHEMA])),
      },
    },
  };
}

// Throws when the answer is not JSON of the right shape.
export function parseWriterText(raw: string, sectionCount: number): WriterText {
  const value: unknown = JSON.parse(raw);
  if (!isAnswer(value)) throw new Error("The answer does not have the verdict, keywords and sections fields.");
  return { verdict: value.verdict, keywords: value.keywords, sections: sectionList(value.sections, sectionCount) };
}

const SECTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "body"],
  properties: { title: { type: "string" }, body: { type: "string" } },
};

interface Answer {
  verdict: string;
  keywords: string[];
  sections: Record<string, unknown>;
}

function sectionKeys(sectionCount: number): string[] {
  return Array.from({ length: sectionCount }, (_, index) => `section_${index + 1}`);
}

function sectionList(sections: Record<string, unknown>, sectionCount: number): SectionText[] {
  return sectionKeys(sectionCount).map((key) => {
    const section = sections[key];
    if (!isSectionText(section)) throw new Error(`The answer has no title and body for ${key}.`);
    return section;
  });
}

function isAnswer(value: unknown): value is Answer {
  return (
    isRecord(value) &&
    typeof value["verdict"] === "string" &&
    Array.isArray(value["keywords"]) &&
    value["keywords"].every((keyword) => typeof keyword === "string") &&
    isRecord(value["sections"])
  );
}

function isSectionText(value: unknown): value is SectionText {
  return isRecord(value) && typeof value["title"] === "string" && typeof value["body"] === "string";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
