// The strip of a match: how many of the covered games each player won and how many were drawn, then one tile per
// game in playing order, each linking to its game. A tile takes the light swatch of the first player for their win,
// the dark one for the second player's win, and both halves for a draw, as the names in the tally show.
import { Link } from "react-router";
import { displayName } from "../content/format";
import type { Match, MatchGame, Outcome } from "../content/match-view";

interface MatchStripProps {
  match: Match;
  eventId: string;
  eventName: string;
  // The game open on the page, marked in the strip.
  current?: string;
}

export function MatchStrip({ match, eventId, eventName, current }: MatchStripProps) {
  return (
    <div className="match">
      <div className="match-inner">
        <p className="match-heading">
          <Link to={`/event/${eventId}`}>{eventName}</Link>
          <span>Tally of the {match.games.length} games covered here</span>
        </p>
        <Tally match={match} />
        <ol className="match-games">
          {match.games.map((entry) => (
            <li key={entry.game.id}>
              <GameTile entry={entry} current={entry.game.id === current} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Tally({ match }: { match: Match }) {
  return (
    <dl className="tally">
      <div className="tally-side side-first">
        <dt>{match.players[0]}</dt>
        <dd>{wins(match.wins[0])}</dd>
      </div>
      <div className="tally-side side-draw">
        <dt>Drawn</dt>
        <dd>{match.draws}</dd>
      </div>
      <div className="tally-side side-second">
        <dt>{match.players[1]}</dt>
        <dd>{wins(match.wins[1])}</dd>
      </div>
    </dl>
  );
}

function wins(count: number): string {
  return `${count} ${count === 1 ? "win" : "wins"}`;
}

const OUTCOME_WORDS: Record<Outcome, string> = { first: "won by", second: "won by", draw: "drawn" };

function GameTile({ entry, current }: { entry: MatchGame; current: boolean }) {
  const label = tileLabel(entry.game.stage);
  return (
    <Link
      to={`/game/${entry.game.id}`}
      className={`tile tile-${entry.outcome} tier-${entry.game.tier}`}
      aria-current={current ? "page" : undefined}
      aria-label={tileTitle(entry)}
      title={tileTitle(entry)}
    >
      <span className="tile-face" aria-hidden="true" />
      <span className="tile-label">{label}</span>
    </Link>
  );
}

function tileTitle(entry: MatchGame): string {
  return `${entry.game.stage}, ${OUTCOME_WORDS[entry.outcome]}${winnerSuffix(entry)}`;
}

function winnerSuffix(entry: MatchGame): string {
  if (entry.outcome === "draw") return "";
  const winner = entry.game.result === "1-0" ? entry.game.white : entry.game.black;
  return ` ${displayName(winner.name)}`;
}

// A stage ending in a number, such as "Game 12", shows the number only.
function tileLabel(stage: string): string {
  return stage.match(/(\d+)$/)?.[1] ?? stage;
}
