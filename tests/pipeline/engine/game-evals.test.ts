import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EngineSession } from "../../../pipeline/src/engine/engine-session";
import { getGameEvals } from "../../../pipeline/src/engine/game-evals";
import type { EngineSettings, GameEvals } from "../../../pipeline/src/engine/types";
import { createLocalStore } from "../../../pipeline/src/storage/local-store";
import type { DataStore } from "../../../pipeline/src/storage/storage";

const FAKE_ENGINE = fileURLToPath(new URL("../../fixtures/fake-uci.mjs", import.meta.url));
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const AFTER_E4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
const CRASH_FEN = "7k/8/8/8/8/8/8/K7 w - - 0 1";
const SILENT_FEN = "7K/8/8/8/8/8/8/k7 w - - 0 1";

const SETTINGS: EngineSettings = {
  path: process.execPath,
  args: [FAKE_ENGINE],
  threads: 1,
  hashMb: 16,
  multiPv: 2,
  depth: 6,
  startTimeoutMs: 5_000,
  positionTimeoutMs: 500,
  maxRestarts: 1,
};

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "resultify-aws-evals-"));
});

afterEach(async () => {
  delete process.env["FAKE_UCI_CRASH_ONCE"];
  await rm(folder, { recursive: true, force: true });
});

describe("getGameEvals", () => {
  it("runs the engine once, then reads the stored evaluations", async () => {
    const store = createLocalStore(folder);
    const first = await getGameEvals("abc12345", [START, AFTER_E4], SETTINGS, store);
    const second = await getGameEvals("abc12345", [START, AFTER_E4], SETTINGS, store);

    expect(first.fromCache).toBe(false);
    expect(first.evals.engine).toBe("Fake UCI");
    expect(first.evals.positions[1]?.lines).toEqual([
      { cp: -30, pv: ["e2e4", "e7e5"] },
      { cp: -20, pv: ["d2d4", "d7d5"] },
    ]);
    expect(existsSync(join(folder, "evals", "abc12345.json"))).toBe(true);
    expect(second).toEqual({ evals: first.evals, fromCache: true });
  });

  it("runs the engine again when the depth changed", async () => {
    const store = createLocalStore(folder);
    await getGameEvals("abc12345", [START], SETTINGS, store);
    const deeper = await getGameEvals("abc12345", [START], { ...SETTINGS, depth: 7 }, store);
    expect(deeper.fromCache).toBe(false);
    expect(deeper.evals.depth).toBe(7);
  });

  it("goes on after the positions of a run that was cut off", async () => {
    const store = createLocalStore(folder);
    await expect(getGameEvals("abc12345", [START, CRASH_FEN], SETTINGS, store)).rejects.toThrow(/exited with code 3/);
    await markFirstPosition(store);

    const resumed = await getGameEvals("abc12345", [START, AFTER_E4], SETTINGS, store);
    expect(resumed.fromCache).toBe(false);
    expect(resumed.evals.engine).toBe("Fake UCI");
    expect(resumed.evals.positions.map((position) => position.fen)).toEqual([START, AFTER_E4]);
    expect(resumed.evals.positions[0]?.lines).toEqual(MARKED_LINES);
    expect(await store.readJson("evals/abc12345.json")).toEqual(resumed.evals);
  });

  it("starts again when the stored positions are not the first ones of the game", async () => {
    const store = createLocalStore(folder);
    await getGameEvals("abc12345", [START, AFTER_E4], SETTINGS, store);
    await markFirstPosition(store);

    const shorter = await getGameEvals("abc12345", [START], SETTINGS, store);
    expect(shorter.evals.positions).toHaveLength(1);
    expect(shorter.evals.positions[0]?.lines).not.toEqual(MARKED_LINES);

    const other = await getGameEvals("abc12345", [AFTER_E4, START], SETTINGS, store);
    expect(other.evals.positions.map((position) => position.fen)).toEqual([AFTER_E4, START]);
  });

  it("stops between positions when the time is up, and keeps what it has", async () => {
    const store = createLocalStore(folder);
    const settings = { ...SETTINGS, stopAt: Date.now() + 60_000 };
    const outOfTimeAfterOne = {
      ...store,
      writeJson: async (key: string, value: unknown) => {
        await store.writeJson(key, value);
        settings.stopAt = 0;
      },
    };
    const run = getGameEvals("abc12345", [START, AFTER_E4], settings, outOfTimeAfterOne);
    await expect(run).rejects.toThrow(/ran out of time on game abc12345 after 1 of 2 positions/);
    expect((await store.readJson<GameEvals>("evals/abc12345.json"))?.positions).toHaveLength(1);
  });

  it("reads a finished run even when the time is up", async () => {
    const store = createLocalStore(folder);
    await getGameEvals("abc12345", [START], SETTINGS, store);
    const again = await getGameEvals("abc12345", [START], { ...SETTINGS, stopAt: 0 }, store);
    expect(again.fromCache).toBe(true);
  });
});

const MARKED_LINES = [{ cp: 999, pv: ["a2a3"] }];

// Gives the first stored position a score the fake engine never gives, so a test can tell it was not searched again.
async function markFirstPosition(store: DataStore): Promise<void> {
  const run = (await store.readJson<GameEvals>("evals/abc12345.json"))!;
  const [first, ...rest] = run.positions;
  await store.writeJson("evals/abc12345.json", { ...run, positions: [{ ...first, lines: MARKED_LINES }, ...rest] });
}

describe("EngineSession", () => {
  it("restarts a crashed engine and evaluates the same position again", async () => {
    process.env["FAKE_UCI_CRASH_ONCE"] = join(folder, "crashed");
    const session = new EngineSession(SETTINGS);
    try {
      const result = await session.evaluate(START);
      expect(result.lines[0]?.cp).toBe(30);
      expect(existsSync(join(folder, "crashed"))).toBe(true);
    } finally {
      session.close();
    }
  });

  it("gives up after the last restart when the engine keeps crashing", async () => {
    const session = new EngineSession(SETTINGS);
    await expect(session.evaluate(CRASH_FEN)).rejects.toThrow(/exited with code 3/);
  });

  it("gives up when the engine does not answer in time", async () => {
    const session = new EngineSession(SETTINGS);
    await expect(session.evaluate(SILENT_FEN)).rejects.toThrow(/no answer within 500 ms/);
  });

  it("goes on with a fresh engine after a failed position", async () => {
    const session = new EngineSession(SETTINGS);
    try {
      await expect(session.evaluate(SILENT_FEN)).rejects.toThrow();
      expect((await session.evaluate(START)).lines).toHaveLength(2);
    } finally {
      session.close();
    }
  });
});

describe("createLocalStore", () => {
  it("gives undefined for a key that was never written", async () => {
    expect(await createLocalStore(folder).readJson("evals/none.json")).toBeUndefined();
  });

  it("refuses a key that leaves the store", async () => {
    await expect(createLocalStore(folder).writeJson("../outside.json", {})).rejects.toThrow(/may not leave/);
  });
});
