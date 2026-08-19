export type StorageObjectPutInput = {
  key: string;
  body: Buffer | Uint8Array | string;
  contentType?: string;
};

export type StorageObjectPutResult = {
  etag?: string;
};

/**
 * Dialecto-agnostic S3-compatible storage contract.
 * Swap providers without touching domain/repos.
 */
export type StorageObjectHeadResult = {
  sizeBytes?: number;
  etag?: string;
  contentType?: string;
};

export interface StorageProvider {
  readonly bucket: string;
  putObject(input: StorageObjectPutInput): Promise<StorageObjectPutResult>;
  headObject(key: string): Promise<StorageObjectHeadResult>;
  deleteObject(key: string): Promise<void>;
  getSignedDownloadUrl(key: string, expiresInSeconds?: number): Promise<string>;
  getPublicUrl(key: string): string;
}

export type RegisterExternalFileInput = {
  url: string;
  originalName?: string;
  mimeType?: string;
  uploadedBy?: number;
};

export type UploadFileInput = {
  body: Buffer | Uint8Array;
  originalName: string;
  mimeType?: string;
  /** Folder prefix inside the bucket, e.g. "podcasts/media" */
  folder?: string;
  uploadedBy?: number;
};

export type PresignUploadInput = {
  originalName: string;
  mimeType: string;
  folder?: string;
  uploadedBy?: number;
};
