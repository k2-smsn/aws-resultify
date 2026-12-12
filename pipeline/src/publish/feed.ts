// The RSS feed of the newest games, so a reader can follow the site in a feed reader. Each item links to its game page
// and carries the game's rating word, so a reader sees which games deserve their time. Items are dated by the day the
// game was played, like the listings, so games published together, such as a backfill, still read in playing order.
import { TIER_WORDS, type GameSummary } from "@resultify-aws/shared";
import { config } from "../config";
import type { GameRecord } from "../storage/game-table";
import { gameTitle } from "./page-head";
import { siteKeys } from "./site-keys";

export function buildFeed(rows: GameRecord[], siteUrl: string, now: Date): string {
  const items = newestPlayed(rows).slice(0, config.publish.feedGames);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    ...channelHead(siteUrl, now),
    ...items.flatMap((item) => itemLines(item, siteUrl)),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

// By game day, then by when each game was done, the newest first.
function newestPlayed(rows: GameRecord[]): GameSummary[] {
  return [...rows]
    .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt))
    .flatMap((row) => row.summary ?? []);
}

function channelHead(siteUrl: string, now: Date): string[] {
  return [
    element("title", config.publish.siteName),
    element("link", `${siteUrl}/`),
    element("description", config.publish.feedDescription),
    element("language", "en"),
    element("lastBuildDate", now.toUTCString()),
    `    <atom:link href="${escapeXml(`${siteUrl}/${siteKeys.feed}`)}" rel="self" type="application/rss+xml" />`,
  ];
}

function itemLines(game: GameSummary, siteUrl: string): string[] {
  const link = `${siteUrl}/game/${game.id}`;
  return [
    "    <item>",
    element("title", `${gameTitle(game)} (${TIER_WORDS[game.tier]})`, 3),
    element("link", link, 3),
    `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
    element("pubDate", new Date(`${game.date}T00:00:00Z`).toUTCString(), 3),
    element("category", TIER_WORDS[game.tier], 3),
    element("category", game.eventName, 3),
    element("description", itemDescription(game), 3),
    "    </item>",
  ];
}

function itemDescription(game: GameSummary): string {
  return `${TIER_WORDS[game.tier]}, ${game.readMinutes} min read. ${game.verdict}`.trim();
}

function element(name: string, text: string, depth = 2): string {
  return `${"  ".repeat(depth)}<${name}>${escapeXml(text)}</${name}>`;
}

function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
