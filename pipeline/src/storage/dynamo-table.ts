// The AWS `GameTable`: one DynamoDB table.
// A game row has the key `GAME#{id}` and the sort key `GAME`. A done row also carries `dayKey` (`DAY#{yyyy-mm-dd}`) and
// `eventKey` (`EVENT#{eventId}`), which feed the sparse indexes `byDate` and `byEvent`. Both indexes sort on `pk` and
// project every attribute. A queued or failed row has neither key, so the indexes hold done games only, and a scan of
// `byEvent` reads every done game without the queued, failed and run state rows.
// The run state lives in the row `RUN#state` with the sort key `RUN`.
import { BatchGetCommand, GetCommand, PutCommand, QueryCommand, ScanCommand, type DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { doneRow, failedRow, queuedRow, type GameRecord, type GameTable } from "./game-table";

export const TABLE_KEYS = {
  partition: "pk",
  sort: "sk",
  byDate: { name: "byDate", partition: "dayKey" },
  byEvent: { name: "byEvent", partition: "eventKey" },
} as const;

// BatchGetItem takes at most 100 keys a call.
const BATCH_SIZE = 100;
const MAX_BATCH_TRIES = 5;

type Item = Record<string, unknown>;

interface Page {
  Items?: Item[] | undefined;
  LastEvaluatedKey?: Item | undefined;
}

const RUN_KEY: Item = { pk: "RUN#state", sk: "RUN" };

export function createDynamoTable(client: DynamoDBDocumentClient, tableName: string): GameTable {
  const put = (item: Item) => client.send(new PutCommand({ TableName: tableName, Item: item })).then(() => undefined);
  return {
    getGames: (ids) => getGames(client, tableName, ids),
    queueGame: (game, now) => put(gameItem(queuedRow(game, now))),
    markDone: (game, summary, now) => put(doneItem(doneRow(game, summary, now))),
    markFailed: (game, error, now) => put(gameItem(failedRow(game, error, now))),
    listDone: (days) => listDays(client, tableName, days),
    listEvent: (eventId) => queryIndex(client, tableName, TABLE_KEYS.byEvent, `EVENT#${eventId}`),
    listAllDone: () => scanIndex(client, tableName, TABLE_KEYS.byEvent),
    readLastRunAt: () => readLastRunAt(client, tableName),
    writeLastRunAt: (at) => put({ ...RUN_KEY, lastRunAt: at }),
  };
}

function gameKey(id: string): Item {
  return { pk: `GAME#${id}`, sk: "GAME" };
}

function gameItem(row: GameRecord): Item {
  return { ...gameKey(row.id), ...row };
}

function doneItem(row: GameRecord): Item {
  return { ...gameItem(row), dayKey: `DAY#${row.date}`, eventKey: `EVENT#${row.eventId}` };
}

function toRecord(item: Item): GameRecord {
  const { pk: _pk, sk: _sk, dayKey: _dayKey, eventKey: _eventKey, ...row } = item;
  return row as unknown as GameRecord;
}

async function getGames(client: DynamoDBDocumentClient, tableName: string, ids: string[]): Promise<GameRecord[]> {
  const batches = chunk([...new Set(ids)], BATCH_SIZE);
  const items = await Promise.all(batches.map((batch) => getBatch(client, tableName, batch.map(gameKey))));
  return items.flat().map(toRecord);
}

// Keys DynamoDB leaves unprocessed under load are asked for again, a few times, before the call fails.
async function getBatch(client: DynamoDBDocumentClient, tableName: string, keys: Item[]): Promise<Item[]> {
  const found: Item[] = [];
  let pending = keys;
  for (let tries = 0; pending.length > 0; tries++) {
    if (tries === MAX_BATCH_TRIES) throw new Error(`DynamoDB left ${pending.length} keys unprocessed.`);
    const response = await client.send(new BatchGetCommand({ RequestItems: { [tableName]: { Keys: pending } } }));
    found.push(...(response.Responses?.[tableName] ?? []));
    pending = response.UnprocessedKeys?.[tableName]?.Keys ?? [];
  }
  return found;
}

function queryIndex(
  client: DynamoDBDocumentClient,
  tableName: string,
  index: { name: string; partition: string },
  value: string,
): Promise<GameRecord[]> {
  return readAllPages((start) => client.send(new QueryCommand({
    TableName: tableName,
    IndexName: index.name,
    KeyConditionExpression: "#key = :value",
    ExpressionAttributeNames: { "#key": index.partition },
    ExpressionAttributeValues: { ":value": value },
    ...startAt(start),
  })));
}

// Reads every row of a sparse index.
function scanIndex(client: DynamoDBDocumentClient, tableName: string, index: { name: string }): Promise<GameRecord[]> {
  return readAllPages((start) => client.send(new ScanCommand({
    TableName: tableName,
    IndexName: index.name,
    ...startAt(start),
  })));
}

// Asks for the next page of a query or scan until DynamoDB gives no key to go on from.
async function readAllPages(readPage: (start: Item | undefined) => Promise<Page>): Promise<GameRecord[]> {
  const items: Item[] = [];
  let start: Item | undefined;
  do {
    const page = await readPage(start);
    items.push(...(page.Items ?? []));
    start = page.LastEvaluatedKey;
  } while (start);
  return items.map(toRecord);
}

function startAt(start: Item | undefined): { ExclusiveStartKey?: Item } {
  return start ? { ExclusiveStartKey: start } : {};
}

async function listDays(client: DynamoDBDocumentClient, tableName: string, days: string[]): Promise<GameRecord[]> {
  const perDay = await Promise.all(days.map((day) => queryIndex(client, tableName, TABLE_KEYS.byDate, `DAY#${day}`)));
  return perDay.flat();
}

async function readLastRunAt(client: DynamoDBDocumentClient, tableName: string): Promise<number | undefined> {
  const response = await client.send(new GetCommand({ TableName: tableName, Key: RUN_KEY }));
  const value = response.Item?.["lastRunAt"];
  return typeof value === "number" ? value : undefined;
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}
