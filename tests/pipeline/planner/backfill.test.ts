import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { backfill } from "../../../pipeline/src/planner/backfill";
import { findCandidates } from "../../../pipeline/src/planner/find-candidates";
import type { Candidate } from "../../../pipeline/src/planner/types";
import type { GameQueue } from "../../../pipeline/src/queue/game-queue";
import type { GameTable } from "../../../pipeline/src/storage/game-table";
import { createLocalTable } from "../../../pipeline/src/storage/local-table";

vi.mock("../../../pipeline/src/planner/find-candidates", () => ({ findCandidates: vi.fn() }));
const find = vi.mocked(findCandidates);

const NOW = Date.parse("2026-12-11T06:00:00Z");
const WINDOW = { since: NOW - 28 * 86_400_000, until: NOW };

function candidate(gameId: string, date: string): Candidate {
  return {
    gameId,
    tourId: "tour1",
    tourName: "FIDE World Chess Championship 2026",
    tourUrl: "https://lichess.org/broadcast/x/tour1",
    roundId: "round1",
    roundName: "Game 1",
    date,
    white: { name: "White", rating: 2700 },
    black: { name: "Black", rating: 2700 },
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
  root = await mkdtemp(join(tmpdir(), "backfill-"));
  table = createLocalTable(join(root, "table.json"));
  sent = [];
  find.mockReset();
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("backfill", () => {
  it("queues the newest games the table does not have, and leaves the run time alone", async () => {
    await table.queueGame({ id: "stored", date: "2026-12-10", eventId: "tour1", eventUrl: "" }, new Date(NOW));
    find.mockResolvedValue({
      tours: [],
      candidates: [
        candidate("nov24", "2026-11-24"),
        candidate("stored", "2026-12-10"),
        candidate("dec08", "2026-12-08"),
        candidate("dec06", "2026-12-06"),
      ],
      failures: [],
      complete: true,
    });

    const queued = await backfill({ table, queue }, WINDOW, 2);

    expect(queued).toEqual(["dec08", "dec06"]);
    expect(sent).toEqual(["dec08", "dec06"]);
    expect(await table.readLastRunAt()).toBeUndefined();
  });

  it("queues nothing when Lichess missed a round", async () => {
    find.mockResolvedValue({ tours: [], candidates: [candidate("a", "2026-12-08")], failures: ["round1"], complete: false });

    await expect(backfill({ table, queue }, WINDOW, 2)).rejects.toThrow(/round1/);
    expect(sent).toEqual([]);
  });
});
