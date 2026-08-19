import {
  documents,
  type InsertDocument,
} from "../../../drizzle/schema";
import BaseRepo from "./base";
import FileLinkRepo from "./fileLink";

export default class DocumentRepo extends BaseRepo<typeof documents> {
  constructor(private readonly fileLinks = new FileLinkRepo()) {
    super(documents);
  }

  async createWithFile(data: InsertDocument, fileId: number) {
    const created = await this.create(data);
    await this.setFile(created.id, fileId);
    return created;
  }

  async setFile(documentId: number, fileId: number) {
    await this.fileLinks.replaceRole("document", documentId, "attachment", [
      fileId,
    ]);
  }

  async delete(id: number): Promise<void> {
    await this.fileLinks.deleteByOwner("document", id);
    await super.delete(id);
  }
}
