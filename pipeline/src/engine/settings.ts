// The engine settings for this run: the tuning from `config.ts` and the Stockfish binary from `STOCKFISH_PATH`, or
// the launch given, as the analyser Lambda does.
import { config } from "../config";
import type { EngineLaunch, EngineSettings } from "./types";

export function engineSettings(launch: EngineLaunch = localLaunch()): EngineSettings {
  return { ...launch, ...config.engine };
}

function localLaunch(): EngineLaunch {
  const path = process.env["STOCKFISH_PATH"];
  if (!path) throw new Error("STOCKFISH_PATH is not set. Point it at the Stockfish binary in `.env`.");
  return { path, args: [] };
}
