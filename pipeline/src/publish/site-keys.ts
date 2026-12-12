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
