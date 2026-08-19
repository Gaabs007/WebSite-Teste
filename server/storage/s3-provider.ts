import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getCachedS3Config, getS3Client } from "./s3-client";
import type {
  StorageObjectHeadResult,
  StorageObjectPutInput,
  StorageObjectPutResult,
  StorageProvider,
} from "./types";

export class S3StorageProvider implements StorageProvider {
  get bucket(): string {
    return getCachedS3Config().bucket;
  }

  async putObject(input: StorageObjectPutInput): Promise<StorageObjectPutResult> {
    const client = getS3Client();
    const config = getCachedS3Config();

    const result = await client.send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
      })
    );

    return { etag: result.ETag?.replaceAll('"', "") };
  }

  async headObject(key: string): Promise<StorageObjectHeadResult> {
    const client = getS3Client();
    const config = getCachedS3Config();

    const result = await client.send(
      new HeadObjectCommand({
        Bucket: config.bucket,
        Key: key,
      })
    );

    return {
      sizeBytes: result.ContentLength,
      etag: result.ETag?.replaceAll('"', ""),
      contentType: result.ContentType,
    };
  }

  async deleteObject(key: string): Promise<void> {
    const client = getS3Client();
    const config = getCachedS3Config();

    await client.send(
      new DeleteObjectCommand({
        Bucket: config.bucket,
        Key: key,
      })
    );
  }

  async getSignedDownloadUrl(
    key: string,
    expiresInSeconds = 3600
  ): Promise<string> {
    const client = getS3Client();
    const config = getCachedS3Config();

    return getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: config.bucket,
        Key: key,
      }),
      { expiresIn: expiresInSeconds }
    );
  }

  getPublicUrl(key: string): string {
    const config = getCachedS3Config();
    const normalizedKey = key.replace(/^\/+/, "");

    if (config.publicBaseUrl) {
      return `${config.publicBaseUrl.replace(/\/+$/, "")}/${normalizedKey}`;
    }

    if (config.endpoint) {
      const base = config.endpoint.replace(/\/+$/, "");
      if (config.forcePathStyle) {
        return `${base}/${config.bucket}/${normalizedKey}`;
      }
      const host = base.replace(/^https?:\/\//, "");
      const protocol = base.startsWith("https") ? "https" : "http";
      return `${protocol}://${config.bucket}.${host}/${normalizedKey}`;
    }

    return `https://${config.bucket}.s3.${config.region}.amazonaws.com/${normalizedKey}`;
  }
}
