import { createHash } from "node:crypto";

import { Sandbox } from "@e2b/code-interpreter";
import * as Sentry from "@sentry/nextjs";
import { createAgent, createNetwork, createState, createTool, type Message, type Tool } from "@inngest/agent-kit";
import { z } from "zod";

import {
  SANDBOX_TIMEOUT_IN_MS,
  websiteInspectionEnabled,
} from "@/constants";
import { FailureCode, GenerationStage, Prisma } from "@/generated/prisma";
import {
  claimGenerationStart,
  claimCompletion,
  reconcileStaleQueuedGenerations,
  failGeneration,
  updateGenerationStage,
} from "@/lib/generations";
import { PRIMARY_MODEL, repairModel } from "@/lib/model-policy";
import prisma from "@/lib/prisma";
import {
  buildReferenceContext,
  compareWebsiteInspections,
  inspectGeneratedRoutes,
  inspectWebsite,
  websiteInspectionHash,
  websiteInspectionResultSchema,
  type WebsiteInspectionResult,
  type WebsiteQualityReport,
} from "@/lib/website-inspection";
import { PROMPT } from "@/prompt";
import type { FileCollection } from "@/types";
import { generatedFilesInputSchema, generatedFilesToolMessage, validateReadPaths, writeGeneratedFiles } from "./generated-files";
import { inngest } from "./client";
import { openRouterModel } from "./openrouter";
import { validateSandboxPreview, validationMessage } from "./sandbox-health";
import { artifactTemplate, restoreFiles } from "./restore";
import { getSandbox } from "./utils";

interface AgentState {
  title: string;
  summary: string;
  files: FileCollection;
  changedPaths: string[];
  previewValidated: boolean;
  operationCount: number;
  generationId: string;
  recent: string[];
}

const userFailure = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  if (/sandbox|e2b/i.test(message)) return [FailureCode.SANDBOX_FAILED, "The preview environment could not be prepared. Retry the build."] as const;
  if (/token|model|openai|fetch|timeout/i.test(message)) return [FailureCode.MODEL_FAILED, "The code model did not complete the build. Your credit was refunded."] as const;
  return [FailureCode.INTERNAL, "The build stopped unexpectedly. Your credit was refunded."] as const;
};

const killSandbox = async (sandboxId: string | null | undefined) => {
  if (!sandboxId) return;
  try { await Sandbox.kill(sandboxId); } catch { /* Already expired or terminated. */ }
};

const collectArtifactFiles = async (sandbox: Sandbox, overrides: FileCollection) => {
  const collected: FileCollection = { ...overrides };
  const queue = ["app/layout.tsx", "app/globals.css", "lib/utils.ts", ...Object.keys(overrides)];
  const visited = new Set<string>();
  const importPattern = /from\s+["']@\/(components|lib)\/([^"']+)["']/g;

  while (queue.length > 0 && Object.keys(collected).length < 80) {
    const path = queue.shift()!;
    if (visited.has(path)) continue;
    visited.add(path);
    if (!collected[path]) {
      try { collected[path] = String(await sandbox.files.read(path)); } catch { continue; }
    }
    for (const match of collected[path].matchAll(importPattern)) {
      const base = `${match[1]}/${match[2]}`;
      for (const candidate of [base, `${base}.tsx`, `${base}.ts`, `${base}/index.tsx`, `${base}/index.ts`]) {
        if (!visited.has(candidate)) queue.push(candidate);
      }
    }
  }
  return collected;
};

async function recordChanges(state: AgentState, paths: string[], deleted = false) {
  const recent = [...state.recent, ...paths.map((path) => {
    const action = deleted ? "Deleted" : path in state.files ? "Updated" : "Created";
    return `${action} ${path}`;
  })].slice(-3);
  const count = new Set([...state.changedPaths, ...paths]).size;
  await updateGenerationStage(state.generationId, "GENERATING", { progress: { recent, count } });
  return recent;
}

