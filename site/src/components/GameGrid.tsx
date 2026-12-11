import type { GameSummary } from "@resultify-aws/shared";
import { GameCard } from "./GameCard";

interface GameGridProps {
  games: GameSummary[];
  // An event page leaves out the event name, and names the stage group the grid sits under.
  showEvent?: boolean;
  heading?: string;
}

export function GameGrid({ games, showEvent = true, heading }: GameGridProps) {
  const today = new Date();
  return (
    <ul className="grid">
      {games.map((game) => (
        <li key={game.id}>
          <GameCard game={game} today={today} showEvent={showEvent} heading={heading} />
        </li>
      ))}
    </ul>
  );
}
