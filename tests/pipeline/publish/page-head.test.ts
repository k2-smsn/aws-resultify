import { describe, expect, it } from "vitest";
import { eventPage, gamePage } from "../../../pipeline/src/publish/page-head";
import { summary } from "./fixture";

const TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <title>Resultify</title>
    <meta name="description" content="The site." />
  </head>
  <body><div id="root"></div></body>
</html>`;

describe("gamePage", () => {
  it("gives the page its own title, description and social tags", () => {
    const html = gamePage(TEMPLATE, summary("a"));
    expect(html).toContain("<title>Gukesh 0-1 Ding: FIDE World Championship 2026, Game 12 | Resultify</title>");
    expect(html).toContain('<meta name="description" content="Black won a long endgame." />');
    expect(html).toContain('<meta property="og:title" content="Gukesh 0-1 Ding: FIDE World Championship 2026, Game 12 | Resultify" />');
    expect(html).toContain('<meta property="og:type" content="article" />');
    expect(html).not.toContain("The site.");
    expect(html).toContain('<div id="root"></div>');
  });

  it("escapes the text and writes a draw as one half each", () => {
    const html = gamePage(TEMPLATE, summary("a", { result: "1/2-1/2", verdict: 'A "quiet" <draw> & more.' }));
    expect(html).toContain("Gukesh ½-½ Ding");
    expect(html).toContain('content="A &quot;quiet&quot; &lt;draw&gt; &amp; more."');
  });

  it("preloads the game file in place of the Home listing", () => {
    const withListing = TEMPLATE.replace("</head>", `  <link rel="preload" href="/content/index.json" as="fetch" crossorigin />\n  </head>`);
    const html = gamePage(withListing, summary("a"));
    expect(html).toContain('<link rel="preload" href="/content/games/a.json" as="fetch" crossorigin />');
    expect(html).not.toContain("/content/index.json");
    expect(gamePage(TEMPLATE, summary("a"))).toContain('href="/content/games/a.json"');
  });

  it("refuses a template without a title", () => {
    expect(() => gamePage("<html><head></head></html>", summary("a"))).toThrow(/title/);
  });
});

describe("eventPage", () => {
  it("counts the games", () => {
    const html = eventPage(TEMPLATE, { id: "wch", name: "FIDE World Championship 2026", lichessUrl: "", tier: "blue", games: [summary("a")] });
    expect(html).toContain("<title>FIDE World Championship 2026 | Resultify</title>");
    expect(html).toContain("1 game from FIDE World Championship 2026");
    expect(html).toContain('<link rel="preload" href="/content/events/wch.json" as="fetch" crossorigin />');
  });
});
