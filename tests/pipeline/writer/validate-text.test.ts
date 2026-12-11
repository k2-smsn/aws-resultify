import { describe, expect, it } from "vitest";
import { buildBrief } from "../../../pipeline/src/writer/build-brief";
import type { WriterText } from "../../../pipeline/src/writer/types";
import { findProblems } from "../../../pipeline/src/writer/validate-text";
import { EVALS, FACTS, GOOD_TEXT } from "./fixture";

const BRIEF = buildBrief(FACTS, EVALS);

describe("findProblems", () => {
  it("passes a draft that follows every rule", () => {
    expect(findProblems(GOOD_TEXT, BRIEF)).toEqual([]);
  });

  it("knows the moves of the game, the engine lines and the move numbers", () => {
    expect(BRIEF.allowed.labels.has("25...Rxd3")).toBe(true);
    expect(BRIEF.allowed.labels.has("25.Rxd8")).toBe(true);
    expect(BRIEF.allowed.sans.has("Rxd8")).toBe(true);
  });

  it("flags a move that is in neither the game nor an engine line", () => {
    const text = withBody(1, "25.Rd3 was a mistake. White had to play 25.Rd4 instead.");
    expect(findProblems(text, BRIEF)).toEqual([
      "Section 2 body names 25.Rd4, which is not a move of the game or of an engine line in the brief.",
    ]);
  });

  it("flags a real move with the wrong number", () => {
    const text = withBody(1, "24.Rd3 was a mistake. Black traded rooks at once.");
    expect(findProblems(text, BRIEF)).toEqual([
      "Section 2 body names 24.Rd3, but no move Rd3 has that number in the game or an engine line.",
    ]);
  });

  it("flags counts outside the ranges", () => {
    const text: WriterText = { ...GOOD_TEXT, keywords: [], sections: GOOD_TEXT.sections.slice(0, 4) };
    expect(findProblems(text, BRIEF)).toEqual([
      "The keywords list has 0 keywords, it needs 1 to 3.",
      "There are 4 sections, but the brief has 5. Write exactly one per section.",
    ]);
  });

  it("counts sentences without the dots of move numbers", () => {
    const text = withBody(0, "Carlsen left theory with 13...a5.");
    expect(findProblems(text, BRIEF)).toEqual(["Section 1 body has 1 sentences, it needs 2 to 4."]);
  });
});

function withBody(index: number, body: string): WriterText {
  return { ...GOOD_TEXT, sections: GOOD_TEXT.sections.map((section, at) => (at === index ? { ...section, body } : section)) };
}

describe("findProblems on the ending", () => {
  it("flags an ending the board does not show", () => {
    const text = withBody(4, "After 40...g6 White ran out of useful moves. Niemann resigned with his king cut off.");
    expect(findProblems(text, BRIEF)).toEqual([
      'Section 5 body says how the game ended ("resigned"), but the brief does not know whether it was a resignation, an agreed draw or a loss on time. Give only the result.',
    ]);
  });
});

describe("findProblems on engine moves", () => {
  it("knows which moves were played", () => {
    expect(BRIEF.allowed.played.has("25.Rd3")).toBe(true);
    expect(BRIEF.allowed.played.has("25.Rxd8")).toBe(false);
  });

  it("flags an engine move told as if it was played", () => {
    const text = withBody(1, "25.Rd3 let Black into a better ending. Then 25.Rxd8 traded the rooks.");
    expect(findProblems(text, BRIEF)).toEqual([
      "Section 2 body tells 25.Rxd8 as if it was played, but it is only in an engine line. Say it is what the engine preferred, a threat or an option.",
    ]);
  });

  it("passes an engine move told as an option", () => {
    const text = withBody(1, "25.Rd3 let Black into a better ending. The engine preferred 25.Rxd8.");
    expect(findProblems(text, BRIEF)).toEqual([]);
  });
});

describe("findProblems on the clock", () => {
  it("passes a player short on time", () => {
    const text = withBody(4, "After 40...g6 White was short on time. Black's king walked in.");
    expect(findProblems(text, BRIEF)).toEqual([]);
  });

  it("flags a loss on time", () => {
    const text = withBody(4, "After 40...g6 White ran out of useful moves. Niemann lost on time.");
    expect(findProblems(text, BRIEF)).toEqual([
      'Section 5 body says how the game ended ("lost on time"), but the brief does not know whether it was a resignation, an agreed draw or a loss on time. Give only the result.',
    ]);
  });
});
