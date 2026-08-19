import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { teamMemberPresenter } from "../database/presenters";
import { teamMemberRepo } from "../database/repositories";
import { adminProcedure, publicProcedure, router } from "../_core/trpc";
import { listInput } from "./auth";

export const teamMembersRouter = router({
  list: publicProcedure.input(listInput).query(async ({ input }) =>
    teamMemberPresenter.many(await teamMemberRepo.list(input ?? {}))
  ),

  getById: publicProcedure.input(z.number()).query(async ({ input }) => {
    const member = await teamMemberRepo.getById(input);
    if (!member) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Team member not found" });
    }
    return teamMemberPresenter.one(member);
  }),

  create: adminProcedure
    .input(
      z.object({
        name: z.string().min(1),
        role: z.string().min(1),
        description: z.string().optional(),
        photoFileId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { photoFileId, ...data } = input;
      const created = await teamMemberRepo.createWithPhoto(
        { ...data, createdBy: ctx.user.id },
        photoFileId
      );
      return teamMemberPresenter.one(created);
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        role: z.string().min(1).optional(),
        description: z.string().optional(),
        photoFileId: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, photoFileId, ...data } = input;
      const updated = await teamMemberRepo.update(id, data);
      if (!updated) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Team member not found" });
      }

      if (photoFileId != null) {
        await teamMemberRepo.setPhoto(id, photoFileId);
      }

      return teamMemberPresenter.one((await teamMemberRepo.getById(id))!);
    }),

  delete: adminProcedure
    .input(z.number())
    .mutation(({ input }) => teamMemberRepo.delete(input)),
});
