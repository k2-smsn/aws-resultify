// The engine settings for this run: the tuning from `config.ts` and the Stockfish binary from `STOCKFISH_PATH`, or
// from the path given, as the analyser Lambda does.
import { config } from "../config";
import type { EngineSettings } from "./types";

export function engineSettings(path: string = stockfishPath()): EngineSettings {
  return { path, args: [], ...config.engine };
}

function stockfishPath(): string {
  const path = process.env["STOCKFISH_PATH"];
  if (!path) throw new Error("STOCKFISH_PATH is not set. Point it at the Stockfish binary in `.env`.");
  return path;
}
