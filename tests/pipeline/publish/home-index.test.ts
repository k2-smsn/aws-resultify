import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildHomeIndex } from "../../../pipeline/src/publish/home-index";
import type { GameTable } from "../../../pipeline/src/storage/game-table";
import { createLocalTable } from "../../../pipeline/src/storage/local-table";
import { queued, summary } from "./fixture";

const NOW = new Date("2026-12-11T06:00:00Z");

let root: string;
let table: GameTable;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "home-"));
  table = createLocalTable(join(root, "table.json"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

async function addGame(id: string, date: string): Promise<void> {
  const game = summary(id, { date });
  await table.markDone(queued(game), game, NOW);
}

function idsOf(index: { games: { id: string }[] }): string[] {
  return index.games.map((game) => game.id);
}

describe("buildHomeIndex", () => {
  it("tops a quiet week up with older games of the fill window, newest first", async () => {
    await addGame("week", "2026-12-10");
    await addGame("older", "2026-11-28");
    await addGame("ancient", "2026-10-01");

    expect(idsOf(await buildHomeIndex(table, NOW))).toEqual(["week", "older"]);
  });

  it("tops up only to the minimum", async () => {
    await addGame("week", "2026-12-10");
    for (let n = 10; n < 30; n += 1) await addGame(`old${n}`, `2026-11-${n}`);

    const ids = idsOf(await buildHomeIndex(table, NOW));

    expect(ids).toHaveLength(12);
    expect(ids.slice(0, 3)).toEqual(["week", "old29", "old28"]);
  });

  it("leaves older games out when the week alone has enough", async () => {
    for (let n = 0; n < 13; n += 1) await addGame(`week${n}`, "2026-12-09");
    await addGame("older", "2026-11-28");

    const ids = idsOf(await buildHomeIndex(table, NOW));

    expect(ids).toHaveLength(13);
    expect(ids).not.toContain("older");
  });
});
