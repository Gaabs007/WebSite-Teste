import type { FileRecord, Podcast } from "../../../drizzle/schema";
import FilePresenter from "./file";

export type PodcastView = Podcast & {
  mediaFileId: number;
  thumbnailFileId: number | null;
  mediaUrl: string;
  thumbnailUrl: string | null;
  mediaFile: FileRecord;
  thumbnailFile: FileRecord | null;
};

export default class PodcastPresenter {
  constructor(private readonly files = new FilePresenter()) {}

  async many(rows: Podcast[]): Promise<PodcastView[]> {
    if (rows.length === 0) return [];

    const byOwner = await this.files.linksForOwners(
      "podcast",
      rows.map((row) => row.id)
    );

    return rows.map((podcast) => {
      const linked = byOwner.get(podcast.id);
      const mediaFile = this.files.requireFile(linked, "media", "Podcast media");
      const thumbnailFile = this.files.optionalFile(linked, "thumbnail");

      return {
        ...podcast,
        mediaFileId: mediaFile.id,
        thumbnailFileId: thumbnailFile?.id ?? null,
        mediaFile,
        thumbnailFile,
        mediaUrl: mediaFile.url,
        thumbnailUrl: thumbnailFile?.url ?? null,
      };
    });
  }

  async one(podcast: Podcast): Promise<PodcastView> {
    const [view] = await this.many([podcast]);
    return view;
  }
}