const makeAgent = (sandboxId: string, selectedModel: string, requiredRoutes: string[]) => createAgent<AgentState>({
  name: `code-agent-${selectedModel.replace(/[^a-z0-9]/gi, "-")}`,
  description: "A constrained frontend coding agent",
  system: PROMPT,
  model: openRouterModel(selectedModel),
  tools: [
    createTool({
      name: "createOrUpdateFiles",
      description: "Create or update frontend source files in approved directories.",
      parameters: generatedFilesInputSchema,
      handler: async ({ files }, { step, network }: Tool.Options<AgentState>) => {
        network.state.data.operationCount += 1;
        const result = await step?.run(`write-files-${network.state.data.operationCount}`, async () => {
          const written = await writeGeneratedFiles(await getSandbox(sandboxId), network.state.data.files, files);
          const recent = await recordChanges(network.state.data, written.writtenPaths);
          return { ...written, recent };
        });
        if (!result) return "WRITE_ERROR: The write did not run.";
        network.state.data.recent = result.recent;
        network.state.data.files = result.files;
        network.state.data.changedPaths = Array.from(new Set([...network.state.data.changedPaths, ...result.writtenPaths]));
        network.state.data.previewValidated = false;
        return generatedFilesToolMessage(result);
      },
    }),
    createTool({
      name: "readFiles",
      description: "Read approved frontend source files.",
      parameters: z.object({ files: z.array(z.string()).min(1).max(20) }),
      handler: async ({ files }, { step, network }: Tool.Options<AgentState>) => {
        let safePaths: string[];
        try {
          safePaths = validateReadPaths(files);
        } catch (error) {
          const message = error instanceof z.ZodError
            ? error.issues.map((issue) => issue.message).join(" ")
            : "Invalid file path.";
          return `READ_ERROR: ${message} Use paths relative to /home/user, such as components/ui/button.tsx.`;
        }
        network.state.data.operationCount += 1;
        return step?.run(`read-files-${network.state.data.operationCount}`, async () => {
          const sandbox = await getSandbox(sandboxId);
          const contents = await Promise.all(safePaths.map(async (path) => ({ path, content: await sandbox.files.read(path) })));
          return JSON.stringify(contents).slice(0, 80_000);
        });
      },
    }),
    createTool({
      name: "deleteFiles",
      description: "Delete approved frontend source files.",
      parameters: z.object({ files: z.array(z.string()).min(1).max(20) }),
      handler: async ({ files }, { step, network }: Tool.Options<AgentState>) => {
        const safePaths = validateReadPaths(files);
        network.state.data.operationCount += 1;
        const recent = await step?.run(`delete-files-${network.state.data.operationCount}`, async () => {
          const sandbox = await getSandbox(sandboxId);
          await Promise.all(safePaths.map((path) => sandbox.files.remove(path)));
          return recordChanges(network.state.data, safePaths, true);
        });
        if (recent) network.state.data.recent = recent;
        for (const path of safePaths) delete network.state.data.files[path];
        network.state.data.changedPaths = Array.from(new Set([...network.state.data.changedPaths, ...safePaths]));
        network.state.data.previewValidated = false;
        return `FILES_DELETED: ${safePaths.join(", ")}`;
      },
    }),
    createTool({
      name: "validateApp",
      description: "Compile and probe the generated application.",
      parameters: z.object({}),
      handler: async (_input, { step, network }) => {
        if (network.state.data.changedPaths.length === 0 || !network.state.data.files["app/page.tsx"]) {
          network.state.data.previewValidated = false;
          return "VALIDATION_ERROR: A meaningful app/page.tsx change is required.";
        }
        network.state.data.operationCount += 1;
        const result = await step?.run(`validate-app-${network.state.data.operationCount}`, async () => {
          await updateGenerationStage(network.state.data.generationId, "VALIDATING");
          return validateSandboxPreview(await getSandbox(sandboxId), { routes: requiredRoutes });
        });
        network.state.data.previewValidated = Boolean(result?.ok);
        return result ? validationMessage(result) : "VALIDATION_ERROR: Validation did not run.";
      },
    }),
    createTool({
      name: "completeGeneration",
      description: "Finish after validation with a short title and user summary.",
      parameters: z.object({ title: z.string().trim().min(1).max(60), summary: z.string().trim().min(1).max(600) }),
      handler: async ({ title, summary }, { network }) => {
        if (!network.state.data.previewValidated || network.state.data.changedPaths.length === 0) {
          return "COMPLETION_REJECTED: Call validateApp successfully after the final file change.";
        }
        network.state.data.title = title;
        network.state.data.summary = summary;
        return "GENERATION_COMPLETE";
      },
    }),
  ],
});

