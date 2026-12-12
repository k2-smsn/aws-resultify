// The point of the game the board beside the text shows. It jumps to each section as the section scrolls into view,
// and the reader can step from there with the buttons, the move list or the left and right arrow keys. The keys work only while the
// board is on screen, which is on a wide screen.
import { useCallback, useEffect, useState } from "react";
import type { GameMove, Section } from "@resultify-aws/shared";
import { clampPoint, pointOf } from "./game-viewer";

const WIDE = "(min-width: 64rem)";

export interface ViewerPoint {
  point: number;
  goTo: (point: number) => void;
  // Moves by a number of moves from the point shown at the time, so quick clicks all count.
  step: (moves: number) => void;
}

export function useViewerPoint(moves: GameMove[], sections: Section[], active: number): ViewerPoint {
  const [point, setPoint] = useState(() => startPoint(sections, active));
  const goTo = useCallback((next: number) => setPoint(clampPoint(next, moves)), [moves]);
  const step = useCallback((by: number) => setPoint((point) => clampPoint(point + by, moves)), [moves]);
  useEffect(() => setPoint(startPoint(sections, active)), [sections, active]);
  useEffect(() => listenForKeys(moves, setPoint), [moves]);
  return { point, goTo, step };
}

function startPoint(sections: Section[], active: number): number {
  const section = sections[active];
  return section ? pointOf(section) : 0;
}

// The cleanup stops listening.
function listenForKeys(moves: GameMove[], setPoint: (update: (point: number) => number) => void): () => void {
  const onKey = (event: KeyboardEvent) => {
    const step = keyStep(event);
    if (step === undefined || !window.matchMedia(WIDE).matches || isTyping(event)) return;
    event.preventDefault();
    setPoint((point) => clampPoint(step(point), moves));
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}

function keyStep(event: KeyboardEvent): ((point: number) => number) | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey) return undefined;
  if (event.key === "ArrowLeft") return (point) => point - 1;
  if (event.key === "ArrowRight") return (point) => point + 1;
  return undefined;
}

function isTyping(event: KeyboardEvent): boolean {
  const target = event.target;
  return target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]") !== null;
}
