import { describe, expect, it } from "vitest";
import { TIERS } from "@resultify-aws/shared";

describe("shared tiers", () => {
  it("orders the tiers from grey to gold", () => {
    expect(TIERS).toEqual(["grey", "blue", "green", "gold"]);
  });
});
