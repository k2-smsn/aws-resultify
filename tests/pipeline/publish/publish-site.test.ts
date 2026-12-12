import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { EventSummary, Index } from "../../../shared/src/index";
import { publishSite } from "../../../pipeline/src/publish/publish-site";
import type { Invalidator } from "../../../pipeline/src/publish/types";
import type { GameTable } from "../../../pipeline/src/storage/game-table";
import { createLocalStore } from "../../../pipeline/src/storage/local-store";
import { createLocalTable } from "../../../pipeline/src/storage/local-table";
import type { DataStore } from "../../../pipeline/src/storage/storage";
import { queued, summary } from "./fixture";

const NOW = new Date("2026-12-11T06:00:00Z");
const SITE_URL = "https://resultify.test";
const TEMPLATE = "<html><head><title>Resultify</title></head><body></body></html>";

let root: string;
let site: DataStore;
let table: GameTable;
let invalidated: string[][];
const invalidator: Invalidator = { invalidate: async (paths) => void invalidated.push(paths) };

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "publish-"));
  site = createLocalStore(join(root, "site"));
  table = createLocalTable(join(root, "table.json"));
  invalidated = [];
  await site.writeText("index.html", TEMPLATE, "text/html");
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("publishSite", () => {
  it("writes the index, the event listing and the pages of the done games", async () => {
    const won = summary("a");
    const old = summary("b", { date: "2026-11-01" });
    await table.markDone(queued(won), won, NOW);
    await table.markDone(queued(old), old, NOW);

    const report = await publishSite(["a"], { table, site, invalidator, siteUrl: SITE_URL }, NOW);

    const index = await site.readJson<Index>("content/index.json");
    expect(index?.games.map((game) => game.id)).toEqual(["a"]);
    const event = await site.readJson<EventSummary>("content/events/wch.json");
    expect(event?.games.map((game) => game.id)).toEqual(["a", "b"]);
    expect(await site.readText("game/a.html")).toContain("<title>Gukesh 0-1 Ding");
    expect(await site.readText("event/wch.html")).toContain("2 games from");
    expect(await site.readText("game/b.html")).toBeUndefined();
    expect(report).toEqual({
      games: 1,
      events: 1,
      paths: ["/content/index.json", "/content/events/wch.json", "/event/wch.html", "/feed.xml"],
    });
    const feed = await site.readText("feed.xml");
    expect(feed).toContain("<link>https://resultify.test/game/a</link>");
    expect(feed).toContain("<link>https://resultify.test/game/b</link>");
    expect(invalidated).toEqual([report.paths]);
  });

  it("publishes nothing for a game that is not done", async () => {
    const game = summary("a");
    await table.queueGame(queued(game), NOW);
    await table.markFailed(queued(game), "engine timed out", NOW);

    const report = await publishSite(["a"], { table, site, invalidator, siteUrl: SITE_URL }, NOW);

    expect(report.games).toBe(0);
    expect((await site.readJson<Index>("content/index.json"))?.games).toEqual([]);
    expect(await site.readText("game/a.html")).toBeUndefined();
  });

  it("fails when the site has no page template", async () => {
    const empty = createLocalStore(join(root, "empty"));
    await expect(publishSite([], { table, site: empty, invalidator, siteUrl: SITE_URL }, NOW)).rejects.toThrow(/template/);
  });
});
