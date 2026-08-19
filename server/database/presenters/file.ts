import { TRPCError } from "@trpc/server";
import { inArray } from "drizzle-orm";
import {
  files,
  type FileLink,
  type FileLinkRole,
  type FileOwnerType,
  type FileRecord,
} from "../../../drizzle/schema";
import { getDb } from "../db";
import { fileLinkRepo } from "../repositories";

function requireDb() {
  const db = getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database not available",
    });
  }
  return db;
}

export type LinkedFile = {
  link: FileLink;
  file: FileRecord;
};

/**
 * Shared file hydration helpers used by domain presenters.
 */
export default class FilePresenter {
  async getByIds(ids: number[]): Promise<Map<number, FileRecord>> {
    const unique = Array.from(new Set(ids.filter(Boolean)));
    const map = new Map<number, FileRecord>();
    if (unique.length === 0) return map;

    const rows = await requireDb()
      .select()
      .from(files)
      .where(inArray(files.id, unique));

    for (const row of rows) map.set(row.id, row);
    return map;
  }

  async linksForOwners(
    ownerType: FileOwnerType,
    ownerIds: number[]
  ): Promise<Map<number, LinkedFile[]>> {
    const links = await fileLinkRepo.listByOwners(ownerType, ownerIds);
    const fileMap = await this.getByIds(links.map((link) => link.fileId));
    const byOwner = new Map<number, LinkedFile[]>();

    for (const link of links) {
      const file = fileMap.get(link.fileId);
      if (!file) continue;
      const list = byOwner.get(link.ownerId) ?? [];
      list.push({ link, file });
      byOwner.set(link.ownerId, list);
    }

    return byOwner;
  }

  requireFile(
    linked: LinkedFile[] | undefined,
    role: FileLinkRole,
    label: string
  ): FileRecord {
    const match = linked?.find((item) => item.link.role === role);
    if (!match) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: `${label} file not found`,
      });
    }
    return match.file;
  }

  optionalFile(
    linked: LinkedFile[] | undefined,
    role: FileLinkRole
  ): FileRecord | null {
    return linked?.find((item) => item.link.role === role)?.file ?? null;
  }

  filesByRole(
    linked: LinkedFile[] | undefined,
    role: FileLinkRole
  ): FileRecord[] {
    return (linked ?? [])
      .filter((item) => item.link.role === role)
      .map((item) => item.file);
  }
}
