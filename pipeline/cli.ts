// Local runner. It runs the same composers as the Lambdas, with local storage and a local Stockfish.
// `--dry` ranks the elite games of the last days and prints them. `--days <n>` sets how many days it looks back,
// and `--all` also prints the events below the group expansion tier.
// `--evals <pgn file>` evaluates one game of the file with Stockfish and prints the result. `--game <n>` picks the
// game, the first by default. Evaluations are cached under `local-content/data/evals/`.
// `--round <id>` analyses the top games of one round of an elite event and has Bedrock write their text, and
// `--pgn <file>` does the same for one game of a PGN file, picked with `--game <n>`. Games already in the table are
// skipped unless `--again` is passed. Each game is recorded in `local-content/table.json`, and the done games are
// published into `local-content/site/`: the game files, `content/index.json`, the event listings and the game and
// event pages, built on a copy of `site/index.html`. With `--no-ai` both stop at the facts, which go to
// `local-content/data/facts/`, and nothing is recorded or published.
// `--write <id,id>` writes the text again for games already analysed, from their stored facts and evaluations, and
// publishes them.
// `--backfill <n>` queues on AWS the newest n elite games of the last `--days` that the table does not have. It needs
// `GAMES_TABLE`, `GAMES_QUEUE_URL` and AWS credentials, such as `AWS_PROFILE=resultify-aws`.
// `--resummarize local` or `--resummarize aws` writes the summary of every done game again from its game file, so
// older rows gain new summary fields. On AWS it needs `GAMES_TABLE`, `SITE_BUCKET` and AWS credentials.
// `--add-moves local` or `--add-moves aws` adds every move to the published file of each done game that has none,
// from its stored facts. On AWS it needs `GAMES_TABLE`, `DATA_BUCKET`, `SITE_BUCKET` and AWS credentials.
import { existsSync } from "node:fs";
import { copyFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { analyseRun } from "./src/analyser/analyse-run";
import { factsRun } from "./src/analyser/facts-run";
import type { PipelineStores } from "./src/analyser/process-game";
import { writeRun } from "./src/analyser/write-run";
import { config } from "./src/config";
import { checkEvals } from "./src/engine/check-evals";
import { pipelineStores, plannerDeps, resummarizeStores } from "./src/aws/aws-deps";
import { backfill } from "./src/planner/backfill";
import { dryRun } from "./src/planner/dry-run";
import { addMoves } from "./src/publish/add-moves";
import { resummarize } from "./src/publish/resummarize";
import { siteKeys } from "./src/publish/site-keys";
import { createLocalStore } from "./src/storage/local-store";
import { createLocalTable } from "./src/storage/local-table";
import { createBedrockModel } from "./src/writer/bedrock-model";

const ENV_FILE = fileURLToPath(new URL("../.env", import.meta.url));
const DATA_ROOT = fileURLToPath(new URL("../local-content/data", import.meta.url));
const SITE_ROOT = fileURLToPath(new URL("../local-content/site", import.meta.url));
const TABLE_FILE = fileURLToPath(new URL("../local-content/table.json", import.meta.url));
const SITE_TEMPLATE = fileURLToPath(new URL("../site/index.html", import.meta.url));

export async function main(args: string[]): Promise<void> {
  loadEnv();
  const options = readOptions(args);
  if (options.dry) return dryRun({ days: options.days, all: options.all }, Date.now());
  if (options.backfill) return backfillRun(options);
  if (options.resummarize) return resummarizeRun(options.resummarize);
  if (options.addMoves) return addMovesRun(options.addMoves);
  if (options.evals) return checkEvals({ pgnPath: options.evals, gameNumber: options.game }, createLocalStore(DATA_ROOT));
  if (options.noAi) return factsRun(analyseOptions(options), localStores());
  if (options.write) return writeRun(options.write.split(","), await publishingStores(), createBedrockModel());
  if (options.round || options.pgn) return analyseRun(analyseOptions(options), await publishingStores(), createBedrockModel());
  throw new Error("Pass --dry, --backfill <n>, --resummarize <local|aws>, --add-moves <local|aws>, --evals <pgn file>, --round <id>, --pgn <file> or --write <id>.");
}

async function backfillRun(options: CliOptions): Promise<void> {
  const now = Date.now();
  const window = { since: now - options.days * 86_400_000, until: now };
  const queued = await backfill(plannerDeps(), window, readPositive("--backfill", options.backfill ?? ""));
  console.log(queued.length > 0 ? `Queued ${queued.length}: ${queued.join(", ")}` : "No new games to queue.");
}

// A local run rewrites the local table from the local site files.
async function resummarizeRun(target: string): Promise<void> {
  const stores = resummarizeTarget(target);
  const ids = await resummarize(stores);
  console.log(`Rewrote ${ids.length} summaries: ${ids.join(", ")}`);
}

function resummarizeTarget(target: string) {
  if (target === "aws") return resummarizeStores();
  if (target === "local") return { site: createLocalStore(SITE_ROOT), table: createLocalTable(TABLE_FILE) };
  throw new Error(`--resummarize needs local or aws, got ${target}.`);
}

async function addMovesRun(target: string): Promise<void> {
  const ids = await addMoves(addMovesTarget(target));
  console.log(`Added moves to ${ids.length} games: ${ids.join(", ")}`);
}

function addMovesTarget(target: string) {
  if (target === "aws") return pipelineStores();
  if (target === "local") return { ...localStores(), table: createLocalTable(TABLE_FILE) };
  throw new Error(`--add-moves needs local or aws, got ${target}.`);
}

interface CliOptions {
  dry: boolean;
  backfill: string | undefined;
  resummarize: string | undefined;
  addMoves: string | undefined;
  days: number;
  all: boolean;
  evals: string | undefined;
  game: number;
  noAi: boolean;
  again: boolean;
  write: string | undefined;
  round: string | undefined;
  pgn: string | undefined;
}

function loadEnv(): void {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
}

function localStores() {
  return { data: createLocalStore(DATA_ROOT), site: createLocalStore(SITE_ROOT) };
}

// The stores of a run that publishes, with the page template copied fresh from the site, so a change to
// `site/index.html` shows on the next run.
async function publishingStores(): Promise<PipelineStores> {
  await copyTemplate();
  return { ...localStores(), table: createLocalTable(TABLE_FILE) };
}

async function copyTemplate(): Promise<void> {
  const target = `${SITE_ROOT}/${siteKeys.template}`;
  await mkdir(dirname(target), { recursive: true });
  await copyFile(SITE_TEMPLATE, target);
}

function analyseOptions(options: CliOptions) {
  return { round: options.round, pgn: options.pgn, gameNumber: options.game, again: options.again };
}

function readOptions(args: string[]): CliOptions {
  const { values } = parseArgs({
    args,
    options: {
      dry: { type: "boolean", default: false },
      backfill: { type: "string" },
      resummarize: { type: "string" },
      "add-moves": { type: "string" },
      days: { type: "string", default: String(config.dryRunDays) },
      all: { type: "boolean", default: false },
      evals: { type: "string" },
      game: { type: "string", default: "1" },
      "no-ai": { type: "boolean", default: false },
      again: { type: "boolean", default: false },
      write: { type: "string" },
      round: { type: "string" },
      pgn: { type: "string" },
    },
  });
  return {
    dry: values.dry,
    backfill: values.backfill,
    resummarize: values.resummarize,
    addMoves: values["add-moves"],
    days: readPositive("--days", values.days),
    all: values.all,
    evals: values.evals,
    game: readPositive("--game", values.game),
    noAi: values["no-ai"],
    again: values.again,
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
