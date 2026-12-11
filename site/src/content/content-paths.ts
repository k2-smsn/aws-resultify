// Where the publisher puts each JSON file, as the site reads it.
export const contentPaths = {
  index: "/content/index.json",
  game: (id: string) => `/content/games/${encodeURIComponent(id)}.json`,
  event: (id: string) => `/content/events/${encodeURIComponent(id)}.json`,
};
