// The publisher Lambda. The table stream runs it when games become done, and a daily schedule runs it with no
// records, which rebuilds the Home index so days older than its window drop out even when no game is published.
import type { DynamoDBStreamEvent } from "aws-lambda";
import { publishDeps } from "../aws/aws-deps";
import { publishSite } from "../publish/publish-site";
import type { PublishReport } from "../publish/types";
import { doneGameIds } from "../publish/stream-game-ids";

export async function handler(event: Partial<DynamoDBStreamEvent>): Promise<PublishReport> {
  const report = await publishSite(doneGameIds(event.Records ?? []), publishDeps(), new Date());
  console.log(JSON.stringify(report));
  return report;
}
