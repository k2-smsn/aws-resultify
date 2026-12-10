// Splits a multi-game PGN, such as a Lichess round, and reads the tag pairs of one game.

export type Headers = Record<string, string>;

export function splitPgn(text: string): string[] {
  return normalizeNewlines(text)
    .split(/\n\s*\n(?=\[Event )/)
    .map((game) => game.trim())
    .filter((game) => game.length > 0);
}

export function readHeaders(game: string): Headers {
  const headers: Headers = {};
  for (const match of game.matchAll(/^\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm)) {
    headers[match[1]!] = unescapeTagValue(match[2]!);
  }
  return headers;
}

export function readMovetext(game: string): string {
  return game.replace(/^\[.*\]\s*$/gm, "").trim();
}

function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, "\n");
}

function unescapeTagValue(value: string): string {
  return value.replace(/\\(["\\])/g, "$1");
}
