// One game as a short story on Home or an event page: the board of its key moment, a kicker, the players as the
// headline, the verdict, then the date and the must-read meter. The whole story links to the game. On an event page
// the event name is left out, and so is the stage when it is the heading the story sits under.
import { Link } from "react-router";
import type { GameSummary, KeyBoard } from "@resultify-aws/shared";
import { dateLabel, moveLabel, timeControlTag } from "../content/format";
import { Board } from "../board/Board";
import { Meter } from "./Meter";
import { Players } from "./Players";

export interface CardOptions {
  today: Date;
  showEvent: boolean;
  heading: string | undefined;
}

export function GameCard({ game, options }: { game: GameSummary; options: CardOptions }) {
  return (
    <Link to={`/game/${game.id}`} className={`story tier-${game.tier}`}>
      {game.key && <CardBoard board={game.key} />}
      <span className="story-body">
        <CardKicker game={game} options={options} />
        <span className="story-title">
          <Players game={game} />
        </span>
        {game.verdict && <span className="story-verdict">{game.verdict}</span>}
        <span className="story-foot">
          <time dateTime={game.date}>{dateLabel(game.date, options.today)}</time>
          <Meter tier={game.tier} />
        </span>
      </span>
    </Link>
  );
}

// A quiet game as one line: the kicker, the players and the date.
export function QuietCard({ game, options }: { game: GameSummary; options: CardOptions }) {
  return (
    <Link to={`/game/${game.id}`} className={`quiet tier-${game.tier}`}>
      <CardKicker game={game} options={options} />
      <span className="quiet-title">
        <Players game={game} />
      </span>
      <time dateTime={game.date}>{dateLabel(game.date, options.today)}</time>
    </Link>
  );
}

function CardKicker({ game, options }: { game: GameSummary; options: CardOptions }) {
  const tag = timeControlTag(game.timeControl);
  const showStage = game.stage !== options.heading;
  if (!options.showEvent && !showStage && !tag) return null;
  return (
    <span className="kicker">
      {options.showEvent && <span>{game.eventName}</span>}
      {showStage && <span>{game.stage}</span>}
      {tag && <span>{tag}</span>}
    </span>
  );
}

function CardBoard({ board }: { board: KeyBoard }) {
  const move = board.move ? moveLabel(board.fen, board.move) : undefined;
  return (
    <span className="story-board">
      <Board fen={board.fen} arrow={board.arrow} coords={false} label={move ? `The board before ${move}` : "The board"} />
      {move && <span className="story-move">{move}</span>}
    </span>
  );
}
