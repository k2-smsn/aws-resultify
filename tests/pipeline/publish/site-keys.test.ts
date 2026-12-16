import { describe, expect, it } from "vitest";
import { siteCacheControl, siteKeys } from "../../../pipeline/src/publish/site-keys";

describe("siteCacheControl", () => {
  it("keeps listings and the feed a minute", () => {
    expect(siteCacheControl(siteKeys.index)).toBe("public, max-age=60");
    expect(siteCacheControl(siteKeys.event("wch"))).toBe("public, max-age=60");
    expect(siteCacheControl(siteKeys.feed)).toBe("public, max-age=60");
  });

  it("keeps game files five minutes in the browser and a day at the edge", () => {
    expect(siteCacheControl(siteKeys.game("a"))).toBe("public, max-age=300, s-maxage=86400");
  });

  it("makes browsers check pages on every visit", () => {
    expect(siteCacheControl(siteKeys.gamePage("a"))).toMatch(/^public, max-age=0, must-revalidate/);
    expect(siteCacheControl(siteKeys.eventPage("wch"))).toMatch(/^public, max-age=0, must-revalidate/);
  });

  it("leaves other keys alone", () => {
    expect(siteCacheControl(siteKeys.template)).toBeUndefined();
  });
});
