// One game as a short story on Home or an event page: a kicker, the players as the headline, the verdict, then the
// date and the must-read meter. The whole story links to the game. On an event page the event name is left out, and
// so is the stage when it is the heading the story sits under.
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
  const showStage = game.stage !== heading;
  return (
    <Link to={`/game/${game.id}`} className={`story tier-${game.tier}`}>
      {(showEvent || showStage || tag) && (
        <span className="kicker">
          {showEvent && <span>{game.eventName}</span>}
          {showStage && <span>{game.stage}</span>}
          {tag && <span>{tag}</span>}
        </span>
      )}
      <span className="story-title">
        <Players game={game} />
      </span>
      {game.verdict && <span className="story-verdict">{game.verdict}</span>}
      <span className="story-foot">
        <time dateTime={game.date}>{dateLabel(game.date, today)}</time>
        <Meter tier={game.tier} />
      </span>
    </Link>
  );
}
