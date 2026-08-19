import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { documentPresenter } from "../database/presenters";
import { documentRepo } from "../database/repositories";
import { adminProcedure, publicProcedure, router } from "../_core/trpc";
import { listInput } from "./auth";

export const documentsRouter = router({
  list: publicProcedure.input(listInput).query(async ({ input }) =>
    documentPresenter.many(await documentRepo.list(input ?? {}))
  ),

  getById: publicProcedure.input(z.number()).query(async ({ input }) => {
    const document = await documentRepo.getById(input);
    if (!document) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Document not found" });
    }
    return documentPresenter.one(document);
  }),

  create: adminProcedure
    .input(
      z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        fileId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { fileId, ...data } = input;
      const created = await documentRepo.createWithFile(
        { ...data, createdBy: ctx.user.id },
        fileId
      );
      return documentPresenter.one(created);
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().min(1).optional(),
        description: z.string().optional(),
        fileId: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, fileId, ...data } = input;
      const updated = await documentRepo.update(id, data);
      if (!updated) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Document not found" });
      }

      if (fileId != null) {
        await documentRepo.setFile(id, fileId);
      }

      return documentPresenter.one((await documentRepo.getById(id))!);
    }),

  delete: adminProcedure
    .input(z.number())
    .mutation(({ input }) => documentRepo.delete(input)),
});
