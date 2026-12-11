// The games a batch of table stream records made done. The stream also carries queued and failed rows and the run
// state, which publish nothing.
import type { DynamoDBRecord } from "aws-lambda";

export function doneGameIds(records: DynamoDBRecord[]): string[] {
  return [...new Set(records.flatMap(doneIdOf))];
}

function doneIdOf(record: DynamoDBRecord): string[] {
  const image = record.dynamodb?.NewImage;
  const id = image?.["id"]?.S;
  return image?.["status"]?.S === "done" && id ? [id] : [];
}
