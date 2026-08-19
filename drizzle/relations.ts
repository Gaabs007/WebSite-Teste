import { relations } from "drizzle-orm";
import {
  albumPosts,
  documents,
  fileLinks,
  files,
  podcasts,
  teamMembers,
  users,
} from "./schema";

export const usersRelations = relations(users, ({ many }) => ({
  uploadedFiles: many(files),
  podcasts: many(podcasts),
  albumPosts: many(albumPosts),
  teamMembers: many(teamMembers),
  documents: many(documents),
}));

export const filesRelations = relations(files, ({ one, many }) => ({
  uploader: one(users, {
    fields: [files.uploadedBy],
    references: [users.id],
  }),
  links: many(fileLinks),
}));

export const fileLinksRelations = relations(fileLinks, ({ one }) => ({
  file: one(files, {
    fields: [fileLinks.fileId],
    references: [files.id],
  }),
}));

export const podcastsRelations = relations(podcasts, ({ one }) => ({
  creator: one(users, {
    fields: [podcasts.createdBy],
    references: [users.id],
  }),
}));

export const albumPostsRelations = relations(albumPosts, ({ one }) => ({
  creator: one(users, {
    fields: [albumPosts.createdBy],
    references: [users.id],
  }),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  creator: one(users, {
    fields: [teamMembers.createdBy],
    references: [users.id],
  }),
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  creator: one(users, {
    fields: [documents.createdBy],
    references: [users.id],
  }),
}));
