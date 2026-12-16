// One game told as an article: the two players face to face as the headline, the verdict as the standfirst with its
// keywords, then the sections in the order of the game beside a board that follows them.
import { Link, useLoaderData } from "react-router";
import { isLichessUrl, type Game } from "@resultify-aws/shared";
import { displayName, resultText } from "../content/format";
import type { gameLoader } from "../content/loaders";
import { usePageTitle } from "../content/use-page-title";
import { FaceOff } from "../components/FaceOff";
import { GameStory } from "../components/GameStory";

export function GamePage() {
  const game = useLoaderData<typeof gameLoader>();
  usePageTitle(pageTitle(game));
  return (
    <article className="game">
      <div className="read-progress" aria-hidden="true" />
      <FaceOff game={game} />
      <div className="paper">
        <Verdict game={game} />
        <GameStory sections={game.sections} moves={game.moves} />
        <GameLinks game={game} />
      </div>
    </article>
  );
}

function pageTitle(game: Game): string {
  return `${displayName(game.white.name)} ${resultText(game.result)} ${displayName(game.black.name)}`;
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

function GameLinks({ game }: { game: Game }) {
  return (
    <nav className="game-links">
      {isLichessUrl(game.lichessUrl) && (
        <a href={game.lichessUrl} target="_blank" rel="noreferrer" className="button">
          Replay on Lichess
        </a>
      )}
      <Link to={`/event/${game.eventId}`} className="button button-quiet">
        More from {game.eventName}
      </Link>
    </nav>
  );
}
