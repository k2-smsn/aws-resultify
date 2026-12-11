import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findCandidates } from "../../../pipeline/src/planner/find-candidates";
import { runPlanner, windowFrom } from "../../../pipeline/src/planner/run-planner";
import type { Candidate } from "../../../pipeline/src/planner/types";
import type { GameQueue } from "../../../pipeline/src/queue/game-queue";
import type { GameTable } from "../../../pipeline/src/storage/game-table";
import { createLocalTable } from "../../../pipeline/src/storage/local-table";

vi.mock("../../../pipeline/src/planner/find-candidates", () => ({ findCandidates: vi.fn() }));
const find = vi.mocked(findCandidates);

const HOUR = 60 * 60 * 1000;
const NOW = Date.parse("2026-12-11T06:00:00Z");

function candidate(gameId: string, rating = 2700): Candidate {
  return {
    gameId,
    tourId: "tour1",
    tourName: "FIDE Candidates 2026",
    tourUrl: "https://lichess.org/broadcast/x/tour1",
    roundId: "round1",
    roundName: "Round 5",
    date: "2026-12-10",
    white: { name: "White", rating },
    black: { name: "Black", rating },
    result: "1-0",
    timeControlTag: "120+30",
    fideTc: "standard",
    lichessUrl: `https://lichess.org/broadcast/x/round1/${gameId}`,
    eventWeight: 100,
    pgn: "1. e4 e5 1-0",
  };
}

let root: string;
let table: GameTable;
let sent: string[];
const queue: GameQueue = { send: async (game) => void sent.push(game.gameId) };

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "planner-"));
  table = createLocalTable(join(root, "table.json"));
  sent = [];
  find.mockReset();
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("windowFrom", () => {
  it("looks back a day on the first run", () => {
    expect(windowFrom(undefined, NOW)).toEqual({ since: NOW - 24 * HOUR, until: NOW });
  });

  it("starts at the last run, but never more than three days back", () => {
    expect(windowFrom(NOW - 2 * HOUR, NOW).since).toBe(NOW - 2 * HOUR);
    expect(windowFrom(NOW - 10 * 24 * HOUR, NOW).since).toBe(NOW - 72 * HOUR);
  });
});

describe("runPlanner", () => {
  it("queues new games only, strongest first, and keeps the run time", async () => {
    await table.queueGame({ id: "old", date: "2026-12-10", eventId: "tour1", eventUrl: "" }, new Date(NOW));
    find.mockResolvedValue({
      tours: [],
      candidates: [candidate("old"), candidate("weak", 2600), candidate("strong", 2780)],
      failures: [],
      complete: true,
    });

    const report = await runPlanner({ table, queue }, NOW);

    expect(sent).toEqual(["strong", "weak"]);
    expect(report.queued).toEqual(["strong", "weak"]);
    expect((await table.getGames(["strong", "weak"])).map((row) => row.status)).toEqual(["queued", "queued"]);
    expect(await table.readLastRunAt()).toBe(NOW);
  });

  it("keeps the last run time when a round failed, so the window is read again", async () => {
    await table.writeLastRunAt(NOW - HOUR);
    find.mockResolvedValue({ tours: [], candidates: [candidate("a")], failures: ["round2: 500"], complete: false });

    await runPlanner({ table, queue }, NOW);

    expect(find).toHaveBeenCalledWith({ since: NOW - HOUR, until: NOW });
    expect(sent).toEqual(["a"]);
    expect(await table.readLastRunAt()).toBe(NOW - HOUR);
  });
});
