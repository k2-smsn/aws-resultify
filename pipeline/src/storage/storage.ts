// Where the pipeline keeps its working data, such as the engine caches under `evals/`. On AWS this is the data bucket.
// The local runner keeps the same keys as files under `local-content/data/`.
export interface DataStore {
  // Undefined when nothing is stored under the key.
  readJson<T>(key: string): Promise<T | undefined>;
  writeJson(key: string, value: unknown): Promise<void>;
}
