// The publisher Lambda. The table stream runs it when games become done, and a daily schedule runs it with no
// records, which rebuilds the Home index so days older than its window drop out even when no game is published.
// The site workflow runs it with `{"republishAll": true}` after a deploy, which rewrites every page on the new build.
import type { DynamoDBStreamEvent } from "aws-lambda";
import { publishDeps } from "../aws/aws-deps";
import { publishSite } from "../publish/publish-site";
import { republishAll } from "../publish/republish-all";
import type { PublishReport } from "../publish/types";
import { doneGameIds } from "../publish/stream-game-ids";

type PublisherEvent = Partial<DynamoDBStreamEvent> & { republishAll?: boolean };

export async function handler(event: PublisherEvent): Promise<PublishReport> {
  const report = await publish(event);
  console.log(JSON.stringify(report));
  return report;
}

function publish(event: PublisherEvent): Promise<PublishReport> {
  if (event.republishAll === true) return republishAll(publishDeps(), new Date());
  return publishSite(doneGameIds(event.Records ?? []), publishDeps(), new Date());
}
