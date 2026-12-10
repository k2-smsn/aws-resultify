// Single reads of the Lichess masters opening explorer.
import { explorerJson } from "./http";
import type { ExplorerPosition } from "./types";

// The position after the moves, given in UCI notation from the start position. The move list and top games are not
// asked for, which keeps the answer small.
export function getMastersPosition(ucis: string[]): Promise<ExplorerPosition> {
  return explorerJson<ExplorerPosition>(`/masters?play=${ucis.join(",")}&moves=0&topGames=0`);
}
