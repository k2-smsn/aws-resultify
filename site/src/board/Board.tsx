// A read-only board drawn in SVG, White at the bottom, with flat pieces, with the move shown as an arrow and its two squares marked.
import { useId } from "react";
import { boardOf, squarePosition, type Piece, type Square } from "./fen";
import { PieceShape, type PieceKind } from "./pieces";

interface BoardProps {
  fen: string;
  arrow?: [string, string] | undefined;
  label: string;
  // A small board on a game card leaves out the file letters and rank numbers, which would be too small to read.
  coords?: boolean;
  // The two squares of the last move played, marked lightly. The arrow's squares take the stronger mark.
  last?: [string, string] | undefined;
}

export function Board({ fen, arrow, label, coords = true, last }: BoardProps) {
  const markerId = useId();
  const squares = boardOf(fen);
  return (
    <svg className="board" viewBox="0 0 8 8" role="img" aria-label={label}>
      {squares.map((square) => (
        <SquareCell key={square.name} square={square} mark={markOf(square.name, arrow, last)} />
      ))}
      {coords && <Coordinates />}
      {squares.map(
        (square) => square.piece && <PieceGlyph key={square.name} name={square.name} piece={square.piece} />,
      )}
      {arrow && <MoveArrow from={arrow[0]} to={arrow[1]} markerId={markerId} />}
    </svg>
  );
}

type Mark = "marked" | "last" | undefined;

function markOf(name: string, arrow: [string, string] | undefined, last: [string, string] | undefined): Mark {
  if (arrow?.includes(name)) return "marked";
  if (last?.includes(name)) return "last";
  return undefined;
}

function SquareCell({ square, mark }: { square: Square; mark: Mark }) {
  const { x, y } = squarePosition(square.name);
  const shade = (x + y) % 2 === 0 ? "light" : "dark";
  return <rect x={x} y={y} width={1} height={1} className={`sq sq-${shade}${mark ? ` sq-${mark}` : ""}`} />;
}

const FILES = "abcdefgh";

// File letters along the bottom edge and rank numbers along the left edge, inside the squares.
function Coordinates() {
  return (
    <g className="coords" aria-hidden="true">
      {[...FILES].map((file, x) => (
        <text key={file} x={x + 0.94} y={7.94} textAnchor="end">
          {file}
        </text>
      ))}
      {[8, 7, 6, 5, 4, 3, 2, 1].map((rank, y) => (
        <text key={rank} x={0.06} y={y + 0.24}>
          {rank}
        </text>
      ))}
    </g>
  );
}

// A piece is drawn on a 100 by 100 square, so it is scaled down to fill its one square of the board.
function PieceGlyph({ name, piece }: { name: string; piece: Piece }) {
  const { x, y } = squarePosition(name);
  const white = piece === piece.toUpperCase();
  return (
    <g transform={`translate(${x} ${y}) scale(0.01)`} aria-hidden="true">
      <PieceShape kind={piece.toLowerCase() as PieceKind} white={white} />
    </g>
  );
}

// The arrow runs between square centres and stops short of the target centre, so its head sits inside the square.
function MoveArrow({ from, to, markerId }: { from: string; to: string; markerId: string }) {
  const start = squarePosition(from);
  const end = squarePosition(to);
  const tip = shorten(start, end, 0.3);
  return (
    <g className="arrow" aria-hidden="true">
      <defs>
        <marker id={markerId} viewBox="0 0 10 10" refX="1" refY="5" markerWidth="3" markerHeight="3" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" />
        </marker>
      </defs>
      <line x1={start.x + 0.5} y1={start.y + 0.5} x2={tip.x + 0.5} y2={tip.y + 0.5} markerEnd={`url(#${markerId})`} />
    </g>
  );
}

function shorten(start: { x: number; y: number }, end: { x: number; y: number }, by: number): { x: number; y: number } {
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const keep = length === 0 ? 1 : (length - by) / length;
  return { x: start.x + (end.x - start.x) * keep, y: start.y + (end.y - start.y) * keep };
}
