import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Context, SQSEvent } from "aws-lambda";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handler } from "../../../pipeline/src/handlers/analyser";
import { createLocalStore } from "../../../pipeline/src/storage/local-store";
import { createLocalTable } from "../../../pipeline/src/storage/local-table";
import { CANDIDATE } from "../writer/fixture";

let folder: string;

vi.mock("../../../pipeline/src/aws/aws-deps", () => ({
  pipelineStores: () => ({
    data: createLocalStore(join(folder, "data")),
    site: createLocalStore(join(folder, "site")),
    table: createLocalTable(join(folder, "table.json")),
  }),
}));

vi.mock("../../../pipeline/src/engine/lambda-stockfish", () => ({
  prepareStockfish: async () => ({ path: join(folder, "no-engine-here"), args: [] }),
}));

const EVENT = { Records: [{ body: JSON.stringify(CANDIDATE) }] } as SQSEvent;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "resultify-aws-handler-"));
  process.env["LAMBDA_TASK_ROOT"] = folder;
});

afterEach(async () => {
  delete process.env["LAMBDA_TASK_ROOT"];
  await rm(folder, { recursive: true, force: true });
});

describe("the analyser handler", () => {
  it("starts no position when the Lambda is about to end", async () => {
    await expect(handler(EVENT, contextWith(60_000))).rejects.toThrow(/ran out of time/);
  });

  it("starts the engine when there is time, so a missing engine is what fails", async () => {
    await expect(handler(EVENT, contextWith(900_000))).rejects.toThrow(/The engine failed on/);
  });
});

function contextWith(remainingMs: number): Context {
  return { getRemainingTimeInMillis: () => remainingMs } as Context;
}
