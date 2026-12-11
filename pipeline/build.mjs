// Bundles each Lambda handler into one ESM file with esbuild, in `dist/{name}/index.mjs`. Terraform zips each folder.
// The analyser folder also gets the Linux Stockfish bundle, from the folder in `STOCKFISH_LINUX_DIR` or else from
// `vendor/stockfish-linux`. The variable may also be set in the root `.env`. The bundle is the Stockfish binary
// with the glibc loader, `libc.so.6` and `libm.so.6` it needs, as `src/engine/lambda-stockfish.ts` explains. The
// build fails when a file is missing, so an analyser without its engine is never shipped.
import { build } from "esbuild";
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const HANDLERS_DIR = "src/handlers";
const DIST_DIR = "dist";
const VENDOR_STOCKFISH = "vendor/stockfish-linux";
// The same names as `FOLDER_NAME` and `BUNDLE_FILES` in `src/engine/lambda-stockfish.ts`, where the handler looks.
const BUNDLE_FOLDER = "stockfish";
const BUNDLE_FILES = ["stockfish", "ld-linux-x86-64.so.2", "libc.so.6", "libm.so.6"];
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
  const fromEnv = process.env.STOCKFISH_LINUX_DIR;
  const folder = fromEnv || VENDOR_STOCKFISH;
  const missing = BUNDLE_FILES.filter((name) => !existsSync(join(folder, name)));
  if (missing.length === 0) return folder;
  console.error(
    [
      "No complete Linux Stockfish bundle for the analyser.",
      `${folder} is missing ${missing.join(", ")}.`,
      `Set STOCKFISH_LINUX_DIR to a folder with ${BUNDLE_FILES.join(", ")}, or fill pipeline/${VENDOR_STOCKFISH}.`,
      "The planner and publisher bundles are built, the analyser is not ready to deploy.",
    ].join("\n"),
  );
  process.exit(1);
}

function addStockfish(source) {
  const target = `${DIST_DIR}/analyser/${BUNDLE_FOLDER}`;
  mkdirSync(target, { recursive: true });
  for (const name of BUNDLE_FILES) copyFileSync(join(source, name), join(target, name));
  console.log(`added the Stockfish bundle from ${source}`);
}
