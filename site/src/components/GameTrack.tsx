// The game as a line from the first move to the last, with a dot where each section falls and a mark for the point
// the board shows when there is one. When the board can step through the game, a dot moves the board to its section
// and leaves the page where it is. Otherwise a dot links to its section in the text.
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
  // Moves the board to a section. Undefined when the dots link to the text instead.
  onPick?: ((section: Section) => void) | undefined;
}

export function GameTrack({ sections, active, length, point, onPick }: GameTrackProps) {
  const span = Math.max(1, length);
  return (
    <div className="track">
      {point !== undefined && <span className="track-now" style={{ left: `${(point / span) * 100}%` }} aria-hidden="true" />}
      <ol aria-label="Sections along the game">
        {sections.map((section, index) => (
          <li key={`${section.kind}-${section.ply}`} style={{ left: `${(section.ply / span) * 100}%` }}>
            <TrackMark section={section} index={index} current={index === active} onPick={onPick} />
          </li>
        ))}
      </ol>
    </div>
  );
}

interface TrackMarkProps {
  section: Section;
  index: number;
  current: boolean;
  onPick: ((section: Section) => void) | undefined;
}

function TrackMark({ section, index, current, onPick }: TrackMarkProps) {
  const shared = {
    className: `track-mark mark-${section.kind}`,
    "aria-current": current ? ("step" as const) : undefined,
    title: `${index + 1}. ${section.title}`,
  };
  const label = (
    <span className="visually-hidden">
      Section {index + 1}: {section.title}
    </span>
  );
  if (onPick) {
    return (
      <button type="button" {...shared} onClick={() => onPick(section)}>
        {label}
      </button>
    );
  }
  return (
    <a href={`#${sectionId(index)}`} {...shared}>
      {label}
    </a>
  );
}

export function sectionId(index: number): string {
  return `section-${index + 1}`;
}
