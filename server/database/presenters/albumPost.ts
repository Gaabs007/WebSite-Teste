import type { AlbumPost, FileRecord } from "../../../drizzle/schema";
import FilePresenter from "./file";

export type AlbumPostView = AlbumPost & {
  imageUrls: string[];
  imageFiles: FileRecord[];
};

export default class AlbumPostPresenter {
  constructor(private readonly files = new FilePresenter()) {}

  async many(rows: AlbumPost[]): Promise<AlbumPostView[]> {
    if (rows.length === 0) return [];

    const byOwner = await this.files.linksForOwners(
      "albumPost",
      rows.map((row) => row.id)
    );

    return rows.map((post) => {
      const imageFiles = this.files.filesByRole(byOwner.get(post.id), "image");
      return {
        ...post,
        imageFiles,
        imageUrls: imageFiles.map((file) => file.url),
      };
    });
  }

  async one(post: AlbumPost): Promise<AlbumPostView> {
    const [view] = await this.many([post]);
    return view;
  }
}
