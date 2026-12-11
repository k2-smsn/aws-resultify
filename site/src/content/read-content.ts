// Reads the JSON the publisher writes under `/content/`. A file is kept in memory for a few minutes, so going Back
// shows the page at once and the browser can put the scroll position back where it was.
const KEEP_MS = 5 * 60_000;

interface Entry {
  readAt: number;
  value: Promise<unknown>;
}

const cache = new Map<string, Entry>();

// Null when the file does not exist.
export function readContent<T>(path: string): Promise<T | null> {
  const entry = freshEntry(cache.get(path), Date.now()) ?? startRead(path);
  return entry.value as Promise<T | null>;
}

function freshEntry(entry: Entry | undefined, now: number): Entry | undefined {
  return entry && now - entry.readAt < KEEP_MS ? entry : undefined;
}

// A failed read is forgotten, so the next visit tries again.
function startRead(path: string): Entry {
  const entry = { readAt: Date.now(), value: fetchJson(path) };
  cache.set(path, entry);
  entry.value.catch(() => cache.delete(path));
  return entry;
}

async function fetchJson(path: string): Promise<unknown> {
  const response = await fetch(path);
  if (isMissing(response)) return null;
  if (!response.ok) throw new Error(`Reading ${path} failed with status ${response.status}.`);
  return response.json();
}

// S3 answers a missing key with 404, and the dev server answers it with the app page, so any answer that is not
// JSON counts as missing.
function isMissing(response: Response): boolean {
  return response.status === 404 || !(response.headers.get("content-type") ?? "").includes("json");
}
