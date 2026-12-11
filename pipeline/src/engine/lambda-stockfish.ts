// Readies the Stockfish folder that ships inside the analyser zip. The official Linux build needs glibc 2.35, and the
// Lambda runtime has an older glibc, so the folder also holds the glibc loader, `libc.so.6` and `libm.so.6` of a newer
// release. Stockfish is started through that loader, which links it to the bundled libraries and leaves the system
// ones to Node. A zip made on Windows loses the executable bit, and the code folder of a Lambda is read-only, so the
// files are copied to `/tmp` and made executable there, once per container.
import { access, chmod, copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { EngineLaunch } from "./types";

export const FOLDER_NAME = "stockfish";
export const BINARY_NAME = "stockfish";
export const LOADER_NAME = "ld-linux-x86-64.so.2";
export const BUNDLE_FILES = [BINARY_NAME, LOADER_NAME, "libc.so.6", "libm.so.6"];
const TMP_FOLDER = "/tmp/stockfish";

export async function prepareStockfish(codeRoot: string, target: string = TMP_FOLDER): Promise<EngineLaunch> {
  const source = join(codeRoot, FOLDER_NAME);
  await requireBundle(source);
  await copyBundle(source, target);
  return launchOf(target);
}

async function requireBundle(folder: string): Promise<void> {
  for (const name of BUNDLE_FILES) await requireFile(join(folder, name));
}

async function requireFile(path: string): Promise<void> {
  try {
    await access(path);
  } catch {
    throw new Error(`The analyser zip has no Stockfish bundle file at ${path}. Build it with STOCKFISH_LINUX_DIR set.`);
  }
}

async function copyBundle(source: string, target: string): Promise<void> {
  await mkdir(target, { recursive: true });
  for (const name of BUNDLE_FILES) await copyExecutable(join(source, name), join(target, name));
}

async function copyExecutable(from: string, to: string): Promise<void> {
  await copyFile(from, to);
  await chmod(to, 0o755);
}

// The loader runs Stockfish as its argument, and `--library-path` makes it look in the bundle before the system.
function launchOf(folder: string): EngineLaunch {
  return {
    path: join(folder, LOADER_NAME),
    args: ["--library-path", folder, join(folder, BINARY_NAME)],
  };
}
