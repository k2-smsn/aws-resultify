// Bundles each Lambda handler into one ESM file with esbuild, in `dist/{name}/index.mjs`. Terraform zips each folder.
// The analyser folder also gets the Linux Stockfish binary, from `STOCKFISH_LINUX_PATH` or else from
// `vendor/stockfish`. The variable may also be set in the root `.env`. The build fails when neither exists, so an
// analyser without its engine is never shipped.
import { build } from "esbuild";
import { copyFileSync, existsSync, readdirSync, rmSync } from "node:fs";

const HANDLERS_DIR = "src/handlers";
const DIST_DIR = "dist";
const VENDOR_STOCKFISH = "vendor/stockfish";
const ENV_FILE = "../.env";

// Some dependencies are CommonJS and call `require`, which an ESM bundle does not have, so the bundle makes one.
const REQUIRE_BANNER = 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);';

await buildAll();

async function buildAll() {
  loadEnv();
  rmSync(DIST_DIR, { recursive: true, force: true });
  for (const file of listHandlers()) await bundleOne(file);
  addStockfish(findStockfish());
}

function loadEnv() {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
}

function listHandlers() {
  return readdirSync(HANDLERS_DIR).filter((name) => name.endsWith(".ts"));
}

async function bundleOne(file) {
  const name = file.replace(/\.ts$/, "");
  await build({
    entryPoints: [`${HANDLERS_DIR}/${file}`],
    outfile: `${DIST_DIR}/${name}/index.mjs`,
    bundle: true,
    platform: "node",
    target: "node24",
    format: "esm",
    minify: true,
    banner: { js: REQUIRE_BANNER },
  });
  console.log(`bundled ${name}`);
}

function findStockfish() {
  const fromEnv = process.env.STOCKFISH_LINUX_PATH;
  if (fromEnv && existsSync(fromEnv)) return fromEnv;
  if (existsSync(VENDOR_STOCKFISH)) return VENDOR_STOCKFISH;
  console.error(
    [
      "No Linux Stockfish binary for the analyser.",
      `Set STOCKFISH_LINUX_PATH to the binary, or put it at pipeline/${VENDOR_STOCKFISH}.`,
      fromEnv ? `STOCKFISH_LINUX_PATH points at ${fromEnv}, which does not exist.` : "STOCKFISH_LINUX_PATH is not set.",
      "The planner and publisher bundles are built, the analyser is not ready to deploy.",
    ].join("\n"),
  );
  process.exit(1);
}

// The name matches `BINARY_NAME` in `src/engine/lambda-stockfish.ts`, where the handler looks for it.
function addStockfish(source) {
  copyFileSync(source, `${DIST_DIR}/analyser/stockfish`);
  console.log(`added Stockfish from ${source}`);
}
