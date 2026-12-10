// Local runner. It runs the same composers as the Lambdas, with local storage and a local Stockfish.
// `--dry` ranks the elite games of the last days and prints them. `--days <n>` sets how many days it looks back,
// and `--all` also prints the events below the group expansion tier.
// `--evals <pgn file>` evaluates one game of the file with Stockfish and prints the result. `--game <n>` picks the
// game, the first by default. Evaluations are cached under `local-content/data/evals/`.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { config } from "./src/config";
import { checkEvals } from "./src/engine/check-evals";
import { dryRun } from "./src/planner/dry-run";
import { createLocalStore } from "./src/storage/local-store";

const ENV_FILE = fileURLToPath(new URL("../.env", import.meta.url));
const DATA_ROOT = fileURLToPath(new URL("../local-content/data", import.meta.url));

export async function main(args: string[]): Promise<void> {
  loadEnv();
  const options = readOptions(args);
  if (options.dry) return dryRun({ days: options.days, all: options.all }, Date.now());
  if (options.evals) return checkEvals({ pgnPath: options.evals, gameNumber: options.game }, createLocalStore(DATA_ROOT));
  throw new Error("Pass --dry or --evals <pgn file>.");
}

interface CliOptions {
  dry: boolean;
  days: number;
  all: boolean;
  evals: string | undefined;
  game: number;
}

function loadEnv(): void {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
}

function readOptions(args: string[]): CliOptions {
  const { values } = parseArgs({
    args,
    options: {
      dry: { type: "boolean", default: false },
      days: { type: "string", default: String(config.dryRunDays) },
      all: { type: "boolean", default: false },
      evals: { type: "string" },
      game: { type: "string", default: "1" },
    },
  });
  return {
    dry: values.dry,
    days: readPositive("--days", values.days),
    all: values.all,
    evals: values.evals,
    game: readPositive("--game", values.game),
  };
}

function readPositive(flag: string, text: string): number {
  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${flag} needs a positive number, got ${text}.`);
  return value;
}

await main(process.argv.slice(2));
