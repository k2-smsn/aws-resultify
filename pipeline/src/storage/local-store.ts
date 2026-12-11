// The local `DataStore`: each key is a file under one root folder.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { DataStore } from "./storage";

export function createLocalStore(root: string): DataStore {
  return {
    readJson: async (key) => parseJson(await readTextFile(pathOf(root, key))),
    writeJson: async (key, value) => writeTextFile(pathOf(root, key), JSON.stringify(value)),
    readText: async (key) => readTextFile(pathOf(root, key)),
    writeText: async (key, text) => writeTextFile(pathOf(root, key), text),
  };
}

function pathOf(root: string, key: string): string {
  if (key.split("/").includes("..")) throw new Error(`Storage key may not leave the store: ${key}`);
  return join(root, ...key.split("/"));
}

function parseJson<T>(text: string | undefined): T | undefined {
  return text === undefined ? undefined : (JSON.parse(text) as T);
}

async function readTextFile(path: string): Promise<string | undefined> {
  return readFile(path, "utf8").catch(missingAsUndefined);
}

async function writeTextFile(path: string, text: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text, "utf8");
}

function missingAsUndefined(error: unknown): undefined {
  if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
  throw error;
}
