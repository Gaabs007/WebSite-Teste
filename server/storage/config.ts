import { ENV } from "../_core/env";

export type S3StorageConfig = {
  endpoint?: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  forcePathStyle: boolean;
  /** Optional public base URL (CDN / reverse proxy). Falls back to endpoint/bucket. */
  publicBaseUrl?: string;
};

export function getS3Config(): S3StorageConfig {
  const { s3 } = ENV;

  if (!s3.accessKeyId || !s3.secretAccessKey || !s3.bucket) {
    throw new Error(
      "S3 is not configured. Set S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY and S3_BUCKET."
    );
  }

  return {
    endpoint: s3.endpoint || undefined,
    region: s3.region,
    accessKeyId: s3.accessKeyId,
    secretAccessKey: s3.secretAccessKey,
    bucket: s3.bucket,
    forcePathStyle: s3.forcePathStyle,
    publicBaseUrl: s3.publicBaseUrl || undefined,
  };
}

export function isS3Configured(): boolean {
  const { s3 } = ENV;
  return Boolean(s3.accessKeyId && s3.secretAccessKey && s3.bucket);
}
