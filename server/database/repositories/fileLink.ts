import { and, asc, eq, inArray } from "drizzle-orm";
import {
  fileLinks,
  type FileLink,
  type FileLinkRole,
  type FileOwnerType,
  type InsertFileLink,
} from "../../../drizzle/schema";
import BaseRepo from "./base";

export type FileLinkInput = {
  fileId: number;
  role: FileLinkRole;
  sortOrder?: number;
};

export default class FileLinkRepo extends BaseRepo<typeof fileLinks> {
  constructor() {
    super(fileLinks);
  }

  async listByOwners(
    ownerType: FileOwnerType,
    ownerIds: number[]
  ): Promise<FileLink[]> {
    if (ownerIds.length === 0) return [];

    const rows = await this.db
      .select()
      .from(this.t)
      .where(
        and(
          eq(fileLinks.ownerType, ownerType),
          inArray(fileLinks.ownerId, ownerIds)
        )
      )
      .orderBy(asc(fileLinks.sortOrder), asc(fileLinks.id));

    return rows as FileLink[];
  }

  async listByOwner(
    ownerType: FileOwnerType,
    ownerId: number
  ): Promise<FileLink[]> {
    return this.listByOwners(ownerType, [ownerId]);
  }

  /** Replace all links for an owner+role with the given file ids (ordered). */
  async replaceRole(
    ownerType: FileOwnerType,
    ownerId: number,
    role: FileLinkRole,
    fileIds: number[]
  ): Promise<void> {
    await this.db
      .delete(this.t)
      .where(
        and(
          eq(fileLinks.ownerType, ownerType),
          eq(fileLinks.ownerId, ownerId),
          eq(fileLinks.role, role)
        )
      );

    if (fileIds.length === 0) return;

    const values: InsertFileLink[] = fileIds.map((fileId, index) => ({
      fileId,
      ownerType,
      ownerId,
      role,
      sortOrder: index,
    }));

    await this.db.insert(this.t).values(values);
  }

  /** Replace every link for an owner (all roles). */
  async replaceAll(
    ownerType: FileOwnerType,
    ownerId: number,
    links: FileLinkInput[]
  ): Promise<void> {
    await this.deleteByOwner(ownerType, ownerId);

    if (links.length === 0) return;

    await this.db.insert(this.t).values(
      links.map((link, index) => ({
        fileId: link.fileId,
        ownerType,
        ownerId,
        role: link.role,
        sortOrder: link.sortOrder ?? index,
      }))
    );
  }

  async deleteByOwner(
    ownerType: FileOwnerType,
    ownerId: number
  ): Promise<void> {
    await this.db
      .delete(this.t)
      .where(
        and(
          eq(fileLinks.ownerType, ownerType),
          eq(fileLinks.ownerId, ownerId)
        )
      );
  }
}
