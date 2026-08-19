import AlbumPostPresenter from "./albumPost";
import DocumentPresenter from "./document";
import FilePresenter from "./file";
import PodcastPresenter from "./podcast";
import TeamMemberPresenter from "./teamMember";

export const filePresenter = new FilePresenter();
export const podcastPresenter = new PodcastPresenter(filePresenter);
export const albumPostPresenter = new AlbumPostPresenter(filePresenter);
export const teamMemberPresenter = new TeamMemberPresenter(filePresenter);
export const documentPresenter = new DocumentPresenter(filePresenter);

export {
  AlbumPostPresenter,
  DocumentPresenter,
  FilePresenter,
  PodcastPresenter,
  TeamMemberPresenter,
};

export type { AlbumPostView } from "./albumPost";
export type { DocumentView } from "./document";
export type { PodcastView } from "./podcast";
export type { TeamMemberView } from "./teamMember";
export type { LinkedFile } from "./file";
