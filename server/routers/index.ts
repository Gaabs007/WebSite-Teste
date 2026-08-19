import { systemRouter } from "../_core/systemRouter";
import { router } from "../_core/trpc";
import { albumPostsRouter } from "./albumPosts";
import { authRouter } from "./auth";
import { documentsRouter } from "./documents";
import { filesRouter } from "./files";
import { podcastsRouter } from "./podcasts";
import { teamMembersRouter } from "./teamMembers";

export const appRouter = router({
  system: systemRouter,
  auth: authRouter,
  files: filesRouter,
  podcasts: podcastsRouter,
  albumPosts: albumPostsRouter,
  teamMembers: teamMembersRouter,
  documents: documentsRouter,
});

export type AppRouter = typeof appRouter;
