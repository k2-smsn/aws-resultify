// Local runner. It runs the same composers as the Lambdas, with local storage and a local Stockfish.
// `--dry` ranks the elite games of the last days and prints them. `--days <n>` sets how many days it looks back,
// and `--all` also prints the events below the group expansion tier.
import { parseArgs } from "node:util";
import { config } from "./src/config";
import { dryRun } from "./src/planner/dry-run";

export async function main(args: string[]): Promise<void> {
  const options = readOptions(args);
  if (!options.dry) throw new Error("Only --dry is available so far.");
  await dryRun({ days: options.days, all: options.all }, Date.now());
}

interface CliOptions {
  dry: boolean;
  days: number;
  all: boolean;
}

function readOptions(args: string[]): CliOptions {
  const { values } = parseArgs({
    args,
    options: {
      dry: { type: "boolean", default: false },
      days: { type: "string", default: String(config.dryRunDays) },
      all: { type: "boolean", default: false },
    },
  });
  return { dry: values.dry, days: readDays(values.days), all: values.all };
}

function readDays(text: string): number {
  const days = Number(text);
  if (!Number.isFinite(days) || days <= 0) throw new Error(`--days needs a positive number, got ${text}.`);
  return days;
}

await main(process.argv.slice(2));
