import { createHash, randomUUID } from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { FileRecord } from "../../drizzle/schema";
import { fileRepo } from "../database/repositories";
import { isS3Configured } from "./config";
import { getCachedS3Config, getS3Client } from "./s3-client";
import { S3StorageProvider } from "./s3-provider";
import type {
  PresignUploadInput,
  RegisterExternalFileInput,
  StorageProvider,
  UploadFileInput,
} from "./types";

const EXTERNAL_BUCKET = "external";

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 180);
}

function buildObjectKey(originalName: string, folder?: string): string {
  const safeName = sanitizeFileName(originalName || "file");
  const prefix = folder?.replace(/^\/+|\/+$/g, "") || "uploads";
  return `${prefix}/${new Date().toISOString().slice(0, 10)}/${randomUUID()}-${safeName}`;
}

function guessMimeFromUrl(url: string): string | undefined {
  const path = url.split("?")[0]?.toLowerCase() ?? "";
  if (path.endsWith(".mp3")) return "audio/mpeg";
  if (path.endsWith(".mp4")) return "video/mp4";
  if (path.endsWith(".pdf")) return "application/pdf";
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "image/jpeg";
  if (path.endsWith(".webp")) return "image/webp";
  return undefined;
}

export class FileStorageService {
  constructor(private readonly provider: StorageProvider = new S3StorageProvider()) {}

  /**
   * Registers an external URL as a file row (no S3 upload).
   * Useful for seeds, pasted URLs, and gradual migration.
   */
  async registerExternal(input: RegisterExternalFileInput): Promise<FileRecord> {
    const objectKey = `url/${createHash("sha256").update(input.url).digest("hex").slice(0, 40)}`;

    const existing = await fileRepo.getByBucketAndKey(EXTERNAL_BUCKET, objectKey);
    if (existing) return existing;

    return fileRepo.create({
      provider: "external",
      bucket: EXTERNAL_BUCKET,
      objectKey,
      url: input.url,
      originalName: input.originalName ?? input.url.split("/").pop()?.split("?")[0],
      mimeType: input.mimeType ?? guessMimeFromUrl(input.url),
      uploadedBy: input.uploadedBy,
    });
  }

  /** Resolve fileId or URL into a persisted file id. */
  async resolveFileId(input: {
    fileId?: number;
    url?: string;
    uploadedBy?: number;
  }): Promise<number> {
    if (input.fileId) {
      const file = await fileRepo.getById(input.fileId);
      if (!file) throw new Error(`File ${input.fileId} not found`);
      return file.id;
    }

    if (input.url) {
      const file = await this.registerExternal({
        url: input.url,
        uploadedBy: input.uploadedBy,
      });
      return file.id;
    }

    throw new Error("Either fileId or url is required");
  }

  async upload(input: UploadFileInput): Promise<FileRecord> {
    if (!isS3Configured()) {
      throw new Error("S3 is not configured");
    }

    const key = buildObjectKey(input.originalName, input.folder);
    const contentType = input.mimeType || "application/octet-stream";
    const put = await this.provider.putObject({
      key,
      body: input.body,
      contentType,
    });

    return fileRepo.create({
      provider: "s3",
      bucket: this.provider.bucket,
      objectKey: key,
      url: this.provider.getPublicUrl(key),
      originalName: input.originalName,
      mimeType: contentType,
      sizeBytes: input.body.byteLength,
      etag: put.etag,
      uploadedBy: input.uploadedBy,
    });
  }

  async createPresignedUpload(input: PresignUploadInput) {
    if (!isS3Configured()) {
      throw new Error("S3 is not configured");
    }

    const key = buildObjectKey(input.originalName, input.folder);
    const client = getS3Client();
    const config = getCachedS3Config();

    const uploadUrl = await getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        ContentType: input.mimeType,
      }),
      { expiresIn: 900 }
    );

    return {
      key,
      bucket: config.bucket,
      uploadUrl,
      publicUrl: this.provider.getPublicUrl(key),
      headers: {
        "Content-Type": input.mimeType,
      },
    };
  }

  async confirmPresignedUpload(input: {
    key: string;
    originalName: string;
    mimeType: string;
    sizeBytes?: number;
    uploadedBy?: number;
  }): Promise<FileRecord> {
    if (!isS3Configured()) {
      throw new Error("S3 is not configured");
    }

    const bucket = this.provider.bucket;
    const existing = await fileRepo.getByBucketAndKey(bucket, input.key);
    if (existing) return existing;

    let head;
    try {
      head = await this.provider.headObject(input.key);
    } catch {
      throw new Error("Uploaded object not found in storage");
    }

    return fileRepo.create({
      provider: "s3",
      bucket,
      objectKey: input.key,
      url: this.provider.getPublicUrl(input.key),
      originalName: input.originalName,
      mimeType: head.contentType || input.mimeType,
      sizeBytes: head.sizeBytes ?? input.sizeBytes,
      etag: head.etag,
      uploadedBy: input.uploadedBy,
    });
  }

  async getDownloadUrl(fileId: number, expiresInSeconds = 3600): Promise<string> {
    const file = await fileRepo.getById(fileId);
    if (!file) throw new Error(`File ${fileId} not found`);

    if (file.provider === "external") return file.url;
    return this.provider.getSignedDownloadUrl(file.objectKey, expiresInSeconds);
  }

  async delete(fileId: number): Promise<void> {
    const file = await fileRepo.getById(fileId);
    if (!file) return;

    if (file.provider === "s3" && isS3Configured()) {
      await this.provider.deleteObject(file.objectKey);
    }

    await fileRepo.delete(fileId);
  }
}

export const fileStorage = new FileStorageService();
