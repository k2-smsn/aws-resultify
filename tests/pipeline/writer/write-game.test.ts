import { describe, expect, it } from "vitest";
import { WriterError } from "../../../pipeline/src/writer/draft-text";
import type { ChatMessage, TextModel, WriterText } from "../../../pipeline/src/writer/types";
import { writeGame } from "../../../pipeline/src/writer/write-game";
import { answerJson, EVALS, FACTS, GOOD_TEXT } from "./fixture";

// A model that gives its answers in order and keeps every conversation it was sent.
function fakeModel(answers: string[]): TextModel & { calls: ChatMessage[][] } {
  const calls: ChatMessage[][] = [];
  return {
    calls,
    complete: async (_system, messages) => {
      calls.push(messages);
      return answers[calls.length - 1]!;
    },
  };
}

const BAD_TEXT: WriterText = {
  ...GOOD_TEXT,
  sections: GOOD_TEXT.sections.map((section, index) =>
    index === 1 ? { ...section, body: "25.Rd3 was a mistake. 25.Rd4 held." } : section,
  ),
};

describe("writeGame", () => {
  it("fills the text and keeps every fact", async () => {
    const game = await writeGame(FACTS, EVALS, fakeModel([answerJson(GOOD_TEXT)]));
    expect(game.verdict).toBe(GOOD_TEXT.verdict);
    expect(game.keywords).toEqual([
      { text: "pawn endgame", tier: FACTS.game.tier },
      { text: "rook trade", tier: FACTS.game.tier },
    ]);
    expect(game.sections.map((section) => section.title)).toEqual(GOOD_TEXT.sections.map((section) => section.title));
    expect(game.sections.map((section) => section.fen)).toEqual(FACTS.game.sections.map((section) => section.fen));
  });

  it("sends a draft with problems back once, with the problems listed", async () => {
    const model = fakeModel([answerJson(BAD_TEXT), answerJson(GOOD_TEXT)]);
    const game = await writeGame(FACTS, EVALS, model);
    expect(game.verdict).toBe(GOOD_TEXT.verdict);
    expect(model.calls).toHaveLength(2);
    expect(model.calls[1]!.map((message) => message.role)).toEqual(["user", "assistant", "user"]);
    expect(model.calls[1]![2]!.text).toContain("25.Rd4");
  });

  it("retries an answer that is not JSON", async () => {
    const model = fakeModel(["not json", answerJson(GOOD_TEXT)]);
    await expect(writeGame(FACTS, EVALS, model)).resolves.toMatchObject({ verdict: GOOD_TEXT.verdict });
  });

  it("retries an answer that misses a section", async () => {
    const short = answerJson({ ...GOOD_TEXT, sections: GOOD_TEXT.sections.slice(0, 4) });
    const model = fakeModel([short, answerJson(GOOD_TEXT)]);
    await writeGame(FACTS, EVALS, model);
    expect(model.calls[1]![2]!.text).toContain("section_5");
  });

  it("fails when the second draft still has problems", async () => {
    const model = fakeModel([answerJson(BAD_TEXT), answerJson(BAD_TEXT)]);
    await expect(writeGame(FACTS, EVALS, model)).rejects.toBeInstanceOf(WriterError);
  });
});