const runAgent = async ({ sandboxId, prompt, selectedModel, state, maxIter, requiredRoutes }: {
  sandboxId: string;
  prompt: string;
  selectedModel: string;
  state: ReturnType<typeof createState<AgentState>>;
  maxIter: number;
  requiredRoutes: string[];
}) => {
  const agent = makeAgent(sandboxId, selectedModel, requiredRoutes);
  const network = createNetwork<AgentState>({
    name: `generation-${selectedModel}`,
    agents: [agent],
    maxIter,
    defaultState: state,
    router: ({ network }) => network.state.data.summary && network.state.data.previewValidated ? undefined : agent,
  });
  await network.run(prompt, { state });
};

export const codeAgentFunction = inngest.createFunction(
  {
    id: "code-agent-v2",
    retries: 2,
    concurrency: { limit: 1, key: "event.data.projectId" },
    cancelOn: [{ event: "codegenie/generation.cancelled", if: "async.data.generationId == event.data.generationId" }],
    onFailure: async ({ event }) => {
      const original = event.data.event as { data?: { generationId?: string } };
      if (!original.data?.generationId) return;
      const generation = await prisma.generation.findUnique({ where: { id: original.data.generationId } });
      const [code, message] = userFailure(event.data.error);
      Sentry.captureException(event.data.error, { tags: {
        generationId: original.data.generationId,
        stage: generation?.stage,
        model: generation?.fallbackUsed ? generation.fallbackModel : generation?.primaryModel,
        failureCode: code,
      } });
      const failed = await failGeneration(original.data.generationId, code, message);
      if (failed?.status === "FAILED") await killSandbox(failed.sandboxId);
    },
  },
  { event: "codegenie/generation.requested" },
  async ({ event, step }) => {
    const generationId = String(event.data.generationId);
    const generation = await step.run("load-generation", () => prisma.generation.findUnique({
      where: { id: generationId },
      include: { promptMessage: true, baseFragment: true },
    }));
    if (!generation || ["CANCELLED", "SUCCEEDED", "FAILED"].includes(generation.status)) return;
    const websiteInspection = websiteInspectionEnabled()
      ? await step.run("load-website-inspection", () => prisma.websiteInspection.findUnique({ where: { generationId } }))
      : null;

    const claimed = await step.run("mark-preparing", () =>
      claimGenerationStart(generationId));
    if (!claimed) return;
    const templateVersion = websiteInspection ? "codegenie-nextjs-v2"
      : generation.baseFragment?.templateVersion || "codegenie-nextjs";
    const sandboxId = await step.run("create-sandbox", async () => {
      const sandbox = await Sandbox.create(artifactTemplate(templateVersion), { timeoutMs: SANDBOX_TIMEOUT_IN_MS });
      const attached = await updateGenerationStage(generationId, "PREPARING", { sandboxId: sandbox.sandboxId });
      if (!attached.count) {
        await killSandbox(sandbox.sandboxId);
        return null;
      }
      return sandbox.sandboxId;
    });
    if (!sandboxId) return;

    let referenceResult: WebsiteInspectionResult | null = null;
    if (websiteInspection) {
      if (
        ["READY", "PARTIAL"].includes(websiteInspection.status) &&
        websiteInspection.pages
      ) {
        referenceResult = websiteInspectionResultSchema.parse(websiteInspection.pages);
      } else {
        try {
          referenceResult = await step.run("inspect-reference", async () => {
            await updateGenerationStage(generationId, GenerationStage.INSPECTING);
            const result = await inspectWebsite(await getSandbox(sandboxId), websiteInspection.seedUrl);
            await prisma.websiteInspection.update({
              where: { generationId },
              data: {
                canonicalOrigin: result.canonicalOrigin,
                status: result.failures.length > 0 ? "PARTIAL" : "READY",
                pages: result as unknown as Prisma.InputJsonValue,
                contentHash: websiteInspectionHash(result),
                pageCount: result.pages.length,
                pageRoutes: result.pages.map((page) => page.route),
                failureMessage: result.failures.join(" ").slice(0, 500) || null,
              },
            });
            return result;
          });
        } catch {
          await step.run("fail-reference-inspection", async () => {
            await prisma.websiteInspection.update({
              where: { generationId },
              data: {
                status: "FAILED",
                qualityStatus: "UNAVAILABLE",
                failureMessage: "The public website could not be inspected safely.",
              },
            });
            await killSandbox(sandboxId);
            await failGeneration(
              generationId,
              FailureCode.REFERENCE_UNAVAILABLE,
              "The referenced website could not be inspected. Your credit was refunded.",
            );
          });
          return;
        }
      }
    }

    const requiredRoutes = referenceResult?.pages.map((page) => page.route) || ["/"];

    const baseFiles = (generation.baseFragment?.files || {}) as FileCollection;
    if (Object.keys(baseFiles).length > 0) {
      await step.run("restore-artifact", async () => {
        await updateGenerationStage(generationId, GenerationStage.RESTORING);
        const sandbox = await getSandbox(sandboxId);
        await restoreFiles(sandbox, baseFiles);
      });
    }

    const history = await step.run("load-history", async () => {
      const rows = await prisma.message.findMany({
        where: { projectId: generation.projectId, id: { not: generation.promptMessageId } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 6,
      });
      return rows.reverse().map<Message>((message) => ({
        type: "text", role: message.role === "ASSISTANT" ? "assistant" : "user", content: message.content,
      }));
    });
    const state = createState<AgentState>({
      generationId, recent: [], title: "", summary: "", files: baseFiles, changedPaths: [], previewValidated: false, operationCount: 0,
    }, { messages: history });

    await step.run("mark-generating", () => updateGenerationStage(generationId, GenerationStage.GENERATING));
    const agentPrompt = referenceResult
      ? `USER REQUEST:\n${generation.promptMessage.content}\n\nREFERENCE BRIEF:\n${buildReferenceContext(referenceResult)}\n\nCreate every required route: ${requiredRoutes.join(", ")}.`
      : generation.promptMessage.content;
    await runAgent({
      sandboxId,
      prompt: agentPrompt,
      selectedModel: generation.primaryModel || PRIMARY_MODEL,
      state,
      maxIter: 10,
      requiredRoutes,
    });
    await step.run("mark-validating", () => updateGenerationStage(generationId, GenerationStage.VALIDATING));
    const hasPageChanges = state.data.changedPaths.length > 0 && Boolean(state.data.files["app/page.tsx"]);
    let validation = await step.run("final-validation-primary", async () => {
      if (!hasPageChanges) return { ok: false, restarted: false, error: "No meaningful page artifact was generated." };
      return validateSandboxPreview(await getSandbox(sandboxId), { routes: requiredRoutes });
    });

    if ((!validation.ok || !state.data.summary) && generation.fallbackModel) {
      const selectedModel = repairModel(hasPageChanges, validation.ok, generation.fallbackModel);
      await step.run("mark-repairing", () => updateGenerationStage(generationId, GenerationStage.REPAIRING, {
        repairCount: { increment: 1 }, fallbackUsed: true, fallbackModel: selectedModel,
      }));
      state.data.summary = ""; state.data.title = ""; state.data.previewValidated = false;
      await runAgent({
        sandboxId,
        prompt: `Finish or repair the current application. The primary model did not complete successfully: ${validation.error || "the structured completion was missing"}. Inspect existing files, make the minimum complete fix, validate, then call completeGeneration.`,
        selectedModel,
        state, maxIter: 6, requiredRoutes,
      });
      await step.run("mark-fallback-validation", () => updateGenerationStage(generationId, "VALIDATING"));
      validation = await step.run("final-validation-fallback", async () => validateSandboxPreview(await getSandbox(sandboxId), { routes: requiredRoutes }));
    }

    const current = await prisma.generation.findUnique({ where: { id: generationId } });
    if (!current || ["CANCELLED", "CANCEL_REQUESTED"].includes(current.status)) { await killSandbox(sandboxId); return; }
    if (!validation.ok || !state.data.summary || state.data.changedPaths.length === 0) {
      Sentry.captureMessage("Generated artifact failed final validation", { level: "warning", tags: {
        generationId, stage: GenerationStage.VALIDATING, model: current.fallbackUsed ? current.fallbackModel : current.primaryModel,
        failureCode: FailureCode.VALIDATION_FAILED,
      } });
      await killSandbox(sandboxId);
      await failGeneration(generationId, FailureCode.VALIDATION_FAILED, `The generated app did not pass validation: ${(validation.error || "unknown error").slice(0, 500)}`);
      return;
    }

    let qualityReport: WebsiteQualityReport | null = null;
    if (referenceResult) {
      try {
        qualityReport = await step.run("compare-reference", async () => {
          await updateGenerationStage(generationId, GenerationStage.COMPARING);
          const generated = await inspectGeneratedRoutes(await getSandbox(sandboxId), requiredRoutes);
          const report = compareWebsiteInspections(referenceResult!, generated);
          await prisma.websiteInspection.update({
            where: { generationId },
            data: {
              qualityStatus: report.score >= 80 ? "PASSED" : "NEEDS_REFINEMENT",
              qualityScore: report.score,
              qualityReport: report as unknown as Prisma.InputJsonValue,
            },
          });
          return report;
        });
      } catch {
        await step.run("mark-comparison-unavailable", () => prisma.websiteInspection.update({
          where: { generationId },
          data: { qualityStatus: "UNAVAILABLE" },
        }));
      }

      if (qualityReport && qualityReport.score < 80 && generation.fallbackModel) {
        const beforeRepair = {
          title: state.data.title,
          summary: state.data.summary,
          files: { ...state.data.files },
          changedPaths: [...state.data.changedPaths],
        };
        const selectedModel = generation.fallbackModel;
        await step.run("mark-quality-repairing", async () => {
          await updateGenerationStage(generationId, GenerationStage.REPAIRING, { repairCount: { increment: 1 }, fallbackUsed: true, fallbackModel: selectedModel });
          await prisma.websiteInspection.update({
            where: { generationId },
            data: { qualityRepairUsed: true },
          });
        });
        state.data.title = "";
        state.data.summary = "";
        state.data.previewValidated = false;
        await runAgent({
          sandboxId,
          prompt: `Improve reference alignment while preserving working routes. Fix these differences: ${qualityReport.differences.join(" ") || "match the reference hierarchy, styling, controls, and responsive structure more closely"}. Keep the recreation original, validate every route, then call completeGeneration.`,
          selectedModel,
          state,
          maxIter: 4,
          requiredRoutes,
        });
        const repairedValidation = await step.run("validate-quality-repair", async () =>
          validateSandboxPreview(await getSandbox(sandboxId), { routes: requiredRoutes }));
        if (!repairedValidation.ok || !state.data.summary) {
          await step.run("restore-before-quality-repair", async () => {
            const sandbox = await getSandbox(sandboxId);
            for (const path of Object.keys(state.data.files)) {
              if (!(path in beforeRepair.files)) {
                try { await sandbox.files.remove(path); } catch { /* File was already absent. */ }
              }
            }
            await restoreFiles(sandbox, beforeRepair.files);
          });
          state.data.title = beforeRepair.title;
          state.data.summary = beforeRepair.summary;
          state.data.files = beforeRepair.files;
          state.data.changedPaths = beforeRepair.changedPaths;
          state.data.previewValidated = true;
        } else {
          try {
            qualityReport = await step.run("compare-quality-repair", async () => {
              const generated = await inspectGeneratedRoutes(await getSandbox(sandboxId), requiredRoutes);
              const report = compareWebsiteInspections(referenceResult!, generated);
              await prisma.websiteInspection.update({
                where: { generationId },
                data: {
                  qualityStatus: report.score >= 80 ? "PASSED" : "NEEDS_REFINEMENT",
                  qualityScore: report.score,
                  qualityReport: report as unknown as Prisma.InputJsonValue,
                },
              });
              return report;
            });
          } catch {
            await step.run("mark-repair-comparison-unavailable", () => prisma.websiteInspection.update({
              where: { generationId },
              data: { qualityStatus: "UNAVAILABLE" },
            }));
          }
        }
      }
    }

    await step.run("save-artifact", async () => {
      const saving = await updateGenerationStage(generationId, GenerationStage.SAVING);
      if (!saving.count) return;
      const sandbox = await getSandbox(sandboxId);
      const artifactFiles = await collectArtifactFiles(sandbox, state.data.files);
      const filesJson = JSON.stringify(artifactFiles);
      const checksum = createHash("sha256").update(filesJson).digest("hex");
      const sandboxUrl = `https://${sandbox.getHost(3000)}`;
      const expiresAt = new Date(Date.now() + SANDBOX_TIMEOUT_IN_MS);
      await sandbox.setTimeout(SANDBOX_TIMEOUT_IN_MS);
      await prisma.$transaction(async (tx) => {
        if (!await claimCompletion(tx, generationId)) return;
        const resultMessage = await tx.message.create({
          data: {
            projectId: generation.projectId, content: state.data.summary, role: "ASSISTANT", type: "RESULT",
            fragment: { create: {
              sandboxUrl, title: state.data.title || "Generated App", files: artifactFiles,
              templateVersion, checksum, byteSize: Buffer.byteLength(filesJson), isRestorable: true,
              previewSessions: { create: { sandboxId, url: sandboxUrl, status: "READY", expiresAt } },
            } },
          }, select: { id: true, fragment: { select: { id: true } } },
        });
        await tx.creditReservation.update({ where: { generationId, status: "RESERVED" }, data: { status: "SETTLED", settledAt: new Date() } });
        await tx.generation.update({ where: { id: generationId }, data: {
          resultMessageId: resultMessage.id, fragmentId: resultMessage.fragment!.id,
        } });
        await tx.project.update({ where: { id: generation.projectId, activeGenerationId: generationId }, data: { activeGenerationId: null, updatedAt: new Date() } });
      });
    });
  },
);

export const cancelGenerationFunction = inngest.createFunction(
  { id: "cancel-generation-sandbox", retries: 1 },
  { event: "codegenie/generation.cancelled" },
  async ({ event, step }) => {
    const generation = await step.run("load-cancelled-generation", () => prisma.generation.findUnique({ where: { id: event.data.generationId } }));
    if (generation?.status !== "CANCELLED") return;
    await step.run("kill-cancelled-sandbox", () => killSandbox(generation?.sandboxId));
  },
);

export const cleanupGenerations = inngest.createFunction(
  { id: "cleanup-stalled-generations", retries: 2 },
  { cron: "*/2 * * * *" },
  async ({ step }) => {
    await step.run("expire-queue", () => reconcileStaleQueuedGenerations());
    const stalled = await step.run("find-stalled", () => prisma.generation.findMany({
      where: {
        status: { in: ["RUNNING", "CANCEL_REQUESTED"] },
        updatedAt: { lt: new Date(Date.now() - SANDBOX_TIMEOUT_IN_MS) },
      },
      select: { id: true, status: true, updatedAt: true },
      take: 100,
    }));
    for (const job of stalled) {
      await step.run(`expire-${job.id}`, async () => {
        const cancelled = job.status === "CANCEL_REQUESTED";
        const result = await failGeneration(job.id, cancelled ? "CANCELLED" : "WORKER_UNAVAILABLE",
          cancelled ? "Generation cancelled." : "Build stalled. Your credit was refunded.",
          { status: job.status, updatedAt: new Date(job.updatedAt) });
        if (result?.status === "FAILED" || result?.status === "CANCELLED") await killSandbox(result.sandboxId);
      });
    }
  },
);
