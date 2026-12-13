import { fragmentSelect, generationSelect } from "@/lib/workspace";
import { z } from "zod";

import prisma from "@/lib/prisma";
import { websiteInspectionEnabled } from "@/constants";
import { createGenerationForProject, dispatchGeneration } from "@/lib/generations";
import { hasUnlimitedCredits } from "@/lib/usage";
import { extractReferenceUrl } from "@/lib/reference-url";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import { TRPCError } from "@trpc/server";

export const messagesRouter = createTRPCRouter({
  getMany: protectedProcedure
    .input(
      z.object({
        cursor: z.string().optional(),
        projectId: z.string().min(1, { message: "projectId is required" }),
      })
    )
    .query(async ({ input, ctx }) => {
      const messages = await prisma.message.findMany({
        where: {
          projectId: input.projectId,
          project: {
            userId: ctx.auth.userId,
          },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
        select: {
          id: true, content: true, role: true, type: true, createdAt: true,
          fragment: { select: fragmentSelect },
          promptGeneration: { select: generationSelect },
        },
        take: 21,
      });
      const hasMore = messages.length > 20;
      if (hasMore) messages.pop();
      const inspections = websiteInspectionEnabled() ? await prisma.websiteInspection.findMany({
        where: {
          generationId: {
            in: messages.flatMap((message) =>
              message.promptGeneration ? [message.promptGeneration.id] : []),
          },
        },
        select: {
          generationId: true,
          seedUrl: true,
          canonicalOrigin: true,
          status: true,
          pageCount: true,
          pageRoutes: true,
          failureMessage: true,
          qualityStatus: true,
          qualityScore: true,
          qualityReport: true,
          qualityRepairUsed: true,
        },
      }) : [];
      const inspectionByGeneration = new Map(
        inspections.map(({ generationId, ...inspection }) => [generationId, inspection]),
      );
      const items = messages.map((message) => ({
        ...message,
        promptGeneration: message.promptGeneration
          ? {
              ...message.promptGeneration,
              websiteInspection: inspectionByGeneration.get(message.promptGeneration.id) || null,
            }
          : null,
      }));
      return { items, nextCursor: hasMore ? messages.at(-1)?.id : undefined };
    }),
  create: protectedProcedure
    .input(
      z.object({
        value: z
          .string()
          .min(1, { message: "Value is required" })
          .max(10_000, { message: "Value is too long" }),
        projectId: z.string().min(1, { message: "projectId is required" }),
        clientRequestId: z.string().uuid().optional(),
        referenceUrl: z.string().url().max(2_048).nullable().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const existingProject = await prisma.project.findUnique({
        where: {
          id: input.projectId,
          userId: ctx.auth.userId,
        },
      });

      if (!existingProject) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Project not found",
        });
      }

      const inspectionEnabled = websiteInspectionEnabled();
      let referenceUrl: string | null;
      try {
        referenceUrl = inspectionEnabled
          ? extractReferenceUrl(input.value, input.referenceUrl)
          : null;
      } catch (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error instanceof Error ? error.message : "Invalid reference URL.",
        });
      }
      const generation = await createGenerationForProject({
        projectId: existingProject.id,
        prompt: input.value,
        clientRequestId: input.clientRequestId || crypto.randomUUID(),
        userId: ctx.auth.userId,
        isPro: ctx.auth.has({ plan: "pro" }),
        isUnlimited: await hasUnlimitedCredits(),
        reference: inspectionEnabled && referenceUrl ? { seedUrl: referenceUrl } : null,
      });
      if (!generation.duplicate) await dispatchGeneration(generation.id, existingProject.id);
      return generation.promptMessage;
    }),
});
