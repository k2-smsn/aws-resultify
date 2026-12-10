// Local runner. It runs the same composers as the Lambdas, with local storage and a local Stockfish.
import { config } from "./src/config";

export function main(args: string[]): void {
  printSettings(args);
}

function printSettings(args: string[]): void {
  console.log(`resultify-aws pipeline, ${config.gamesPerRun} games per run, args: ${args.join(" ") || "none"}`);
}

main(process.argv.slice(2));
