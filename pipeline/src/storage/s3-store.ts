// The AWS `DataStore`: each key is an object in one S3 bucket.
// S3 answers a missing key with `NoSuchKey` only when the caller may list the bucket. Without `s3:ListBucket` it
// answers Access Denied, which this store passes on as an error.
import { GetObjectCommand, NoSuchKey, PutObjectCommand, type PutObjectCommandInput, type S3Client } from "@aws-sdk/client-s3";
import { JSON_TYPE, type DataStore } from "./storage";

// The `Cache-Control` header of each key, for a bucket that a website serves. Undefined writes no header.
export type CacheControl = (key: string) => string | undefined;

export function createS3Store(client: S3Client, bucket: string, cacheControl: CacheControl = () => undefined): DataStore {
  const readText = (key: string) => readObject(client, bucket, key);
  const writeText = (key: string, text: string, contentType: string) =>
    writeObject(client, { Bucket: bucket, Key: key, Body: text, ContentType: contentType, CacheControl: cacheControl(key) });
  return {
    readJson: async (key) => parseJson(await readText(key)),
    writeJson: (key, value) => writeText(key, JSON.stringify(value), JSON_TYPE),
    readText,
    writeText,
  };
}

async function readObject(client: S3Client, bucket: string, key: string): Promise<string | undefined> {
  const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key })).catch(missingAsUndefined);
  return response?.Body?.transformToString("utf8");
}

async function writeObject(client: S3Client, input: PutObjectCommandInput): Promise<void> {
  await client.send(new PutObjectCommand(input));
}

function parseJson<T>(text: string | undefined): T | undefined {
  return text === undefined ? undefined : (JSON.parse(text) as T);
}

function missingAsUndefined(error: unknown): undefined {
  if (error instanceof NoSuchKey) return undefined;
  throw error;
}
