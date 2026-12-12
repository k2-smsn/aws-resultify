// The game as a line from the first move to the last, with a dot where each section falls, each linking to its
// section, and a mark for the point the board shows when there is one.
import type { Section } from "@resultify-aws/shared";

interface GameTrackProps {
  sections: Section[];
  // The section in view, marked as the current step.
  active: number;
  // How many moves the line spans.
  length: number;
  // The number of moves played on the board, shown as a mark on the line. Undefined when the board follows the
  // sections only.
  point?: number | undefined;
}

export function GameTrack({ sections, active, length, point }: GameTrackProps) {
  const span = Math.max(1, length);
  return (
    <div className="track">
      {point !== undefined && <span className="track-now" style={{ left: `${(point / span) * 100}%` }} aria-hidden="true" />}
      <ol aria-label="Sections along the game">
        {sections.map((section, index) => (
          <li key={`${section.kind}-${section.ply}`} style={{ left: `${(section.ply / span) * 100}%` }}>
            <a
              href={`#${sectionId(index)}`}
              className={`track-mark mark-${section.kind}`}
              aria-current={index === active ? "step" : undefined}
              title={`${index + 1}. ${section.title}`}
            >
              <span className="visually-hidden">
                Section {index + 1}: {section.title}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function sectionId(index: number): string {
  return `section-${index + 1}`;
}
