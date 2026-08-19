import AlbumPostRepo from "./albumPost";
import DocumentRepo from "./document";
import FileLinkRepo from "./fileLink";
import FileRepo from "./file";
import PodcastRepo from "./podcast";
import TeamMemberRepo from "./teamMember";
import UserRepo from "./user";

export const userRepo = new UserRepo();
export const fileRepo = new FileRepo();
export const fileLinkRepo = new FileLinkRepo();
export const podcastRepo = new PodcastRepo(fileLinkRepo);
export const albumPostRepo = new AlbumPostRepo(fileLinkRepo);
export const teamMemberRepo = new TeamMemberRepo(fileLinkRepo);
export const documentRepo = new DocumentRepo(fileLinkRepo);

export {
  AlbumPostRepo,
  DocumentRepo,
  FileLinkRepo,
  FileRepo,
  PodcastRepo,
  TeamMemberRepo,
  UserRepo,
};
