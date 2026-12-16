// Lists the official broadcasts that were live or finished inside a time window.
// The top list holds the ongoing broadcasts and the past ones, newest first, one entry for each group.
import { config } from "../config";
import { getTopPage } from "./broadcasts";
import type { TopEntry, TopPage } from "./types";

export async function listRecentTours(since: number): Promise<TopEntry[]> {
  const pages = await readPagesBackTo(since);
  const entries = collectEntries(pages);
  const recent = keepRecent(entries, since);
  return dropDuplicates(recent);
}

async function readPagesBackTo(since: number): Promise<TopPage[]> {
  const pages: TopPage[] = [];
  for (let page = 1; page <= config.lichess.maxTopPages; page++) {
    const current = await getTopPage(page);
    pages.push(current);
    if (!hasOlderPages(current, since)) break;
  }
  return pages;
}

// The past list is only roughly in order: a tour that finished days ago can sit among ones that finished today. So
// one old entry does not end the search. It ends at the first page with nothing inside the window.
function hasOlderPages(page: TopPage, since: number): boolean {
  const results = page.past.currentPageResults;
  const newest = Math.max(...results.map(lastActivity));
  return page.past.nextPage !== null && results.length > 0 && newest >= since;
}

function collectEntries(pages: TopPage[]): TopEntry[] {
  const active = pages[0]?.active ?? [];
  return [...active, ...pages.flatMap((page) => page.past.currentPageResults)];
}

function keepRecent(entries: TopEntry[], since: number): TopEntry[] {
  return entries.filter((entry) => lastActivity(entry) >= since);
}

function dropDuplicates(entries: TopEntry[]): TopEntry[] {
  const byId = new Map(entries.map((entry) => [entry.tour.id, entry]));
  return [...byId.values()];
}

// An ongoing tour has no finished round yet on the top list, so its planned end date stands in.
function lastActivity(entry: TopEntry): number {
  return entry.round?.finishedAt ?? entry.round?.startsAt ?? entry.tour.dates?.at(-1) ?? 0;
}
