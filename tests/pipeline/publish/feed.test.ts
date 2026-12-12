import { describe, expect, it } from "vitest";
import { config } from "../../../pipeline/src/config";
import { buildFeed } from "../../../pipeline/src/publish/feed";
import { done, summary } from "./fixture";

const NOW = new Date("2026-12-11T06:00:00Z");
const SITE = "https://resultify.test";

// The day n days after 1 November 2026, as `yyyy-mm-dd`.
function dayOf(n: number): string {
  return new Date(Date.UTC(2026, 10, 1 + n)).toISOString().slice(0, 10);
}

describe("buildFeed", () => {
  it("lists games newest played first, dated by their day, with absolute links and the rating word", () => {
    const newer = done(summary("b"), "2026-12-11T01:00:00Z");
    const older = done(summary("a", { tier: "gold", date: "2026-12-09" }), "2026-12-11T05:00:00Z");

    const feed = buildFeed([older, newer], SITE, NOW);

    expect(feed.indexOf("/game/b")).toBeLessThan(feed.indexOf("/game/a"));
    expect(feed).toContain("<title>Gukesh 0-1 Ding: FIDE World Championship 2026, Game 12 (Must read)</title>");
    expect(feed).toContain('<guid isPermaLink="true">https://resultify.test/game/a</guid>');
    expect(feed).toContain("<pubDate>Wed, 09 Dec 2026 00:00:00 GMT</pubDate>");
    expect(feed).toContain("<description>Solid, 2 min read. Black won a long endgame.</description>");
    expect(feed).toContain('<atom:link href="https://resultify.test/feed.xml" rel="self"');
    expect(feed).toContain(`<lastBuildDate>${NOW.toUTCString()}</lastBuildDate>`);
  });

  it("escapes text and keeps only the newest games", () => {
    const rows = Array.from({ length: config.publish.feedGames + 5 }, (_, n) =>
      done(summary(`g${n}`, { date: dayOf(n), verdict: "Rook & pawn <endgame>" })),
    );

    const feed = buildFeed(rows, SITE, NOW);

    expect(feed.match(/<item>/g)).toHaveLength(config.publish.feedGames);
    expect(feed).not.toContain("/game/g0<");
    expect(feed).toContain("Rook &amp; pawn &lt;endgame&gt;");
  });

  it("gives an empty channel when no game is done", () => {
    const feed = buildFeed([], SITE, NOW);
    expect(feed).toContain("<channel>");
    expect(feed).not.toContain("<item>");
  });
});
