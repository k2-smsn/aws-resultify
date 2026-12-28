import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { processGame, type PipelineStores } from "../../../pipeline/src/analyser/process-game";
import type { EngineSettings } from "../../../pipeline/src/engine/types";
import { createLocalStore } from "../../../pipeline/src/storage/local-store";
import { createLocalTable } from "../../../pipeline/src/storage/local-table";
import type { TextModel } from "../../../pipeline/src/writer/types";
import { CANDIDATE } from "../writer/fixture";

const OUT_OF_TIME: EngineSettings = {
  path: "never-started",
  args: [],
  threads: 1,
  hashMb: 16,
  multiPv: 2,
  depth: 6,
  startTimeoutMs: 500,
  positionTimeoutMs: 500,
  maxRestarts: 0,
  stopAt: 0,
};

const UNUSED_MODEL = {} as TextModel;

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "resultify-aws-process-"));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

describe("processGame", () => {
  it("records a game the engine had no time to finish as failed, and throws so the queue tries it again", async () => {
    const stores: PipelineStores = {
      data: createLocalStore(join(folder, "data")),
      site: createLocalStore(join(folder, "site")),
      table: createLocalTable(join(folder, "table.json")),
    };

    await expect(processGame(CANDIDATE, OUT_OF_TIME, stores, UNUSED_MODEL)).rejects.toThrow(/ran out of time/);

    const [row] = await stores.table.getGames([CANDIDATE.gameId]);
    expect(row?.status).toBe("failed");
    expect(row?.error).toMatch(/ran out of time on game nTursEhj after 0 of \d+ positions/);
    expect(await stores.site.readText(`content/games/${CANDIDATE.gameId}.json`)).toBeUndefined();
  });
});
