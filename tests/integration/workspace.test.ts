import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import type { Context } from "../../src/trpc/init";
import { appRouter } from "../../src/trpc/routers/_app";
import prisma from "../../src/lib/prisma";
import {
  claimCompletion, claimGenerationStart, createGenerationForProject,
  createProjectWithGeneration, failGeneration,
} from "../../src/lib/generations";
import { reserveRestart } from "../../src/modules/previews/server/procedures";

test("workspace pagination, access, duplicate submissions and terminal races", {
  skip: process.env.CODEGENIE_TEST_DB !== "1",
}, async (t) => {
  const userId = randomUUID();
  const input = { userId, name: "test", isPro: false, isUnlimited: false, prompt: "test", clientRequestId: randomUUID() };
  const caller = (id: string) => appRouter.createCaller({ auth: { userId: id } } as Context);
  const usage = () => prisma.usage.findUniqueOrThrow({ where: { key: userId } });
  t.after(async () => {
    await prisma.project.deleteMany({ where: { userId } });
    await prisma.usage.deleteMany({ where: { key: userId } });
  });
  const [first, second] = await Promise.all([createProjectWithGeneration(input), createProjectWithGeneration(input)]);
  assert.equal(first.project.id, second.project.id);
  assert.notEqual(first.duplicate, second.duplicate);
  assert.equal((await usage()).points, 1);
  const projectId = first.project.id;
  const id = first.generation.id;
  await claimGenerationStart(id);
  await Promise.all([failGeneration(id, "CANCELLED", "cancel"), failGeneration(id, "INTERNAL", "failed")]);
  assert.equal((await usage()).points, 0);
  assert.equal((await prisma.creditReservation.findUniqueOrThrow({ where: { generationId: id } })).status, "REFUNDED");

  const edit = { ...input, projectId, clientRequestId: randomUUID() };
  const [a, b] = await Promise.all([createGenerationForProject(edit), createGenerationForProject(edit)]);
  assert.equal(a.id, b.id);
  assert.notEqual(a.duplicate, b.duplicate);
  assert.equal((await usage()).points, 1);
  await claimGenerationStart(a.id);
  const [won] = await Promise.all([
    prisma.$transaction(async (tx) => {
      if (!await claimCompletion(tx, a.id)) return false;
      await tx.creditReservation.update({ where: { generationId: a.id }, data: { status: "SETTLED" } });
      await tx.project.update({ where: { id: projectId }, data: { activeGenerationId: null } });
      return true;
    }),
    failGeneration(a.id, "CANCELLED", "cancel"),
  ]);
  assert.equal((await usage()).points, won ? 1 : 0);
  assert.equal((await prisma.creditReservation.findUniqueOrThrow({ where: { generationId: a.id } })).status, won ? "SETTLED" : "REFUNDED");
  assert.equal((await prisma.project.findUniqueOrThrow({ where: { id: projectId } })).activeGenerationId, null);

  await prisma.message.createMany({
    data: Array.from({ length: 120 }, (_, i) => ({
      projectId, role: "USER" as const, type: "RESULT" as const, content: String(i),
    })),
  });
  const files = { "app/page.tsx": "PRIVATE_SOURCE" };
  const saved = await prisma.message.create({
    data: { projectId, role: "ASSISTANT", type: "RESULT", content: "latest", fragment: { create: { title: "version", files } } },
    include: { fragment: true },
  });
  const fragmentId = saved.fragment!.id;
  const api = caller(userId);
  const page = await api.messages.getMany({ projectId });
  assert.equal(page.items.length, 20);
  assert.equal(page.items[0].id, saved.id);
  assert.doesNotMatch(JSON.stringify([page, await api.projects.getOne({ id: projectId }), await api.generations.getLatest({ projectId })]), /PRIVATE_SOURCE/);
  const ids = page.items.map((m) => m.id);
  let cursor = page.nextCursor;
  while (cursor) {
    const older = await api.messages.getMany({ projectId, cursor });
    ids.push(...older.items.map((m) => m.id));
    cursor = older.nextCursor;
  }
  assert.equal(ids.length, 123);
  assert.equal(new Set(ids).size, ids.length);
  await assert.rejects(caller(randomUUID()).previews.files({ fragmentId }), /Build not found/);
  assert.deepEqual(await api.previews.files({ fragmentId }), files);
  const starts = await Promise.allSettled([reserveRestart(fragmentId, userId), reserveRestart(fragmentId, userId)]);
  assert.equal(starts.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(await prisma.previewSession.count({ where: { fragmentId } }), 1);
});
