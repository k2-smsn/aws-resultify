import { describe, expect, it } from "vitest";
import { findMoveMentions } from "../../../pipeline/src/writer/move-mentions";

const found = (text: string) => findMoveMentions(text).map(({ san, label }) => ({ san, label }));

describe("findMoveMentions", () => {
  it("reads numbered moves for both sides", () => {
    expect(found("After 25.Rd3 Black took with 25...Rxd3+ and 26. cxd3 followed.")).toEqual([
      { san: "Rd3", label: "25.Rd3" },
      { san: "Rxd3", label: "25...Rxd3" },
      { san: "cxd3", label: "26.cxd3" },
    ]);
  });

  it("reads piece moves, pawn captures, castling and promotions without numbers", () => {
    expect(found("Nf3, then dxe5, O-O-O and ...b4, before c8=Q#.")).toEqual([
      { san: "Nf3", label: undefined },
      { san: "dxe5", label: undefined },
      { san: "O-O-O", label: undefined },
      { san: "b4", label: undefined },
      { san: "c8=Q", label: undefined },
    ]);
  });

  it("leaves bare squares, ratings, results and words alone", () => {
    expect(found("The knight on e4 eyed f7 in a 1-0 win by the 2792-rated Black player after Round 10.")).toEqual([]);
  });

  it("drops annotations from the move", () => {
    expect(found("27.c5? was the blunder, and 26...b5! held.")).toEqual([
      { san: "c5", label: "27.c5" },
      { san: "b5", label: "26...b5" },
    ]);
  });
});
