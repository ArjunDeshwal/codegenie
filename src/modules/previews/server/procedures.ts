import { Sandbox } from "@e2b/code-interpreter";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { SANDBOX_TIMEOUT_IN_MS } from "@/constants";
import { artifactTemplate, restoreFiles } from "@/inngest/restore";
import { validateSandboxPreview } from "@/inngest/sandbox-health";
import prisma from "@/lib/prisma";
import { serializable } from "@/lib/transaction";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import type { FileCollection } from "@/types";

const fragmentInput = z.object({ fragmentId: z.string().uuid() });

async function ownedFragment(id: string, userId: string) {
  const fragment = await prisma.fragment.findFirst({
    where: { id, message: { project: { userId } } },
    select: { id: true, files: true, isRestorable: true, templateVersion: true },
  });
  if (!fragment) throw new TRPCError({ code: "NOT_FOUND", message: "Build not found." });
  return fragment;
}

export async function reserveRestart(fragmentId: string, userId: string) {
  return serializable(async (tx) => {
    const now = new Date();
    const current = await tx.previewSession.findFirst({
      where: { fragmentId, status: { in: ["STARTING", "READY"] }, expiresAt: { gt: now } },
      orderBy: { createdAt: "desc" },
    });
    if (current?.status === "READY") return current;
    if (current) throw new TRPCError({ code: "CONFLICT", message: "Preview is already restarting." });

    const count = await tx.previewSession.count({
      where: {
        fragment: { message: { project: { userId } } },
        createdAt: { gte: new Date(now.getTime() - 3_600_000) },
      },
    });
    if (count >= 5) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Preview restart limit reached. Try again later." });

    await tx.previewSession.updateMany({
      where: { fragmentId, status: { in: ["STARTING", "READY"] } },
      data: { status: "EXPIRED" },
    });
    return tx.previewSession.create({
      data: { fragmentId, status: "STARTING", sandboxId: "", url: "", expiresAt: new Date(now.getTime() + 300_000) },
    });
  });
}

export const previewsRouter = createTRPCRouter({
  files: protectedProcedure.input(fragmentInput).query(async ({ input, ctx }) => {
    const fragment = await ownedFragment(input.fragmentId, ctx.auth.userId);
    return fragment.files as FileCollection;
  }),
  restart: protectedProcedure.input(fragmentInput).mutation(async ({ input, ctx }) => {
    const fragment = await ownedFragment(input.fragmentId, ctx.auth.userId);
    if (!fragment.isRestorable) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "This legacy build cannot be restarted safely." });
    }
    const template = artifactTemplate(fragment.templateVersion);
    const session = await reserveRestart(fragment.id, ctx.auth.userId);
    if (session.status === "READY") return session;
    let sandbox: Sandbox | undefined;
    try {
      sandbox = await Sandbox.create(template, { timeoutMs: SANDBOX_TIMEOUT_IN_MS });
      await restoreFiles(sandbox, fragment.files as FileCollection);
      const validation = await validateSandboxPreview(sandbox);
      if (!validation.ok) throw new TRPCError({ code: "BAD_REQUEST", message: "The saved preview failed validation." });
      const url = `https://${sandbox.getHost(3000)}`;
      const sandboxId = sandbox.sandboxId;
      const expiresAt = new Date(Date.now() + SANDBOX_TIMEOUT_IN_MS);
      await sandbox.setTimeout(SANDBOX_TIMEOUT_IN_MS);
      return await prisma.$transaction(async (tx) => {
        const ready = await tx.previewSession.update({
          where: { id: session.id, status: "STARTING" },
          data: { sandboxId, url, status: "READY", expiresAt },
        });
        await tx.fragment.update({ where: { id: fragment.id }, data: { sandboxUrl: url } });
        return ready;
      });
    } catch (error) {
      await sandbox?.kill().catch(() => undefined);
      await prisma.previewSession.updateMany({
        where: { id: session.id, status: "STARTING" }, data: { status: "FAILED" },
      });
      throw error;
    }
  }),
});
