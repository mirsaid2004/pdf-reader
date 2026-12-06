import {
  DeleteObjectsCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

import { loadTestEnv } from "./env";

let client: S3Client | undefined;

function env(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`E2E: ${key} is not set.`);
  return value;
}

/** S3 client for the test bucket (same settings as `src/server/r2/client.ts`). */
export function testR2(): S3Client {
  if (!client) {
    loadTestEnv();
    client = new S3Client({
      region: "auto",
      endpoint:
        process.env.R2_ENDPOINT ||
        `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: env("R2_ACCESS_KEY_ID"),
        secretAccessKey: env("R2_SECRET_ACCESS_KEY"),
      },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }
  return client;
}

export const testBucket = (): string => env("R2_BUCKET_NAME");

export async function checkBucket(): Promise<void> {
  await testR2().send(new HeadBucketCommand({ Bucket: testBucket() }));
}

export async function putObject(
  key: string,
  body: Uint8Array,
  contentType: string,
): Promise<void> {
  await testR2().send(
    new PutObjectCommand({
      Bucket: testBucket(),
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

/** Deletes every object under `prefix`. */
export async function deletePrefix(prefix: string): Promise<void> {
  let token: string | undefined;
  do {
    const page = await testR2().send(
      new ListObjectsV2Command({
        Bucket: testBucket(),
        Prefix: prefix,
        ContinuationToken: token,
      }),
    );
    const keys = (page.Contents ?? []).flatMap((o) =>
      o.Key ? [{ Key: o.Key }] : [],
    );
    if (keys.length > 0) {
      await testR2().send(
        new DeleteObjectsCommand({
          Bucket: testBucket(),
          Delete: { Objects: keys, Quiet: true },
        }),
      );
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
}
