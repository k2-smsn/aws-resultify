// A deploy replaces the hashed chunk files, so a page opened before it can ask for a chunk that is gone. The page
// then reloads once to get the new app. A second failure in a row is thrown, so a real outage cannot loop.
const RELOADED_KEY = "resultify-chunk-reload";

export async function importOrReload<T>(load: () => Promise<T>): Promise<T> {
  try {
    const module = await load();
    forgetReload();
    return module;
  } catch (error) {
    if (alreadyReloaded()) throw error;
    reloadOnce();
    return new Promise<T>(() => undefined);
  }
}

function alreadyReloaded(): boolean {
  return sessionStorage.getItem(RELOADED_KEY) !== null;
}

function reloadOnce(): void {
  sessionStorage.setItem(RELOADED_KEY, "1");
  window.location.reload();
}

function forgetReload(): void {
  sessionStorage.removeItem(RELOADED_KEY);
}
