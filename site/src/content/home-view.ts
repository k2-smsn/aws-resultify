// What Home shows: the lead story on top and the rest of the games under it, all games or only the must-read ones.
import type { GameSummary, Index } from "@resultify-aws/shared";
import { MUST_READ } from "./format";

export interface HomeView {
  mustOnly: boolean;
  lead: GameSummary | undefined;
  rest: EventGroup[];
}

// Games of one event in a row of the newest-first list. An event whose games are split by another event's games
// shows as two groups, so the list stays newest first.
export interface EventGroup {
  eventId: string;
  eventName: string;
  games: GameSummary[];
}

// The index lists the newest game first, so the lead story is the latest game of the view.
export function homeView(index: Index, mustOnly: boolean): HomeView {
  const [lead, ...rest] = mustOnly ? index.games.filter(isMustRead) : index.games;
  return { mustOnly, lead, rest: groupByEvent(rest) };
}

function groupByEvent(games: GameSummary[]): EventGroup[] {
  return games.reduce<EventGroup[]>((groups, game) => addToGroups(groups, game), []);
}

function addToGroups(groups: EventGroup[], game: GameSummary): EventGroup[] {
  const last = groups.at(-1);
  if (last?.eventId === game.eventId) return [...groups.slice(0, -1), { ...last, games: [...last.games, game] }];
  return [...groups, { eventId: game.eventId, eventName: game.eventName, games: [game] }];
}

function isMustRead(game: GameSummary): boolean {
  return game.tier === MUST_READ;
}
