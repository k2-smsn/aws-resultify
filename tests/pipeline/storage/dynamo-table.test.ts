import { describe, expect, it } from "vitest";
import type { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { createDynamoTable } from "../../../pipeline/src/storage/dynamo-table";
import { queued, summary } from "../publish/fixture";

const NOW = new Date("2026-12-11T06:00:00Z");

// A client that answers every command with the next reply and keeps the inputs it was sent.
function fakeClient(replies: object[] = []) {
  const inputs: { name: string; input: Record<string, unknown> }[] = [];
  const client = {
    send: async (command: { constructor: { name: string }; input: Record<string, unknown> }) => {
      inputs.push({ name: command.constructor.name, input: command.input });
      return replies.shift() ?? {};
    },
  };
  return { client: client as unknown as DynamoDBDocumentClient, inputs };
}

describe("dynamo table", () => {
  it("gives a done row the keys of both indexes", async () => {
    const { client, inputs } = fakeClient();
    await createDynamoTable(client, "games").markDone(queued(summary("a")), summary("a"), NOW);
    expect(inputs[0]?.input["Item"]).toMatchObject({
      pk: "GAME#a",
      sk: "GAME",
      status: "done",
      dayKey: "DAY#2026-12-10",
      eventKey: "EVENT#wch",
    });
  });

  it("leaves the index keys off a queued or failed row", async () => {
    const { client, inputs } = fakeClient();
    const table = createDynamoTable(client, "games");
    await table.queueGame(queued(summary("a")), NOW);
    await table.markFailed(queued(summary("a")), "boom", NOW);
    for (const { input } of inputs) expect(input["Item"]).not.toHaveProperty("dayKey");
    expect(inputs[1]?.input["Item"]).toMatchObject({ status: "failed", error: "boom" });
  });

  it("asks again for keys left unprocessed and strips the table keys from the rows", async () => {
    const row = { pk: "GAME#a", sk: "GAME", id: "a", status: "queued" };
    const { client, inputs } = fakeClient([
      { Responses: { games: [] }, UnprocessedKeys: { games: { Keys: [{ pk: "GAME#a", sk: "GAME" }] } } },
      { Responses: { games: [row] } },
    ]);
    const rows = await createDynamoTable(client, "games").getGames(["a"]);
    expect(inputs).toHaveLength(2);
    expect(rows).toEqual([{ id: "a", status: "queued" }]);
  });

  it("follows the pages of an index query", async () => {
    const { client, inputs } = fakeClient([
      { Items: [{ pk: "GAME#a", id: "a" }], LastEvaluatedKey: { pk: "GAME#a" } },
      { Items: [{ pk: "GAME#b", id: "b" }] },
    ]);
    const rows = await createDynamoTable(client, "games").listEvent("wch");
    expect(rows.map((row) => row.id)).toEqual(["a", "b"]);
    expect(inputs[1]?.input).toMatchObject({ IndexName: "byEvent", ExclusiveStartKey: { pk: "GAME#a" } });
  });

  it("scans every page of the event index for all done games", async () => {
    const { client, inputs } = fakeClient([
      { Items: [{ pk: "GAME#a", eventKey: "EVENT#wch", id: "a" }], LastEvaluatedKey: { pk: "GAME#a" } },
      { Items: [{ pk: "GAME#b", eventKey: "EVENT#wch", id: "b" }] },
    ]);
    const rows = await createDynamoTable(client, "games").listAllDone();
    expect(rows).toEqual([{ id: "a" }, { id: "b" }]);
    expect(inputs.map((sent) => sent.name)).toEqual(["ScanCommand", "ScanCommand"]);
    expect(inputs[0]?.input).toEqual({ TableName: "games", IndexName: "byEvent" });
    expect(inputs[1]?.input).toMatchObject({ ExclusiveStartKey: { pk: "GAME#a" } });
  });
});
