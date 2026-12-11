import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { DynamoDBRecord } from "aws-lambda";
import {
  BINARY_NAME,
  BUNDLE_FILES,
  FOLDER_NAME,
  LOADER_NAME,
  prepareStockfish,
} from "../../../pipeline/src/engine/lambda-stockfish";
import { doneGameIds } from "../../../pipeline/src/publish/stream-game-ids";
import { candidateOf } from "../../../pipeline/src/queue/game-queue";

function record(image: Record<string, { S: string }> | undefined): DynamoDBRecord {
  return { dynamodb: image ? { NewImage: image } : {} } as DynamoDBRecord;
}

describe("queue messages", () => {
  it("refuses a message without a game id or moves", () => {
    expect(() => candidateOf(JSON.stringify({ gameId: "a" }))).toThrow(/PGN/);
    expect(candidateOf(JSON.stringify({ gameId: "a", pgn: "1. e4 *" })).gameId).toBe("a");
  });
});

describe("doneGameIds", () => {
  it("keeps the games that became done, once each", () => {
    const ids = doneGameIds([
      record({ id: { S: "a" }, status: { S: "done" } }),
      record({ id: { S: "a" }, status: { S: "done" } }),
      record({ id: { S: "b" }, status: { S: "queued" } }),
      record({ id: { S: "c" }, status: { S: "failed" } }),
      record({ pk: { S: "RUN#state" } }),
      record(undefined),
    ]);
    expect(ids).toEqual(["a"]);
  });
});

describe("prepareStockfish", () => {
  it("fails clearly when the zip has no bundle", async () => {
    const root = await mkdtemp(join(tmpdir(), "zip-"));
    await expect(prepareStockfish(root)).rejects.toThrow(/no Stockfish bundle file/);
    await rm(root, { recursive: true, force: true });
  });

  it("copies the bundle and starts Stockfish through the bundled loader", async () => {
    const root = await mkdtemp(join(tmpdir(), "zip-"));
    const bundle = join(root, FOLDER_NAME);
    await mkdir(bundle);
    for (const name of BUNDLE_FILES) await writeFile(join(bundle, name), name);
    const target = join(root, "tmp");

    const launch = await prepareStockfish(root, target);

    expect(launch.path).toBe(join(target, LOADER_NAME));
    expect(launch.args).toEqual(["--library-path", target, join(target, BINARY_NAME)]);
    for (const name of BUNDLE_FILES) expect(await readFile(join(target, name), "utf8")).toBe(name);
    await rm(root, { recursive: true, force: true });
  });
});
