// The board beside a game's text when the game file has every move: the track of the game, the board at the point
// shown, a caption, buttons to step through the game and the list of every move. Key moves stay marked in the list
// and on the board, and the board jumps to each section as it scrolls into view.
import { useEffect, useRef } from "react";
import type { GameMove, Section } from "@resultify-aws/shared";
import { frameAt, moveNumber, pointForMove, pointOf, sectionAt, type ViewerFrame } from "../content/game-viewer";
import { useViewerPoint } from "../content/use-viewer-point";
import { GameTrack } from "./GameTrack";
import { StageBoard } from "./StageBoard";

interface GameViewerProps {
  moves: GameMove[];
  sections: Section[];
  // The section in view.
  active: number;
}

export function GameViewer({ moves, sections, active }: GameViewerProps) {
  const { point, goTo, step } = useViewerPoint(moves, sections, active);
  const frame = frameAt(moves, sections, point);
  return (
    <>
      <GameTrack
        sections={sections}
        active={sectionAt(sections, point)}
        length={moves.length}
        point={point}
        onPick={(section) => goTo(pointOf(section))}
      />
      <figure className="pinned-figure">
        <StageBoard fen={frame.fen} arrow={frame.key?.section.arrow} last={frame.last} label={boardLabel(moves, point)} />
        <ViewerCaption frame={frame} moves={moves} point={point} />
      </figure>
      <ViewerControls point={point} length={moves.length} goTo={goTo} step={step} />
      <MoveList moves={moves} sections={sections} point={point} next={frame.key !== undefined} goTo={goTo} />
    </>
  );
}

function moveText(moves: GameMove[], ply: number): string {
  return `${moveNumber(ply)}${moves[ply - 1]?.san ?? ""}`;
}

function boardLabel(moves: GameMove[], point: number): string {
  return point === 0 ? "The start position" : `The board after ${moveText(moves, point)}`;
}

function ViewerCaption({ frame, moves, point }: { frame: ViewerFrame; moves: GameMove[]; point: number }) {
  if (frame.key) {
    return (
      <figcaption className="caption">
        <span className="pinned-number">{frame.key.number}</span>
        <strong>{moveText(moves, point + 1)}</strong> {frame.key.section.title}
      </figcaption>
    );
  }
  return (
    <figcaption className="caption">
      {point === 0 ? "The start position" : <>After <strong>{moveText(moves, point)}</strong></>}
    </figcaption>
  );
}

interface ControlsProps {
  point: number;
  length: number;
  goTo: (point: number) => void;
  step: (moves: number) => void;
}

// Each button names its step in words for screen readers, and the arrow keys do the same steps.
function ViewerControls({ point, length, goTo, step }: ControlsProps) {
  return (
    <div className="viewer-controls" role="group" aria-label="Step through the game">
      <StepButton label="Start position" path="M6 5v14M18 6l-8 6 8 6Z" disabled={point === 0} onClick={() => goTo(0)} />
      <StepButton label="Previous move" path="M15 6l-7 6 7 6" disabled={point === 0} onClick={() => step(-1)} />
      <span className="viewer-count">
        {point} of {length}
      </span>
      <StepButton label="Next move" path="M9 6l7 6-7 6" disabled={point === length} onClick={() => step(1)} />
      <StepButton label="Last move" path="M18 5v14M6 6l8 6-8 6Z" disabled={point === length} onClick={() => goTo(length)} />
    </div>
  );
}

interface StepButtonProps {
  label: string;
  path: string;
  disabled: boolean;
  onClick: () => void;
}

function StepButton({ label, path, disabled, onClick }: StepButtonProps) {
  return (
    <button type="button" className="step" aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={path} />
      </svg>
    </button>
  );
}

interface MoveListProps {
  moves: GameMove[];
  sections: Section[];
  point: number;
  // True when the next move is a key move whose arrow the board shows.
  next: boolean;
  goTo: (point: number) => void;
}

// Every move as a button, key moves marked. The list keeps the move on the board in view as the reader steps, or the
// key move that comes next when the board shows its arrow.
function MoveList({ moves, sections, point, next, goTo }: MoveListProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const focus = next ? point + 1 : point;
  useEffect(() => keepInView(listRef.current, focus), [focus]);
  const keys = new Set(sections.map((section) => section.ply));
  return (
    <ol className="move-list" ref={listRef} aria-label="Every move of the game">
      {moves.map((move, index) => (
        <li key={index} className={index % 2 === 0 ? "move-white" : "move-black"}>
          <button
            type="button"
            className={moveClass(keys.has(index + 1), next && index === point)}
            aria-current={index + 1 === point ? "step" : undefined}
            data-ply={index + 1}
            onClick={() => goTo(pointForMove(sections, index + 1))}
          >
            {index % 2 === 0 && <span className="move-number">{moveNumber(index + 1)}</span>}
            {move.san}
          </button>
        </li>
      ))}
    </ol>
  );
}

function moveClass(key: boolean, upcoming: boolean): string {
  return ["move-button", key ? "is-key" : "", upcoming ? "is-next" : ""].filter(Boolean).join(" ");
}

// Scrolls only the list, never the page, so stepping does not move the article. The list is the offset parent of
// its buttons, so a button's offset is its place in the list.
function keepInView(list: HTMLOListElement | null, point: number): void {
  const current = list?.querySelector<HTMLElement>(`[data-ply="${Math.max(point, 1)}"]`);
  if (!list || !current) return;
  const top = current.offsetTop;
  if (top < list.scrollTop) list.scrollTop = top - 8;
  else if (top + current.offsetHeight > list.scrollTop + list.clientHeight) {
    list.scrollTop = top + current.offsetHeight - list.clientHeight + 8;
  }
}
