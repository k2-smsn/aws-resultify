// The lead story of Home: the latest game told large, with the board of its turning point beside the text. The
// whole story links to the game.
import { Link } from "react-router";
import type { Game, GameSummary } from "@resultify-aws/shared";
import { dateLabel, moveLabel, timeControlTag } from "../content/format";
import { leadSection } from "../content/home-view";
import { Board } from "../board/Board";
import { Meter } from "./Meter";
import { Players } from "./Players";

interface LeadStoryProps {
  game: GameSummary;
  // The whole game, for the board. Without it the story shows its text only.
  full: Game | null;
}

export function LeadStory({ game, full }: LeadStoryProps) {
  const tag = timeControlTag(game.timeControl);
  return (
    <Link to={`/game/${game.id}`} className={`lead tier-${game.tier}`}>
      <span className="lead-text">
        <span className="kicker">
          <span>{game.eventName}</span>
          <span>{game.stage}</span>
          {tag && <span>{tag}</span>}
        </span>
        <span className="lead-title">
          <Players game={game} />
        </span>
        <span className="lead-verdict">{game.verdict}</span>
        <span className="byline">
          <time dateTime={game.date}>{dateLabel(game.date, new Date())}</time>
          <span>{game.readMinutes} min read</span>
          <Meter tier={game.tier} />
        </span>
        <span className="read-more">Read the game</span>
      </span>
      {full && <LeadBoard game={full} />}
    </Link>
  );
}

function LeadBoard({ game }: { game: Game }) {
  const section = leadSection(game);
  if (!section) return null;
  const move = section.move ? moveLabel(section.fen, section.move) : undefined;
  return (
    <span className="lead-figure">
      <Board fen={section.fen} arrow={section.arrow} label={move ? `The board before ${move}` : "The board"} />
      <span className="caption">
        {move && <strong>{move}</strong>} {section.title}
      </span>
    </span>
  );
}
