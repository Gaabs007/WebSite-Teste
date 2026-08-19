import {
  podcasts,
  type InsertPodcast,
} from "../../../drizzle/schema";
import BaseRepo from "./base";
import FileLinkRepo from "./fileLink";

export default class PodcastRepo extends BaseRepo<typeof podcasts> {
  constructor(private readonly fileLinks = new FileLinkRepo()) {
    super(podcasts);
  }

  async createWithFiles(
    data: InsertPodcast,
    files: { mediaFileId: number; thumbnailFileId?: number | null }
  ) {
    const created = await this.create(data);
    await this.fileLinks.replaceAll("podcast", created.id, [
      { fileId: files.mediaFileId, role: "media", sortOrder: 0 },
      ...(files.thumbnailFileId
        ? [
            {
              fileId: files.thumbnailFileId,
              role: "thumbnail" as const,
              sortOrder: 0,
            },
          ]
        : []),
    ]);
    return created;
  }

  async setMedia(podcastId: number, mediaFileId: number) {
    await this.fileLinks.replaceRole("podcast", podcastId, "media", [
      mediaFileId,
    ]);
  }

  async setThumbnail(podcastId: number, thumbnailFileId: number | null) {
    await this.fileLinks.replaceRole(
      "podcast",
      podcastId,
      "thumbnail",
      thumbnailFileId == null ? [] : [thumbnailFileId]
    );
  }

  async delete(id: number): Promise<void> {
    await this.fileLinks.deleteByOwner("podcast", id);
    await super.delete(id);
  }
}
