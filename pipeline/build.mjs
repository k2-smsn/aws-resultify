// Bundles each Lambda handler into one ESM file with esbuild.
import { build } from "esbuild";
import { readdirSync } from "node:fs";

const HANDLERS_DIR = "src/handlers";

await bundleAll(listHandlers());

function listHandlers() {
  return readdirSync(HANDLERS_DIR).filter((name) => name.endsWith(".ts"));
}

async function bundleAll(handlers) {
  for (const file of handlers) await bundleOne(file);
}

async function bundleOne(file) {
  const name = file.replace(/\.ts$/, "");
  await build({
    entryPoints: [`${HANDLERS_DIR}/${file}`],
    outfile: `dist/${name}/index.mjs`,
    bundle: true,
    platform: "node",
    target: "node24",
    format: "esm",
    minify: true,
  });
  console.log(`bundled ${name}`);
}
