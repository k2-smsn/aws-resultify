// Rewrites every game and event page on the current template. Each page is a copy of the built `index.html` with its
// own head, so after a site deploy a page written earlier still loads the old bundle until it is written again. The
// site workflow runs this after each deploy. CloudFront's copies of all those pages are cleared as well.
import { publishSite } from "./publish-site";
import type { PublishDeps, PublishReport } from "./types";

const PAGE_PATHS = ["/game/*", "/event/*"];

export async function republishAll(deps: PublishDeps, now: Date): Promise<PublishReport> {
  const done = await deps.table.listAllDone();
  const report = await publishSite(done.map((row) => row.id), deps, now);
  await deps.invalidator.invalidate(PAGE_PATHS);
  return { ...report, paths: [...report.paths, ...PAGE_PATHS] };
}
