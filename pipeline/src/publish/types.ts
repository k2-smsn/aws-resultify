// Types the publisher shares with its callers.
import type { GameTable } from "../storage/game-table";
import type { DataStore } from "../storage/storage";

// Clears CloudFront's cached copy of the paths given, so a changed listing is seen at once. Locally it does nothing.
export interface Invalidator {
  invalidate(paths: string[]): Promise<void>;
}

// The local runner has no CloudFront.
export const noInvalidation: Invalidator = { invalidate: async () => undefined };

export interface PublishDeps {
  table: GameTable;
  // The site bucket, or `local-content/site/` for the local runner.
  site: DataStore;
  invalidator: Invalidator;
  // The public address of the site with no trailing slash, for the absolute links of the feed.
  siteUrl: string;
}

export interface PublishReport {
  // How many done games got a page, and how many events got a listing and a page.
  games: number;
  events: number;
  // The paths invalidated in CloudFront.
  paths: string[];
}
