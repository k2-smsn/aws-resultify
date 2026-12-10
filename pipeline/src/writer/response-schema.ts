// The JSON shape the model must answer with, and the check that an answer has it. Counts and lengths are left to
// the validator, because structured output does not enforce them.
import type { WriterText } from "./types";

export const WRITER_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["verdict", "keywords", "sections"],
  properties: {
    verdict: { type: "string", description: "Why the game is worth reading, or that it is not." },
    keywords: { type: "array", items: { type: "string" }, description: "Short keywords for the game." },
    sections: {
      type: "array",
      description: "One entry per section of the brief, in the same order.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "body"],
        properties: {
          title: { type: "string" },
          body: { type: "string" },
        },
      },
    },
  },
} as const;

// Throws when the answer is not JSON of the right shape.
export function parseWriterText(raw: string): WriterText {
  const value: unknown = JSON.parse(raw);
  if (!isWriterText(value)) throw new Error("The answer does not have the verdict, keywords and sections fields.");
  return value;
}

function isWriterText(value: unknown): value is WriterText {
  if (!isRecord(value)) return false;
  return (
    typeof value["verdict"] === "string" &&
    Array.isArray(value["keywords"]) &&
    value["keywords"].every((keyword) => typeof keyword === "string") &&
    Array.isArray(value["sections"]) &&
    value["sections"].every(isSectionText)
  );
}

function isSectionText(value: unknown): boolean {
  return isRecord(value) && typeof value["title"] === "string" && typeof value["body"] === "string";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
