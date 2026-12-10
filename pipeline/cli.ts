// Local runner. It runs the same composers as the Lambdas, with local storage and a local Stockfish.
// `--dry` ranks the elite games of the last days and prints them. `--days <n>` sets how many days it looks back,
// and `--all` also prints the events below the group expansion tier.
// `--evals <pgn file>` evaluates one game of the file with Stockfish and prints the result. `--game <n>` picks the
// game, the first by default. Evaluations are cached under `local-content/data/evals/`.
// `--round <id>` analyses the top games of one round of an elite event and has Bedrock write their text, and
// `--pgn <file>` does the same for one game of a PGN file, picked with `--game <n>`. With `--no-ai` both stop at
// the facts. The facts go to `local-content/data/facts/` and the game files to `local-content/content/games/`.
// `--write <id,id>` writes the text again for games already analysed, from their stored facts and evaluations.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { analyseRun } from "./src/analyser/analyse-run";
import { writeRun } from "./src/analyser/write-run";
import { config } from "./src/config";
import { checkEvals } from "./src/engine/check-evals";
import { dryRun } from "./src/planner/dry-run";
import { createLocalStore } from "./src/storage/local-store";
import { createBedrockModel } from "./src/writer/bedrock-model";

const ENV_FILE = fileURLToPath(new URL("../.env", import.meta.url));
const DATA_ROOT = fileURLToPath(new URL("../local-content/data", import.meta.url));
const CONTENT_ROOT = fileURLToPath(new URL("../local-content/content", import.meta.url));

export async function main(args: string[]): Promise<void> {
  loadEnv();
  const options = readOptions(args);
  if (options.dry) return dryRun({ days: options.days, all: options.all }, Date.now());
  if (options.evals) return checkEvals({ pgnPath: options.evals, gameNumber: options.game }, createLocalStore(DATA_ROOT));
  if (options.write) return writeRun(options.write.split(","), localStores(), createBedrockModel());
  if (options.round || options.pgn) return analyseRun(analyseOptions(options), localStores(), modelFor(options));
  throw new Error("Pass --dry, --evals <pgn file>, --round <id>, --pgn <file> or --write <id>.");
}

interface CliOptions {
  dry: boolean;
  days: number;
  all: boolean;
  evals: string | undefined;
  game: number;
  noAi: boolean;
  write: string | undefined;
  round: string | undefined;
  pgn: string | undefined;
}

function loadEnv(): void {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
}

function localStores() {
  return { data: createLocalStore(DATA_ROOT), content: createLocalStore(CONTENT_ROOT) };
}

function analyseOptions(options: CliOptions) {
  return { round: options.round, pgn: options.pgn, gameNumber: options.game };
}

function modelFor(options: CliOptions) {
  return options.noAi ? undefined : createBedrockModel();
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
      "no-ai": { type: "boolean", default: false },
      write: { type: "string" },
      round: { type: "string" },
      pgn: { type: "string" },
    },
  });
  return {
    dry: values.dry,
    days: readPositive("--days", values.days),
    all: values.all,
    evals: values.evals,
    game: readPositive("--game", values.game),
    noAi: values["no-ai"],
    write: values.write,
    round: values.round,
    pgn: values.pgn,
  };
}

function readPositive(flag: string, text: string): number {
  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${flag} needs a positive number, got ${text}.`);
  return value;
}

await main(process.argv.slice(2));
