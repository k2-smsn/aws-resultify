// Finds the chess moves a piece of text names, such as `25.Rd3`, `25...Rxd3+`, `Nf3`, `dxe5` or `O-O`.
// A bare square such as `e4` is read as a square, not a move, because prose names squares all the time. With a move
// number or a leading `...` it is a move.

export interface MoveMention {
  // As written in the text.
  text: string;
  // The move without check signs or annotations, such as `Rxd3`.
  san: string;
  // The move with its number, such as `25...Rxd3`. Undefined when the text gives no number.
  label: string | undefined;
}

export function findMoveMentions(text: string): MoveMention[] {
  return [...text.matchAll(MOVE_PATTERN)].flatMap((match) => toMention(match) ?? []);
}

// A move without check signs or annotations, so `Rxd3+`, `Rxd3#` and `Rxd3!?` all read as `Rxd3`.
export function plainMove(san: string): string {
  return san.replace(/[+#!?]+$/, "");
}

const SAN = String.raw`O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8](?:=[QRBN])?|[a-h][1-8](?:=[QRBN])?`;
const MOVE_PATTERN = new RegExp(String.raw`(?<![\w.-])(?:(\d+)\s*(\.\.\.|\u2026|\.)\s*|(\.\.\.|\u2026))?(${SAN})[+#]?[!?]*(?![\w-])`, "g");

// Undefined for a bare square.
function toMention(match: RegExpMatchArray): MoveMention | undefined {
  const [text, number, dots, blackMark, san] = match;
  const plain = plainMove(san!);
  if (!number && !blackMark && isSquare(plain)) return undefined;
  return { text, san: plain, label: number ? `${number}${dots === "." ? "." : "..."}${plain}` : undefined };
}

function isSquare(san: string): boolean {
  return /^[a-h][1-8]$/.test(san);
}
