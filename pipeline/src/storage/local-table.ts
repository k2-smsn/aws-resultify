// The local `GameTable`: every row lives in one JSON file, read and written whole on each change. The local runner
// runs one game at a time, so nothing writes the file at the same moment.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { doneRow, failedRow, queuedRow, type GameRecord, type GameTable } from "./game-table";

interface TableFile {
  games: Record<string, GameRecord>;
  lastRunAt?: number;
}

export function createLocalTable(path: string): GameTable {
  const change = async (edit: (file: TableFile) => TableFile) => writeTable(path, edit(await readTable(path)));
  return {
    getGames: async (ids) => pickGames(await readTable(path), ids),
    queueGame: (game, now) => change((file) => withGame(file, queuedRow(game, now))),
    markDone: (game, summary, now) => change((file) => withGame(file, doneRow(game, summary, now))),
    markFailed: (game, error, now) => change((file) => withGame(file, failedRow(game, error, now))),
    listDone: async (days) => doneGames(await readTable(path)).filter((row) => days.includes(row.date)),
    listEvent: async (eventId) => doneGames(await readTable(path)).filter((row) => row.eventId === eventId),
    listAllDone: async () => doneGames(await readTable(path)),
    readLastRunAt: async () => (await readTable(path)).lastRunAt,
    writeLastRunAt: (at) => change((file) => ({ ...file, lastRunAt: at })),
  };
}

async function readTable(path: string): Promise<TableFile> {
  const text = await readFile(path, "utf8").catch(missingAsUndefined);
  return text === undefined ? { games: {} } : (JSON.parse(text) as TableFile);
}

async function writeTable(path: string, file: TableFile): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(file, null, 2), "utf8");
}

function withGame(file: TableFile, row: GameRecord): TableFile {
  return { ...file, games: { ...file.games, [row.id]: row } };
}

function pickGames(file: TableFile, ids: string[]): GameRecord[] {
  return ids.flatMap((id) => file.games[id] ?? []);
}

function doneGames(file: TableFile): GameRecord[] {
  return Object.values(file.games).filter((row) => row.status === "done");
}

function missingAsUndefined(error: unknown): undefined {
  if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
  throw error;
}
