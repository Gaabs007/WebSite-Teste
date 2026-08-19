import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  username: varchar("username", { length: 64 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type UserPublic = Omit<User, "passwordHash">;

export function toPublicUser(user: User): UserPublic {
  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}

/**
 * Canonical file registry for every stored object (S3-compatible or external URL).
 */
export const files = mysqlTable(
  "files",
  {
    id: int("id").autoincrement().primaryKey(),
    provider: mysqlEnum("provider", ["s3", "external"]).notNull().default("s3"),
    bucket: varchar("bucket", { length: 255 }).notNull(),
    objectKey: varchar("objectKey", { length: 512 }).notNull(),
    url: text("url").notNull(),
    originalName: varchar("originalName", { length: 255 }),
    mimeType: varchar("mimeType", { length: 128 }),
    sizeBytes: int("sizeBytes"),
    etag: varchar("etag", { length: 128 }),
    uploadedBy: int("uploadedBy").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    uniqueIndex("files_bucket_objectKey_uidx").on(table.bucket, table.objectKey),
    index("files_provider_idx").on(table.provider),
    index("files_uploadedBy_idx").on(table.uploadedBy),
  ]
);

export type FileRecord = typeof files.$inferSelect;
export type InsertFile = typeof files.$inferInsert;

export const FILE_OWNER_TYPES = [
  "podcast",
  "albumPost",
  "teamMember",
  "document",
] as const;

export type FileOwnerType = (typeof FILE_OWNER_TYPES)[number];

export const FILE_LINK_ROLES = [
  "media",
  "thumbnail",
  "photo",
  "attachment",
  "image",
] as const;

export type FileLinkRole = (typeof FILE_LINK_ROLES)[number];

/**
 * Polymorphic attachment table: any domain entity can link to files
 * with a role (media, thumbnail, photo, …) and optional sort order.
 */
export const fileLinks = mysqlTable(
  "fileLinks",
  {
    id: int("id").autoincrement().primaryKey(),
    fileId: int("fileId")
      .notNull()
      .references(() => files.id, { onDelete: "restrict" }),
    ownerType: mysqlEnum("ownerType", [...FILE_OWNER_TYPES]).notNull(),
    ownerId: int("ownerId").notNull(),
    role: mysqlEnum("role", [...FILE_LINK_ROLES]).notNull(),
    sortOrder: int("sortOrder").notNull().default(0),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [
    index("fileLinks_owner_idx").on(table.ownerType, table.ownerId),
    index("fileLinks_fileId_idx").on(table.fileId),
    index("fileLinks_owner_role_idx").on(
      table.ownerType,
      table.ownerId,
      table.role
    ),
    uniqueIndex("fileLinks_owner_role_file_uidx").on(
      table.ownerType,
      table.ownerId,
      table.role,
      table.fileId
    ),
  ]
);

export type FileLink = typeof fileLinks.$inferSelect;
export type InsertFileLink = typeof fileLinks.$inferInsert;

export const podcasts = mysqlTable(
  "podcasts",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    mediaType: mysqlEnum("mediaType", ["audio", "video"]).notNull(),
    createdBy: int("createdBy")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [index("podcasts_createdBy_idx").on(table.createdBy)]
);

export type Podcast = typeof podcasts.$inferSelect;
export type InsertPodcast = typeof podcasts.$inferInsert;

export const albumPosts = mysqlTable(
  "albumPosts",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    createdBy: int("createdBy")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [index("albumPosts_createdBy_idx").on(table.createdBy)]
);

export type AlbumPost = typeof albumPosts.$inferSelect;
export type InsertAlbumPost = typeof albumPosts.$inferInsert;

export const teamMembers = mysqlTable(
  "teamMembers",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    role: varchar("role", { length: 255 }).notNull(),
    description: text("description"),
    createdBy: int("createdBy")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [index("teamMembers_createdBy_idx").on(table.createdBy)]
);

export type TeamMember = typeof teamMembers.$inferSelect;
export type InsertTeamMember = typeof teamMembers.$inferInsert;

export const documents = mysqlTable(
  "documents",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    createdBy: int("createdBy")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [index("documents_createdBy_idx").on(table.createdBy)]
);

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

export type ListQuery = {
  limit?: number;
  offset?: number;
};

export const DEFAULT_LIST_LIMIT = 50;
export const MAX_LIST_LIMIT = 100;
