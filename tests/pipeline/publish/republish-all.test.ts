import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { republishAll } from "../../../pipeline/src/publish/republish-all";
import type { Invalidator } from "../../../pipeline/src/publish/types";
import type { GameTable } from "../../../pipeline/src/storage/game-table";
import { createLocalStore } from "../../../pipeline/src/storage/local-store";
import { createLocalTable } from "../../../pipeline/src/storage/local-table";
import type { DataStore } from "../../../pipeline/src/storage/storage";
import { queued, summary } from "./fixture";

const NOW = new Date("2026-12-11T06:00:00Z");
const SITE_URL = "https://resultify.test";
const OLD = '<html><head><title>Resultify</title><script src="/assets/index-old.js"></script></head></html>';
const NEW = '<html><head><title>Resultify</title><script src="/assets/index-new.js"></script></head></html>';

let root: string;
let site: DataStore;
let table: GameTable;
let invalidated: string[][];
const invalidator: Invalidator = { invalidate: async (paths) => void invalidated.push(paths) };

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "republish-"));
  site = createLocalStore(join(root, "site"));
  table = createLocalTable(join(root, "table.json"));
  invalidated = [];
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("republishAll", () => {
  it("rewrites every done game and event page on the new template and clears all pages", async () => {
    const recent = summary("a");
    const old = summary("b", { date: "2026-10-01" });
    await table.markDone(queued(recent), recent, NOW);
    await table.markDone(queued(old), old, NOW);
    await table.queueGame(queued(summary("c")), NOW);
    await site.writeText("game/b.html", OLD, "text/html");
    await site.writeText("index.html", NEW, "text/html");

    const report = await republishAll({ table, site, invalidator, siteUrl: SITE_URL }, NOW);

    for (const key of ["game/a.html", "game/b.html", "event/wch.html"]) {
      expect(await site.readText(key)).toContain("index-new.js");
    }
    expect(await site.readText("game/c.html")).toBeUndefined();
    expect(report).toMatchObject({ games: 2, events: 1 });
    expect(invalidated.at(-1)).toEqual(["/game/*", "/event/*"]);
    expect(report.paths).toEqual(expect.arrayContaining(["/content/index.json", "/game/*", "/event/*"]));
  });
});
