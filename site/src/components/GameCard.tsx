// One game on the Home grid or an event page. The whole card links to the game. The left edge takes the tier colour.
// On an event page the event name is left out, and so is the stage when it is the heading the card sits under.
import { Link } from "react-router";
import type { GameSummary } from "@resultify-aws/shared";
import { dateLabel, timeControlTag } from "../content/format";
import { Meter } from "./Meter";
import { Players } from "./Players";

interface GameCardProps {
  game: GameSummary;
  today: Date;
  showEvent: boolean;
  heading: string | undefined;
}

export function GameCard({ game, today, showEvent, heading }: GameCardProps) {
  const tag = timeControlTag(game.timeControl);
  return (
    <Link to={`/game/${game.id}`} className={`card tier-${game.tier}`}>
      <span className="card-top">
        <Players game={game} />
        <Meter tier={game.tier} />
      </span>
      <span className="card-event">
        {showEvent && <span>{game.eventName}</span>}
        {game.stage !== heading && <span>{game.stage}</span>}
        {tag && <span className="tag">{tag}</span>}
      </span>
      {game.verdict && <span className="card-verdict">{game.verdict}</span>}
      <time className="card-date" dateTime={game.date}>
        {dateLabel(game.date, today)}
      </time>
    </Link>
  );
}
