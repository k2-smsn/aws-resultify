// Pages for one game or one event: the site's page template with its own title, description and social tags, so a
// shared link previews the game. The page loads the same app as every other page, which then reads the JSON. Each page
// preloads its own JSON file in place of the Home listing, so the file downloads while the app does.
import type { EventSummary, GameSummary, Result } from "@resultify-aws/shared";
import { config } from "../config";
import { pathOf, siteKeys } from "./site-keys";

export function gamePage(template: string, game: GameSummary): string {
  return renderHead(template, {
    title: gameTitle(game),
    description: game.verdict || `${game.white.name} against ${game.black.name}, ${game.stage} of ${game.eventName}.`,
    type: "article",
    data: pathOf(siteKeys.game(game.id)),
  });
}

// A game named the way a headline reads, such as `Gukesh 0-1 Ding: World Championship, Game 3`.
export function gameTitle(game: GameSummary): string {
  const players = `${surname(game.white.name)} ${resultText(game.result)} ${surname(game.black.name)}`;
  return `${players}: ${game.eventName}, ${game.stage}`;
}

export function eventPage(template: string, event: EventSummary): string {
  return renderHead(template, {
    title: event.name,
    description: `${gameCount(event.games.length)} from ${event.name}, each one read in under 2 minutes.`,
    type: "website",
    data: pathOf(siteKeys.event(event.id)),
  });
}

interface PageHead {
  title: string;
  description: string;
  type: "article" | "website";
  // The JSON file the page reads first.
  data: string;
}

function renderHead(template: string, head: PageHead): string {
  const title = `${head.title} | ${config.publish.siteName}`;
  const withTitle = replaceTitle(template, title);
  const withDescription = replaceDescription(withTitle, head.description);
  const withPreload = replacePreload(withDescription, head.data);
  return addSocialTags(withPreload, { ...head, title });
}

const TITLE = /<title>[\s\S]*?<\/title>/i;
const DESCRIPTION = /<meta\s+name="description"[^>]*>/i;
const PRELOAD = /<link\s+rel="preload"\s+href="\/content\/[^"]*"[^>]*>/i;
// The end of the head with the indentation before it, which the new tags take one level deeper.
const HEAD_END = /([ \t]*)<\/head>/i;

function replaceTitle(html: string, title: string): string {
  if (!TITLE.test(html)) throw new Error("The page template has no <title> element.");
  return html.replace(TITLE, () => `<title>${escapeHtml(title)}</title>`);
}

// A template without a description gets one before the end of its head.
function replaceDescription(html: string, description: string): string {
  const tag = metaTag("name", "description", description);
  return DESCRIPTION.test(html) ? html.replace(DESCRIPTION, () => tag) : insertBeforeHeadEnd(html, [tag]);
}

// A template without a preload of content gets one before the end of its head. The tag matches the plain `fetch` of
// the app, so the browser hands the preloaded answer to it.
function replacePreload(html: string, path: string): string {
  const tag = `<link rel="preload" href="${escapeHtml(path)}" as="fetch" crossorigin />`;
  return PRELOAD.test(html) ? html.replace(PRELOAD, () => tag) : insertBeforeHeadEnd(html, [tag]);
}

function addSocialTags(html: string, head: PageHead): string {
  return insertBeforeHeadEnd(html, [
    metaTag("property", "og:site_name", config.publish.siteName),
    metaTag("property", "og:type", head.type),
    metaTag("property", "og:title", head.title),
    metaTag("property", "og:description", head.description),
    metaTag("name", "twitter:card", "summary"),
  ]);
}

function insertBeforeHeadEnd(html: string, tags: string[]): string {
  if (!HEAD_END.test(html)) throw new Error("The page template has no </head> tag.");
  return html.replace(HEAD_END, (_match, indent: string) => `${tags.map((tag) => `${indent}  ${tag}\n`).join("")}${indent}</head>`);
}

function metaTag(attribute: "name" | "property", key: string, content: string): string {
  return `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`;
}

function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

// PGN names are written `Surname, Given`, and a title keeps only the surname.
function surname(name: string): string {
  return name.split(",")[0]!.trim();
}

function resultText(result: Result): string {
  return result === "1/2-1/2" ? "½-½" : result;
}

function gameCount(count: number): string {
  return count === 1 ? "1 game" : `${count} games`;
}
