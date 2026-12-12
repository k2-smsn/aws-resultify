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
import type { PublishDeps } from "../publish/types";
import { createSqsQueue } from "../queue/sqs-queue";
import type { PlannerDeps } from "../planner/run-planner";
import { createDynamoTable } from "../storage/dynamo-table";
import type { GameTable } from "../storage/game-table";
import { createS3Store } from "../storage/s3-store";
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
    site: createS3Store(s3, requireEnv("SITE_BUCKET")),
    table: gameTable(),
  };
}

export function resummarizeStores(): ResummarizeStores {
  return { site: createS3Store(new S3Client({ region: config.region }), requireEnv("SITE_BUCKET")), table: gameTable() };
}

// CloudFront is a global service whose API lives in `us-east-1`.
export function publishDeps(): PublishDeps {
  return {
    table: gameTable(),
    site: createS3Store(new S3Client({ region: config.region }), requireEnv("SITE_BUCKET")),
    invalidator: createCloudFrontInvalidator(
      new CloudFrontClient({ region: "us-east-1" }),
      requireEnv("DISTRIBUTION_ID"),
    ),
    siteUrl: requireEnv("SITE_URL"),
  };
}

function gameTable(): GameTable {
  const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: config.region }), {
    marshallOptions: { removeUndefinedValues: true },
  });
  return createDynamoTable(client, requireEnv("GAMES_TABLE"));
}
