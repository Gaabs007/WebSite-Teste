import {
  albumPosts,
  type InsertAlbumPost,
} from "../../../drizzle/schema";
import BaseRepo from "./base";
import FileLinkRepo from "./fileLink";

export default class AlbumPostRepo extends BaseRepo<typeof albumPosts> {
  constructor(private readonly fileLinks = new FileLinkRepo()) {
    super(albumPosts);
  }

  async createWithImages(data: InsertAlbumPost, fileIds: number[]) {
    const created = await this.create(data);
    await this.replaceImages(created.id, fileIds);
    return created;
  }

  async replaceImages(albumPostId: number, fileIds: number[]) {
    await this.fileLinks.replaceRole("albumPost", albumPostId, "image", fileIds);
  }

  async delete(id: number): Promise<void> {
    await this.fileLinks.deleteByOwner("albumPost", id);
    await super.delete(id);
  }
}
