// One game told as an article: the kicker and the players as the headline, the verdict as the standfirst with its
// keywords, then each section with its board, numbered in the order of the game.
import { Link, useLoaderData } from "react-router";
import type { Game, Section } from "@resultify-aws/shared";
import { dateLabel, displayName, moveLabel, resultText, timeControlTag } from "../content/format";
import type { gameLoader } from "../content/loaders";
import { usePageTitle } from "../content/use-page-title";
import { Board } from "../board/Board";
import { Meter } from "../components/Meter";
import { Players } from "../components/Players";

export function GamePage() {
  const game = useLoaderData<typeof gameLoader>();
  usePageTitle(pageTitle(game));
  return (
    <article className="game">
      <div className="read-progress" aria-hidden="true" />
      <GameHeader game={game} />
      <Verdict game={game} />
      <ol className="sections">
        {game.sections.map((section, index) => (
          <li key={`${section.kind}-${section.ply}`}>
            <SectionView section={section} number={index + 1} />
          </li>
        ))}
      </ol>
      <GameLinks game={game} />
    </article>
  );
}

function pageTitle(game: Game): string {
  return `${displayName(game.white.name)} ${resultText(game.result)} ${displayName(game.black.name)}`;
}

function GameHeader({ game }: { game: Game }) {
  const tag = timeControlTag(game.timeControl);
  return (
    <header className={`game-header tier-${game.tier}`}>
      <p className="kicker">
        <Link to={`/event/${game.eventId}`}>{game.eventName}</Link>
        <span>{game.stage}</span>
        {tag && <span>{tag}</span>}
      </p>
      <h1>
        <Players game={game} />
      </h1>
      <p className="byline">
        <time dateTime={game.date}>{dateLabel(game.date, new Date())}</time>
        <span>{game.readMinutes} min read</span>
        <Meter tier={game.tier} />
      </p>
    </header>
  );
}

function Verdict({ game }: { game: Game }) {
  return (
    <section className="verdict">
      <p>{game.verdict}</p>
      {game.keywords.length > 0 && (
        <ul className="keywords">
          {game.keywords.map((keyword) => (
            <li key={keyword.text} className={`keyword tier-${keyword.tier}`}>
              {keyword.text}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const KIND_WORDS: Record<Section["kind"], string> = { opening: "Opening", moment: "Moment", finish: "Finish" };

// A section's board shows the position before its move, with the move as the arrow.
function SectionView({ section, number }: { section: Section; number: number }) {
  const move = section.move ? moveLabel(section.fen, section.move) : undefined;
  return (
    <section className={`section section-${section.kind}`}>
      <div className="section-text">
        <p className="section-kind">
          <span className="section-number">{String(number).padStart(2, "0")}</span>
          {KIND_WORDS[section.kind]}
          {move && <span className="move">{move}</span>}
        </p>
        <h2>{section.title}</h2>
        <p>{section.body}</p>
      </div>
      <figure className="section-figure">
        <Board fen={section.fen} arrow={section.arrow} label={move ? `The board before ${move}` : "The board"} />
        {move && <figcaption className="caption">The board before {move}</figcaption>}
      </figure>
    </section>
  );
}

function GameLinks({ game }: { game: Game }) {
  return (
    <nav className="game-links">
      <a href={game.lichessUrl} target="_blank" rel="noreferrer">
        Replay on Lichess
      </a>
      <Link to={`/event/${game.eventId}`}>More from {game.eventName}</Link>
    </nav>
  );
}
