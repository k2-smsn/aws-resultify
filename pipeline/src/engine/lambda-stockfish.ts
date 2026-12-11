// Readies the Stockfish binary that ships inside the analyser zip. A zip made on Windows loses the executable bit,
// and the code folder of a Lambda is read-only, so the binary is copied to `/tmp` and made executable there, once per
// container.
import { access, chmod, copyFile } from "node:fs/promises";
import { join } from "node:path";

export const BINARY_NAME = "stockfish";
const TMP_PATH = "/tmp/stockfish";

export async function prepareStockfish(codeRoot: string): Promise<string> {
  const source = join(codeRoot, BINARY_NAME);
  await requireBinary(source);
  await copyFile(source, TMP_PATH);
  await chmod(TMP_PATH, 0o755);
  return TMP_PATH;
}

async function requireBinary(path: string): Promise<void> {
  try {
    await access(path);
  } catch {
    throw new Error(`The analyser zip has no Stockfish binary at ${path}. Build it with STOCKFISH_LINUX_PATH set.`);
  }
}
