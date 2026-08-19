import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { albumPostPresenter } from "../database/presenters";
import { albumPostRepo } from "../database/repositories";
import { adminProcedure, publicProcedure, router } from "../_core/trpc";
import { listInput } from "./auth";

export const albumPostsRouter = router({
  list: publicProcedure.input(listInput).query(async ({ input }) =>
    albumPostPresenter.many(await albumPostRepo.list(input ?? {}))
  ),

  getById: publicProcedure.input(z.number()).query(async ({ input }) => {
    const post = await albumPostRepo.getById(input);
    if (!post) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Album post not found" });
    }
    return albumPostPresenter.one(post);
  }),

  create: adminProcedure
    .input(
      z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        imageFileIds: z.array(z.number()).min(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const created = await albumPostRepo.createWithImages(
        {
          title: input.title,
          description: input.description,
          createdBy: ctx.user.id,
        },
        input.imageFileIds
      );
      return albumPostPresenter.one(created);
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().min(1).optional(),
        description: z.string().optional(),
        imageFileIds: z.array(z.number()).min(1).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, imageFileIds, ...rest } = input;
      const updated = await albumPostRepo.update(id, rest);
      if (!updated) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Album post not found" });
      }

      if (imageFileIds) {
        await albumPostRepo.replaceImages(id, imageFileIds);
      }

      return albumPostPresenter.one((await albumPostRepo.getById(id))!);
    }),

  delete: adminProcedure
    .input(z.number())
    .mutation(({ input }) => albumPostRepo.delete(input)),
});
