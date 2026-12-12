// The sections of a game page. On a wide screen the board stays pinned beside the text and follows the section in the
// middle of the screen, under a track of the game that marks where each section falls. On a narrow screen each
// section shows its own board under its text.
import type { Section } from "@resultify-aws/shared";
import { moveLabel } from "../content/format";
import { useActiveSection } from "../content/use-active-section";
import { Board } from "../board/Board";
import { StageBoard } from "./StageBoard";

export function GameStory({ sections }: { sections: Section[] }) {
  const { active, refs } = useActiveSection(sections.length);
  const current = sections[active] ?? sections[0];
  return (
    <div className="story-layout">
      <ol className="sections">
        {sections.map((section, index) => (
          <li
            key={`${section.kind}-${section.ply}`}
            id={sectionId(index)}
            ref={(element) => void (refs.current[index] = element)}
            className={index === active ? "is-active" : undefined}
          >
            <SectionView section={section} number={index + 1} />
          </li>
        ))}
      </ol>
      {current && (
        <aside className="pinned" aria-label="The board of the section in view">
          <GameTrack sections={sections} active={active} />
          <PinnedBoard section={current} number={active + 1} />
        </aside>
      )}
    </div>
  );
}

function sectionId(index: number): string {
  return `section-${index + 1}`;
}

const KIND_WORDS: Record<Section["kind"], string> = { opening: "Opening", moment: "Moment", finish: "Finish" };

function moveOf(section: Section): string | undefined {
  return section.move ? moveLabel(section.fen, section.move) : undefined;
}

function boardLabel(move: string | undefined): string {
  return move ? `The board before ${move}` : "The board";
}

// A section's board shows the position before its move, with the move as the arrow.
function SectionView({ section, number }: { section: Section; number: number }) {
  const move = moveOf(section);
  return (
    <section className={`section section-${section.kind}`}>
      <p className="section-kind">
        <span className="section-number">{number}</span>
        {KIND_WORDS[section.kind]}
        {move && <span className="move">{move}</span>}
      </p>
      <h2>{section.title}</h2>
      <p className="section-body">{section.body}</p>
      <figure className="section-figure">
        <Board fen={section.fen} arrow={section.arrow} label={boardLabel(move)} />
        {move && <figcaption className="caption">The board before {move}</figcaption>}
      </figure>
    </section>
  );
}

// The game as a line from the first move to the last section, with a mark for each section that leads to it.
function GameTrack({ sections, active }: { sections: Section[]; active: number }) {
  const last = Math.max(1, ...sections.map((section) => section.ply));
  return (
    <ol className="track" aria-label="Sections along the game">
      {sections.map((section, index) => (
        <li key={`${section.kind}-${section.ply}`} style={{ left: `${(section.ply / last) * 100}%` }}>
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
  );
}

function PinnedBoard({ section, number }: { section: Section; number: number }) {
  const move = moveOf(section);
  return (
    <figure className="pinned-figure">
      <StageBoard fen={section.fen} arrow={section.arrow} label={boardLabel(move)} />
      <figcaption className="caption">
        <span className="pinned-number">{number}</span>
        {move && <strong>{move}</strong>} {section.title}
      </figcaption>
    </figure>
  );
}
