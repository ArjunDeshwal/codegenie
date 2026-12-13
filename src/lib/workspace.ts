import type { Prisma } from "@/generated/prisma";

export const fragmentSelect = {
  id: true, title: true, isRestorable: true,
  previewSessions: {
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 1,
    select: { url: true, status: true, expiresAt: true },
  },
} satisfies Prisma.FragmentSelect;

export type FragmentSummary = Prisma.FragmentGetPayload<{ select: typeof fragmentSelect }>;

export const generationSelect = {
  id: true, status: true, stage: true, createdAt: true, progress: true,
  repairCount: true, failureCode: true, failureMessage: true, fragmentId: true,
} satisfies Prisma.GenerationSelect;

export type GenerationSummary = Prisma.GenerationGetPayload<{ select: typeof generationSelect }>;
