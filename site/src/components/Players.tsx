// The two players with the result between them. The winner is in bold.
import type { GameSummary, Player } from "@resultify-aws/shared";
import { displayName, resultText, winnerOf } from "../content/format";

export function Players({ game }: { game: GameSummary }) {
  const winner = winnerOf(game.result);
  return (
    <span className="players">
      <PlayerName player={game.white} won={winner === "white"} side="White" />
      <span className="result">{resultText(game.result)}</span>
      <PlayerName player={game.black} won={winner === "black"} side="Black" />
    </span>
  );
}

function PlayerName({ player, won, side }: { player: Player; won: boolean; side: string }) {
  const Name = won ? "strong" : "span";
  return (
    <span className="player" title={side}>
      <Name className="player-name">{displayName(player.name)}</Name>
      {player.rating !== undefined && <span className="rating">{player.rating}</span>}
    </span>
  );
}
