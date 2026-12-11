// The AWS `Invalidator`: one CloudFront invalidation for all the paths of a publish.
import { CreateInvalidationCommand, type CloudFrontClient } from "@aws-sdk/client-cloudfront";
import type { Invalidator } from "./types";

export function createCloudFrontInvalidator(client: CloudFrontClient, distributionId: string): Invalidator {
  return { invalidate: (paths) => invalidate(client, distributionId, paths) };
}

async function invalidate(client: CloudFrontClient, distributionId: string, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  await client.send(new CreateInvalidationCommand({
    DistributionId: distributionId,
    InvalidationBatch: { CallerReference: callerReference(), Paths: { Quantity: paths.length, Items: paths } },
  }));
}

// CloudFront refuses a second invalidation with the same reference, so each one gets a fresh reference.
function callerReference(): string {
  return `publish-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
