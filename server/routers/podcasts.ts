import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { podcastPresenter } from "../database/presenters";
import { podcastRepo } from "../database/repositories";
import { adminProcedure, publicProcedure, router } from "../_core/trpc";
import { listInput } from "./auth";

export const podcastsRouter = router({
  list: publicProcedure.input(listInput).query(async ({ input }) =>
    podcastPresenter.many(await podcastRepo.list(input ?? {}))
  ),

  getById: publicProcedure.input(z.number()).query(async ({ input }) => {
    const podcast = await podcastRepo.getById(input);
    if (!podcast) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Podcast not found" });
    }
    return podcastPresenter.one(podcast);
  }),

  create: adminProcedure
    .input(
      z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        mediaType: z.enum(["audio", "video"]),
        mediaFileId: z.number(),
        thumbnailFileId: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { mediaFileId, thumbnailFileId, ...data } = input;
      const created = await podcastRepo.createWithFiles(
        { ...data, createdBy: ctx.user.id },
        { mediaFileId, thumbnailFileId }
      );
      return podcastPresenter.one(created);
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().min(1).optional(),
        description: z.string().optional(),
        mediaType: z.enum(["audio", "video"]).optional(),
        mediaFileId: z.number().optional(),
        thumbnailFileId: z.number().nullable().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, mediaFileId, thumbnailFileId, ...data } = input;
      const updated = await podcastRepo.update(id, data);
      if (!updated) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Podcast not found" });
      }

      if (mediaFileId != null) {
        await podcastRepo.setMedia(id, mediaFileId);
      }
      if (thumbnailFileId !== undefined) {
        await podcastRepo.setThumbnail(id, thumbnailFileId);
      }

      return podcastPresenter.one((await podcastRepo.getById(id))!);
    }),

  delete: adminProcedure
    .input(z.number())
    .mutation(({ input }) => podcastRepo.delete(input)),
});
