// The games of an event, grouped by stage. Games arrive newest first, so the groups do too: Final before the
// Semifinals, Round 9 before Round 1.
import type { GameSummary } from "@resultify-aws/shared";

export interface StageGroup {
  stage: string;
  games: GameSummary[];
}

export function groupByStage(games: GameSummary[]): StageGroup[] {
  const groups = new Map<string, GameSummary[]>();
  for (const game of games) addToGroup(groups, stageGroupOf(game.stage), game);
  return [...groups].map(([stage, members]) => ({ stage, games: members }));
}

function addToGroup(groups: Map<string, GameSummary[]>, stage: string, game: GameSummary): void {
  groups.set(stage, [...(groups.get(stage) ?? []), game]);
}

// The stage without its game number: "Semifinal, Game 2" belongs to "Semifinal". A stage that is only a game
// number, such as "Game 12" in a match, is its own group.
export function stageGroupOf(stage: string): string {
  const [head, ...rest] = stage.split(",").map((part) => part.trim());
  return rest.length > 0 && head ? head : stage.trim();
}
