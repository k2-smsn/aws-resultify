// The lead story of Home: the latest game told large on a dark band, with the board of its key moment set on a table
// beside the text, and the strip of its match under it when the event is a match. The story links to the game.
import { Link } from "react-router";
import { keySection, type EventSummary, type Game, type GameSummary } from "@resultify-aws/shared";
import { dateLabel, moveLabel, timeControlTag } from "../content/format";
import { matchOf } from "../content/match-view";
import { MatchStrip } from "./MatchStrip";
import { Meter } from "./Meter";
import { Players } from "./Players";
import { StageBoard } from "./StageBoard";

interface LeadStoryProps {
  game: GameSummary;
  // The whole game, for the board. Without it the story shows its text only.
  full: Game | null;
  // The listing of the game's event, for the match strip.
  event: EventSummary | null;
}

export function LeadStory({ game, full, event }: LeadStoryProps) {
  const match = event ? matchOf(event.games) : undefined;
  return (
    <section className={`lead-band tier-${game.tier}`} aria-label="Lead story">
      <div className="lead">
        <LeadText game={game} />
        {full && <LeadBoard game={full} />}
      </div>
      {match && event && <MatchStrip match={match} eventId={event.id} eventName={event.name} current={game.id} />}
    </section>
  );
}

function LeadText({ game }: { game: GameSummary }) {
  const tag = timeControlTag(game.timeControl);
  return (
    <div className="lead-text">
      <p className="kicker">
        <Link to={`/event/${game.eventId}`}>{game.eventName}</Link>
        <span>{game.stage}</span>
        {tag && <span>{tag}</span>}
      </p>
      <h1 className="lead-title">
        <Link to={`/game/${game.id}`}>
          <Players game={game} />
        </Link>
      </h1>
      <p className="lead-verdict">{game.verdict}</p>
      <p className="byline">
        <time dateTime={game.date}>{dateLabel(game.date, new Date())}</time>
        <span>{game.readMinutes} min read</span>
        <Meter tier={game.tier} />
      </p>
      <Link to={`/game/${game.id}`} className="button">
        Read the game
      </Link>
    </div>
  );
}

function LeadBoard({ game }: { game: Game }) {
  const section = keySection(game);
  if (!section) return null;
  const move = section.move ? moveLabel(section.fen, section.move) : undefined;
  return (
    <figure className="lead-figure">
      <StageBoard fen={section.fen} arrow={section.arrow} label={move ? `The board before ${move}` : "The board"} />
      <figcaption className="caption">
        {move && <strong>{move}</strong>} {section.title}
      </figcaption>
    </figure>
  );
}
