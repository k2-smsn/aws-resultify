// The local `DataStore`: each key is a JSON file under one root folder.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { DataStore } from "./storage";

export function createLocalStore(root: string): DataStore {
  return {
    readJson: async (key) => readJsonFile(pathOf(root, key)),
    writeJson: async (key, value) => writeJsonFile(pathOf(root, key), value),
  };
}

function pathOf(root: string, key: string): string {
  if (key.split("/").includes("..")) throw new Error(`Storage key may not leave the store: ${key}`);
  return join(root, ...key.split("/"));
}

async function readJsonFile<T>(path: string): Promise<T | undefined> {
  const text = await readFile(path, "utf8").catch(missingAsUndefined);
  return text === undefined ? undefined : (JSON.parse(text) as T);
}

async function writeJsonFile(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value), "utf8");
}

function missingAsUndefined(error: unknown): undefined {
  if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
  throw error;
}
