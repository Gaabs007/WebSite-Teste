import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { fileRepo } from "../database/repositories";
import { adminProcedure, publicProcedure, router } from "../_core/trpc";
import { fileStorage } from "../storage";

export const filesRouter = router({
  getById: publicProcedure.input(z.number()).query(async ({ input }) => {
    const file = await fileRepo.getById(input);
    if (!file) {
      throw new TRPCError({ code: "NOT_FOUND", message: "File not found" });
    }
    return file;
  }),

  registerExternal: adminProcedure
    .input(
      z.object({
        url: z.string().url(),
        originalName: z.string().optional(),
        mimeType: z.string().optional(),
      })
    )
    .mutation(({ input, ctx }) =>
      fileStorage.registerExternal({
        ...input,
        uploadedBy: ctx.user.id,
      })
    ),

  createUploadUrl: adminProcedure
    .input(
      z.object({
        originalName: z.string().min(1),
        mimeType: z.string().min(1),
        folder: z.string().optional(),
      })
    )
    .mutation(({ input, ctx }) =>
      fileStorage.createPresignedUpload({
        ...input,
        uploadedBy: ctx.user.id,
      })
    ),

  confirmUpload: adminProcedure
    .input(
      z.object({
        key: z.string().min(1),
        originalName: z.string().min(1),
        mimeType: z.string().min(1),
        sizeBytes: z.number().int().nonnegative().optional(),
      })
    )
    .mutation(({ input, ctx }) =>
      fileStorage.confirmPresignedUpload({
        ...input,
        uploadedBy: ctx.user.id,
      })
    ),

  getDownloadUrl: publicProcedure
    .input(
      z.object({
        id: z.number(),
        expiresInSeconds: z.number().int().positive().max(86400).optional(),
      })
    )
    .query(({ input }) =>
      fileStorage.getDownloadUrl(input.id, input.expiresInSeconds)
    ),
});
