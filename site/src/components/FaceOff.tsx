// The top of a game page: the kicker and byline over two halves, White on a light side and Black on a dark one, with
// the result between them. The winner's half says so in words, so the result does not rest on colour.
import { Link } from "react-router";
import type { Game, Player } from "@resultify-aws/shared";
import { dateLabel, displayName, resultText, timeControlTag, winnerOf } from "../content/format";
import { PieceShape } from "../board/pieces";
import { Meter } from "./Meter";

export function FaceOff({ game }: { game: Game }) {
  const winner = winnerOf(game.result);
  return (
    <header className={`faceoff-band tier-${game.tier}`}>
      <div className="faceoff">
        <FaceOffKicker game={game} />
        <h1 className="faceoff-players">
          <PlayerSide player={game.white} side="White" won={winner === "white"} />
          <span className="faceoff-result">{resultText(game.result)}</span>
          <PlayerSide player={game.black} side="Black" won={winner === "black"} />
        </h1>
        <p className="byline">
          <time dateTime={game.date}>{dateLabel(game.date, new Date())}</time>
          <span>{game.readMinutes} min read</span>
          <Meter tier={game.tier} />
        </p>
      </div>
    </header>
  );
}

function FaceOffKicker({ game }: { game: Game }) {
  const tag = timeControlTag(game.timeControl);
  return (
    <p className="kicker">
      <Link to={`/event/${game.eventId}`}>{game.eventName}</Link>
      <span>{game.stage}</span>
      {tag && <span>{tag}</span>}
    </p>
  );
}

function PlayerSide({ player, side, won }: { player: Player; side: "White" | "Black"; won: boolean }) {
  return (
    <span className={`side side-${side.toLowerCase()}${won ? " side-won" : ""}`}>
      <svg className="side-piece" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <PieceShape kind="k" white={side === "White"} />
      </svg>
      <span className="side-label">
        {side}
        {won && <span className="side-won-word">Won</span>}
      </span>
      <span className="side-name">{displayName(player.name)}</span>
      {player.rating !== undefined && <span className="side-rating">{player.rating}</span>}
    </span>
  );
}
