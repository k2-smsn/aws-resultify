// Publishes games into `local-content/site/` the way the publisher does on AWS, then prints what it wrote.
import { config } from "../config";
import { publishSite } from "../publish/publish-site";
import { noInvalidation, type PublishReport } from "../publish/types";
import type { PipelineStores } from "./process-game";

export async function publishLocal(gameIds: string[], stores: PipelineStores): Promise<void> {
  const report = await publishSite(gameIds, {
    table: stores.table,
    site: stores.site,
    invalidator: noInvalidation,
    siteUrl: config.publish.localSiteUrl,
  }, new Date());
  printReport(report);
}

function printReport(report: PublishReport): void {
  console.log(`\nPublished ${report.games} game pages and ${report.events} events. Changed listings: ${report.paths.join(", ")}`);
}
