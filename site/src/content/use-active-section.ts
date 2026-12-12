// Which section of a game is in the middle of the screen, so the pinned board can show its position. A section counts
// as active when it crosses a thin line across the middle of the window.
import { useEffect, useRef, useState } from "react";

const MIDDLE_LINE = "-45% 0px -50% 0px";

export function useActiveSection(count: number): { active: number; refs: React.RefObject<(HTMLElement | null)[]> } {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  useEffect(() => watchSections(refs.current.slice(0, count), setActive), [count]);
  return { active, refs };
}

// The cleanup stops the watcher.
function watchSections(elements: (HTMLElement | null)[], onActive: (index: number) => void): () => void {
  const observer = new IntersectionObserver((entries) => reportCrossing(entries, elements, onActive), {
    rootMargin: MIDDLE_LINE,
  });
  for (const element of elements) if (element) observer.observe(element);
  return () => observer.disconnect();
}

function reportCrossing(
  entries: IntersectionObserverEntry[],
  elements: (HTMLElement | null)[],
  onActive: (index: number) => void,
): void {
  const crossing = entries.find((entry) => entry.isIntersecting);
  if (crossing) onActive(elements.indexOf(crossing.target as HTMLElement));
}
