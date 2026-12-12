// A store of files under keys, such as `evals/{id}.json`. On AWS a store is a bucket: the data bucket holds the
// working data and the site bucket holds what the site serves. The local runner keeps the same keys as files.
export interface DataStore {
  // Undefined when nothing is stored under the key.
  readJson<T>(key: string): Promise<T | undefined>;
  writeJson(key: string, value: unknown): Promise<void>;
  // Undefined when nothing is stored under the key.
  readText(key: string): Promise<string | undefined>;
  writeText(key: string, text: string, contentType: string): Promise<void>;
}

export const JSON_TYPE = "application/json; charset=utf-8";
export const HTML_TYPE = "text/html; charset=utf-8";
export const RSS_TYPE = "application/rss+xml; charset=utf-8";
