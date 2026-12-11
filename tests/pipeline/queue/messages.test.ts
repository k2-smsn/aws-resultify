import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { DynamoDBRecord } from "aws-lambda";
import { prepareStockfish } from "../../../pipeline/src/engine/lambda-stockfish";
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
  it("fails clearly when the zip has no binary", async () => {
    const root = await mkdtemp(join(tmpdir(), "zip-"));
    await expect(prepareStockfish(root)).rejects.toThrow(/no Stockfish binary/);
    await rm(root, { recursive: true, force: true });
  });
});
