// Turns the output lines of one UCI search into a position evaluation. The engine scores from the side to move, so
// scores are turned to White's point of view here.
import type { EngineLine, PositionEval } from "./types";

interface InfoLine {
  depth: number;
  multiPv: number;
  line: EngineLine;
}

export function readSearch(fen: string, output: string[]): PositionEval {
  const infos = output.map(readInfo).filter((info) => info !== undefined);
  const deepest = deepestPerLine(infos);
  const sign = whiteSign(fen);
  return {
    fen,
    depth: maxDepth(deepest),
    lines: deepest.map((info) => toWhiteView(info.line, sign)),
  };
}

// Only exact scores count. Lines with a `lowerbound` or `upperbound` score come from a search that has not settled.
function readInfo(text: string): InfoLine | undefined {
  const tokens = text.split(/\s+/);
  if (tokens[0] !== "info" || tokens.includes("lowerbound") || tokens.includes("upperbound")) return undefined;
  const score = readScore(tokens);
  if (!score) return undefined;
  return { depth: numberAfter(tokens, "depth") ?? 0, multiPv: numberAfter(tokens, "multipv") ?? 1, line: { ...score, pv: readPv(tokens) } };
}

function readScore(tokens: string[]): { cp: number } | { mate: number } | undefined {
  const at = tokens.indexOf("score");
  if (at < 0) return undefined;
  const value = Number(tokens[at + 2]);
  if (tokens[at + 1] === "cp") return { cp: value };
  if (tokens[at + 1] === "mate") return { mate: value };
  return undefined;
}

function readPv(tokens: string[]): string[] {
  const at = tokens.indexOf("pv");
  return at < 0 ? [] : tokens.slice(at + 1);
}

function numberAfter(tokens: string[], key: string): number | undefined {
  const at = tokens.indexOf(key);
  return at < 0 ? undefined : Number(tokens[at + 1]);
}

// The last line of each MultiPV slot at the greatest depth reached, best line first.
function deepestPerLine(infos: InfoLine[]): InfoLine[] {
  const depth = maxDepth(infos);
  const bySlot = new Map<number, InfoLine>();
  for (const info of infos) if (info.depth === depth) bySlot.set(info.multiPv, info);
  return [...bySlot.values()].sort((a, b) => a.multiPv - b.multiPv);
}

function maxDepth(infos: { depth: number }[]): number {
  return infos.reduce((max, info) => Math.max(max, info.depth), 0);
}

function whiteSign(fen: string): 1 | -1 {
  return fen.split(" ")[1] === "b" ? -1 : 1;
}

// A mate of 0 stays 0, because it names the side to move in the position, not a side.
function toWhiteView(line: EngineLine, sign: 1 | -1): EngineLine {
  if (line.mate !== undefined) return { mate: line.mate === 0 ? 0 : line.mate * sign, pv: line.pv };
  return { cp: (line.cp ?? 0) * sign, pv: line.pv };
}
