// Builds the AWS side of each composer from the Lambda environment: the buckets, the table, the queue and the
// CloudFront distribution. Each Lambda builds only what it uses.
import { CloudFrontClient } from "@aws-sdk/client-cloudfront";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { S3Client } from "@aws-sdk/client-s3";
import { SQSClient } from "@aws-sdk/client-sqs";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import type { PipelineStores } from "../analyser/process-game";
import { config } from "../config";
import { createCloudFrontInvalidator } from "../publish/cloudfront-invalidator";
import type { ResummarizeStores } from "../publish/resummarize";
import { siteCacheControl } from "../publish/site-keys";
import type { PublishDeps } from "../publish/types";
import { createSqsQueue } from "../queue/sqs-queue";
import type { PlannerDeps } from "../planner/run-planner";
import { createDynamoTable } from "../storage/dynamo-table";
import type { GameTable } from "../storage/game-table";
import { createS3Store } from "../storage/s3-store";
import type { DataStore } from "../storage/storage";
import { requireEnv } from "./env";

export function plannerDeps(): PlannerDeps {
  return {
    table: gameTable(),
    queue: createSqsQueue(new SQSClient({ region: config.region }), requireEnv("GAMES_QUEUE_URL")),
  };
}

export function pipelineStores(): PipelineStores {
  const s3 = new S3Client({ region: config.region });
  return {
    data: createS3Store(s3, requireEnv("DATA_BUCKET")),
    site: siteStore(s3),
    table: gameTable(),
  };
}

export function resummarizeStores(): ResummarizeStores {
  return { site: siteStore(new S3Client({ region: config.region })), table: gameTable() };
}

// CloudFront is a global service whose API lives in `us-east-1`.
export function publishDeps(): PublishDeps {
  return {
    table: gameTable(),
    site: siteStore(new S3Client({ region: config.region })),
    invalidator: createCloudFrontInvalidator(
      new CloudFrontClient({ region: "us-east-1" }),
      requireEnv("DISTRIBUTION_ID"),
    ),
    siteUrl: requireEnv("SITE_URL"),
  };
}

// The site bucket, whose files carry the cache headers browsers and CloudFront follow.
function siteStore(client: S3Client): DataStore {
  return createS3Store(client, requireEnv("SITE_BUCKET"), siteCacheControl);
}

function gameTable(): GameTable {
  const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: config.region }), {
    marshallOptions: { removeUndefinedValues: true },
  });
  return createDynamoTable(client, requireEnv("GAMES_TABLE"));
}
