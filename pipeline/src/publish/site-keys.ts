// The keys of the site bucket. The site reads the JSON under `content/`, and CloudFront serves `/game/{id}` from
// `game/{id}.html` and `/event/{id}` from `event/{id}.html`. The RSS feed is `feed.xml`. The built site's
// `index.html` is the page template.
export const siteKeys = {
  template: "index.html",
  index: "content/index.json",
  game: (id: string) => `content/games/${id}.json`,
  event: (id: string) => `content/events/${id}.json`,
  gamePage: (id: string) => `game/${id}.html`,
  eventPage: (id: string) => `event/${id}.html`,
  feed: "feed.xml",
};

// The CloudFront path of a key.
export function pathOf(key: string): string {
  return `/${key}`;
}

// How long browsers and CloudFront may keep each file of the site bucket. Listings and the feed change with every
// publish, so browsers keep them a minute, as CloudFront's listings policy does. A game file is written once, so
// browsers keep it five minutes. Pages are checked by the browser on every visit but kept at the edge, because the
// publisher clears CloudFront's copy whenever it rewrites them.
const LISTING_CACHE = "public, max-age=60";
const GAME_FILE_CACHE = "public, max-age=300, s-maxage=86400";
const PAGE_CACHE = "public, max-age=0, must-revalidate, s-maxage=86400";

export function siteCacheControl(key: string): string | undefined {
  if (key === siteKeys.index || key === siteKeys.feed || key.startsWith("content/events/")) return LISTING_CACHE;
  if (key.startsWith("content/games/")) return GAME_FILE_CACHE;
  if (key.startsWith("game/") || key.startsWith("event/")) return PAGE_CACHE;
  return undefined;
}
