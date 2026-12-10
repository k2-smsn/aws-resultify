// A tiny stand-in for a UCI engine, so the engine wrapper can be tested without Stockfish. It scores every position
// +0.30 for the side to move with two lines. A position whose FEN has a black king on h8 and a white king on a1
// makes it exit, and one with the kings swapped makes it go silent. When `FAKE_UCI_CRASH_ONCE` names a file that does
// not exist yet, the engine creates it and exits on its first search, so a restart then succeeds.
import { existsSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const CRASH_FEN = "7k/8/8/8/8/8/8/K7 w - - 0 1";
const SILENT_FEN = "7K/8/8/8/8/8/8/k7 w - - 0 1";

let fen = "";
const reader = createInterface({ input: process.stdin });
reader.on("line", (line) => answer(line.trim()));

function answer(line) {
  if (line === "uci") print("id name Fake UCI", "uciok");
  if (line === "isready") print("readyok");
  if (line.startsWith("position fen ")) fen = line.slice("position fen ".length);
  if (line.startsWith("go")) search();
  if (line === "quit") process.exit(0);
}

function search() {
  if (fen === CRASH_FEN || crashOnce()) process.exit(3);
  if (fen === SILENT_FEN) return;
  print(
    "info depth 5 seldepth 6 multipv 1 score cp 10 nodes 100 pv e2e4",
    "info depth 6 seldepth 7 multipv 1 score cp 50 lowerbound nodes 150 pv d2d4",
    "info depth 6 seldepth 7 multipv 1 score cp 30 nodes 200 pv e2e4 e7e5",
    "info depth 6 seldepth 7 multipv 2 score cp 20 nodes 200 pv d2d4 d7d5",
    "bestmove e2e4 ponder e7e5",
  );
}

function crashOnce() {
  const marker = process.env.FAKE_UCI_CRASH_ONCE;
  if (!marker || existsSync(marker)) return false;
  writeFileSync(marker, "crashed");
  return true;
}

function print(...lines) {
  process.stdout.write(lines.map((text) => `${text}\n`).join(""));
}
