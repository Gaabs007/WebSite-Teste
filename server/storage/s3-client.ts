import { S3Client } from "@aws-sdk/client-s3";
import { getS3Config, type S3StorageConfig } from "./config";

let _client: S3Client | undefined;
let _config: S3StorageConfig | undefined;

export function getS3Client(): S3Client {
  if (_client) return _client;

  const config = getS3Config();
  _config = config;

  _client = new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    forcePathStyle: config.forcePathStyle,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });

  return _client;
}

export function getCachedS3Config(): S3StorageConfig {
  return _config ?? getS3Config();
}
