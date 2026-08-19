import { and, eq } from "drizzle-orm";
import {
  files,
  type FileRecord,
  type InsertFile,
} from "../../../drizzle/schema";
import BaseRepo from "./base";

export default class FileRepo extends BaseRepo<typeof files> {
  constructor() {
    super(files);
  }

  async getByBucketAndKey(
    bucket: string,
    objectKey: string
  ): Promise<FileRecord | undefined> {
    const result = await this.db
      .select()
      .from(files)
      .where(and(eq(files.bucket, bucket), eq(files.objectKey, objectKey)))
      .limit(1);
    return result[0];
  }

  async create(data: InsertFile): Promise<FileRecord> {
    return super.create(data);
  }
}
