// The AWS `DataStore`: each key is an object in one S3 bucket.
// S3 answers a missing key with `NoSuchKey` only when the caller may list the bucket. Without `s3:ListBucket` it
// answers Access Denied, which this store passes on as an error.
import { GetObjectCommand, NoSuchKey, PutObjectCommand, type S3Client } from "@aws-sdk/client-s3";
import { JSON_TYPE, type DataStore } from "./storage";

export function createS3Store(client: S3Client, bucket: string): DataStore {
  const readText = (key: string) => readObject(client, bucket, key);
  const writeText = (key: string, text: string, contentType: string) => writeObject(client, bucket, key, text, contentType);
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

async function writeObject(client: S3Client, bucket: string, key: string, text: string, contentType: string): Promise<void> {
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: text, ContentType: contentType }));
}

function parseJson<T>(text: string | undefined): T | undefined {
  return text === undefined ? undefined : (JSON.parse(text) as T);
}

function missingAsUndefined(error: unknown): undefined {
  if (error instanceof NoSuchKey) return undefined;
  throw error;
}
