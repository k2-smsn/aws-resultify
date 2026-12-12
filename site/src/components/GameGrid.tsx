// The games under one heading. Games worth a look get a story with a board, a must-read game takes a wider one, and
// the games rated Skip close the group as a short list of quieter games, so the eye lands on the fights first.
import type { GameSummary } from "@resultify-aws/shared";
import { GameCard, QuietCard, type CardOptions } from "./GameCard";

interface GameGridProps {
  games: GameSummary[];
  // An event page leaves out the event name, and names the stage group the grid sits under.
  showEvent?: boolean;
  heading?: string;
}

export function GameGrid({ games, showEvent = true, heading }: GameGridProps) {
  const options: CardOptions = { today: new Date(), showEvent, heading };
  const stories = games.filter((game) => !isQuiet(game));
  const quiet = games.filter(isQuiet);
  return (
    <>
      {stories.length > 0 && <StoryList games={stories} options={options} />}
      {quiet.length > 0 && <QuietList games={quiet} options={options} />}
    </>
  );
}

function isQuiet(game: GameSummary): boolean {
  return game.tier === "grey";
}

function StoryList({ games, options }: { games: GameSummary[]; options: CardOptions }) {
  return (
    <ul className="grid">
      {games.map((game) => (
        <li key={game.id} className={game.tier === "gold" ? "wide" : undefined}>
          <GameCard game={game} options={options} />
        </li>
      ))}
    </ul>
  );
}

function QuietList({ games, options }: { games: GameSummary[]; options: CardOptions }) {
  return (
    <div className="quiet-games">
      <h3>Quieter games</h3>
      <ul>
        {games.map((game) => (
          <li key={game.id}>
            <QuietCard game={game} options={options} />
          </li>
        ))}
      </ul>
    </div>
  );
}
