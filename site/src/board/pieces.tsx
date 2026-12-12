// The chess pieces as flat shapes on a 100 by 100 square, standing on a shared base. Each piece is one body drawn in
// the side's fill with an outline, and a few details such as the knight's eye drawn in the opposite colour. The
// shapes are drawn for this site, so a board looks the same on every device without depending on a font.
import type { ReactNode } from "react";

export type PieceKind = "k" | "q" | "r" | "b" | "n" | "p";

const BASE = <rect className="piece-body" x="24" y="80" width="52" height="9" rx="4.5" />;

const SHAPES: Record<PieceKind, ReactNode> = {
  p: (
    <>
      <circle className="piece-body" cx="50" cy="31" r="12" />
      <path className="piece-body" d="M37 80C38.5 66 44 58 44.5 47h11C56 58 61.5 66 63 80Z" />
      <rect className="piece-body" x="39" y="44" width="22" height="6" rx="3" />
    </>
  ),
  r: (
    <>
      <path className="piece-body" d="M30 20h10v8h5v-8h10v8h5v-8h10v20H30Z" />
      <path className="piece-body" d="M35 40h30l-2.5 40h-25Z" />
      <path className="piece-detail" d="M36 50h28" />
    </>
  ),
  b: (
    <>
      <circle className="piece-body" cx="50" cy="13" r="4.5" />
      <path className="piece-body" d="M50 18C63 28 67 41 60 54H40C33 41 37 28 50 18Z" />
      <path className="piece-body" d="M41 56h18c0 9 3 16 6 24H35c3-8 6-15 6-24Z" />
      <path className="piece-detail" d="M55 29l-9 12" />
    </>
  ),
  n: (
    <>
      <path
        className="piece-body"
        d="M35 80c0-13 5-21 12-28-6 0-11 2-15-1-3-5 1-12 9-19l2-12 7 6c13 0 22 12 20 30-1 10-4 18-4 24Z"
      />
      <circle className="piece-detail piece-eye" cx="47" cy="36" r="2.6" />
    </>
  ),
  q: (
    <>
      <circle className="piece-body" cx="27" cy="31" r="5" />
      <circle className="piece-body" cx="50" cy="20" r="5" />
      <circle className="piece-body" cx="73" cy="31" r="5" />
      <path className="piece-body" d="M28 36l8 26h28l8-26-12 12-10-21-10 21Z" />
      <path className="piece-body" d="M36 62h28c-1 7 0 12 2 18H34c2-6 3-11 2-18Z" />
    </>
  ),
  k: (
    <>
      <path className="piece-body" d="M46.5 8h7v7h7v7h-7v8h-7v-8h-7v-7h7Z" />
      <path className="piece-body" d="M33 42c0-12 34-12 34 0 0 10-6 15-8 20H41c-2-5-8-10-8-20Z" />
      <path className="piece-body" d="M38 62h24c-1 7 0 12 2 18H36c2-6 3-11 2-18Z" />
    </>
  ),
};

// One piece drawn on a 100 by 100 square, filled by the side it belongs to.
export function PieceShape({ kind, white }: { kind: PieceKind; white: boolean }) {
  return (
    <g className={`piece ${white ? "piece-white" : "piece-black"}`}>
      {BASE}
      {SHAPES[kind]}
    </g>
  );
}
