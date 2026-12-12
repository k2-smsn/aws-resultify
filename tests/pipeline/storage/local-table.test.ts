import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { newCandidates } from "../../../pipeline/src/planner/new-candidates";
import type { Candidate } from "../../../pipeline/src/planner/types";
import type { GameTable } from "../../../pipeline/src/storage/game-table";
import { createLocalTable } from "../../../pipeline/src/storage/local-table";
import { queued, summary } from "../publish/fixture";

const NOW = new Date("2026-12-11T06:00:00Z");

let root: string;
let table: GameTable;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "table-"));
  table = createLocalTable(join(root, "table.json"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("local table", () => {
  it("moves a game from queued to done and lists it by day and event only once done", async () => {
    const game = summary("a");
    await table.queueGame(queued(game), NOW);
    expect(await table.listDone(["2026-12-10"])).toEqual([]);

    await table.markDone(queued(game), game, NOW);
    const [row] = await table.getGames(["a", "missing"]);
    expect(row).toMatchObject({ id: "a", status: "done", summary: game, updatedAt: NOW.toISOString() });
    expect((await table.listDone(["2026-12-10"])).map((done) => done.id)).toEqual(["a"]);
    expect((await table.listDone(["2026-12-09"])).map((done) => done.id)).toEqual([]);
    expect((await table.listEvent("wch")).map((done) => done.id)).toEqual(["a"]);
  });

  it("lists every done game and leaves out queued ones", async () => {
    const done = summary("a");
    await table.markDone(queued(done), done, NOW);
    await table.queueGame(queued(summary("b")), NOW);
    expect((await table.listAllDone()).map((row) => row.id)).toEqual(["a"]);
  });

  it("keeps the error of a failed game and drops its summary", async () => {
    const game = summary("a");
    await table.markDone(queued(game), game, NOW);
    await table.markFailed(queued(game), "writer gave up", NOW);
    const [row] = await table.getGames(["a"]);
    expect(row).toMatchObject({ status: "failed", error: "writer gave up" });
    expect(row?.summary).toBeUndefined();
    expect(await table.listEvent("wch")).toEqual([]);
  });

  it("stores the last run time", async () => {
    expect(await table.readLastRunAt()).toBeUndefined();
    await table.writeLastRunAt(1234);
    expect(await table.readLastRunAt()).toBe(1234);
  });
});

describe("newCandidates", () => {
  it("leaves out every game the table has, whatever its status", async () => {
    await table.queueGame(queued(summary("queued")), NOW);
    await table.markFailed(queued(summary("failed")), "boom", NOW);
    await table.markDone(queued(summary("done")), summary("done"), NOW);
    const ids = ["queued", "failed", "done", "new"];
    const fresh = await newCandidates(ids.map(candidate), table);
    expect(fresh.map((game) => game.gameId)).toEqual(["new"]);
  });
});

function candidate(gameId: string): Candidate {
  return {
    gameId,
    tourId: "wch",
    tourName: "FIDE World Championship 2026",
    tourUrl: "",
    roundId: "r",
    roundName: "Game 12",
    date: "2026-12-10",
    white: { name: "White" },
    black: { name: "Black" },
    result: "1-0",
    timeControlTag: undefined,
    fideTc: undefined,
    lichessUrl: "",
    eventWeight: 0,
    pgn: "",
  };
}
