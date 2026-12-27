import { describe, expect, it } from "vitest";
import { ALLOW_LIST } from "../../pipeline/src/elite/lists";
import { COVERED_EVENTS } from "../../site/src/content/coverage";

describe("covered events", () => {
  it("tells the reader every event on the allow list", () => {
    expect(COVERED_EVENTS).toEqual(ALLOW_LIST.map((entry) => entry.label));
  });
});
