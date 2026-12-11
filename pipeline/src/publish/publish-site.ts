// Publishes the games given: rebuilds the Home index and the listing of every event they belong to from the table,
// writes a page for each done game and each of those events, then invalidates the changed listings in CloudFront.
// Game files are not invalidated: a game is written once, before its first publish.
// A game that is not done is skipped, so only checked text is ever listed. With no game given, only the Home index is
// rebuilt, which also drops the days that fell out of it.
import type { EventSummary, GameSummary, Index } from "@resultify-aws/shared";
import { config } from "../config";
import type { GameRecord, GameTable } from "../storage/game-table";
import { HTML_TYPE, type DataStore } from "../storage/storage";
import { buildEvent, buildIndex, recentDays } from "./listings";
import { eventPage, gamePage } from "./page-head";
import { pathOf, siteKeys } from "./site-keys";
import type { PublishDeps, PublishReport } from "./types";

export async function publishSite(gameIds: string[], deps: PublishDeps, now: Date): Promise<PublishReport> {
  const games = doneSummaries(await deps.table.getGames(gameIds));
  const template = await readTemplate(deps.site);
  const index = buildIndex(await deps.table.listDone(recentDays(now, config.publish.homeDays)), now);
  const events = await loadEvents(eventIdsOf(games), deps.table);
  await writeIndex(deps.site, index);
  await writeEvents(deps.site, template, events);
  await writeGamePages(deps.site, template, games);
  const paths = changedPaths(events);
  await deps.invalidator.invalidate(paths);
  return { games: games.length, events: events.length, paths };
}

function doneSummaries(rows: GameRecord[]): GameSummary[] {
  return rows.flatMap((row) => (row.status === "done" && row.summary ? [row.summary] : []));
}

async function readTemplate(site: DataStore): Promise<string> {
  const template = await site.readText(siteKeys.template);
  if (template === undefined) throw new Error(`The site has no ${siteKeys.template} to use as the page template.`);
  return template;
}

function eventIdsOf(games: GameSummary[]): string[] {
  return [...new Set(games.map((game) => game.eventId))];
}

async function loadEvents(eventIds: string[], table: GameTable): Promise<EventSummary[]> {
  const events = await Promise.all(eventIds.map(async (eventId) => buildEvent(eventId, await table.listEvent(eventId))));
  return events.flatMap((event) => event ?? []);
}

async function writeIndex(site: DataStore, index: Index): Promise<void> {
  await site.writeJson(siteKeys.index, index);
}

async function writeEvents(site: DataStore, template: string, events: EventSummary[]): Promise<void> {
  for (const event of events) {
    await site.writeJson(siteKeys.event(event.id), event);
    await site.writeText(siteKeys.eventPage(event.id), eventPage(template, event), HTML_TYPE);
  }
}

async function writeGamePages(site: DataStore, template: string, games: GameSummary[]): Promise<void> {
  for (const game of games) await site.writeText(siteKeys.gamePage(game.id), gamePage(template, game), HTML_TYPE);
}

function changedPaths(events: EventSummary[]): string[] {
  const eventKeys = events.flatMap((event) => [siteKeys.event(event.id), siteKeys.eventPage(event.id)]);
  return [siteKeys.index, ...eventKeys].map(pathOf);
}
