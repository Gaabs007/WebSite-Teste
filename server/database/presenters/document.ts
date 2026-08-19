import type { Document, FileRecord } from "../../../drizzle/schema";
import FilePresenter from "./file";

export type DocumentView = Document & {
  fileId: number;
  documentUrl: string;
  file: FileRecord;
};

export default class DocumentPresenter {
  constructor(private readonly files = new FilePresenter()) {}

  async many(rows: Document[]): Promise<DocumentView[]> {
    if (rows.length === 0) return [];

    const byOwner = await this.files.linksForOwners(
      "document",
      rows.map((row) => row.id)
    );

    return rows.map((document) => {
      const file = this.files.requireFile(
        byOwner.get(document.id),
        "attachment",
        "Document"
      );
      return {
        ...document,
        fileId: file.id,
        file,
        documentUrl: file.url,
      };
    });
  }

  async one(document: Document): Promise<DocumentView> {
    const [view] = await this.many([document]);
    return view;
  }
}
