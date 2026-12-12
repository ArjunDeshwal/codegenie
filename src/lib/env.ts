import { z } from "zod";

import { modelDefaults } from "./model-policy";

const openRouterBase = "https://openrouter.ai/api/v1";

export function openRouterConfig() {
  const env = process.env;
  const url = env.OPENROUTER_BASE_URL?.trim() || env.TOKENROUTER_BASE_URL?.trim() || openRouterBase;
  return {
    OPENROUTER_API_KEY: env.OPENROUTER_API_KEY?.trim() || env.TOKENROUTER_API_KEY?.trim(),
    OPENROUTER_BASE_URL: url.replace(/\/+$/, "").replace(/\/chat\/completions$/, ""),
  };
}

export const openRouterSchema = z.object({
  OPENROUTER_API_KEY: z.string().min(1),
  OPENROUTER_BASE_URL: z.literal(openRouterBase),
});

const serverSchema = openRouterSchema.extend({
  DATABASE_URL: z.string().min(1),
  CLERK_SECRET_KEY: z.string().min(1),
  INNGEST_EVENT_KEY: z.string().min(1),
  INNGEST_SIGNING_KEY: z.string().min(1),
  E2B_API_KEY: z.string().min(1),
  E2B_TEMPLATE: z.string().min(1).default("codegenie-nextjs-v2"),
  WEBSITE_INSPECTION_ENABLED: z.enum(["true", "false"]).default("true"),
  OPENROUTER_PRIMARY_MODEL: z.string().min(1).default(modelDefaults.primary),
  OPENROUTER_FALLBACK_MODEL: z.string().min(1).default(modelDefaults.fallback),
  OPENROUTER_DEBUG_MODEL: z.string().min(1).default(modelDefaults.debug),
});

export const inspectServerEnv = () => {
  const result = serverSchema.safeParse({ ...process.env, ...openRouterConfig() });
  if (result.success) return { ok: true as const, missing: [] as string[] };
  return {
    ok: false as const,
    missing: result.error.issues.map((issue) => issue.path.join(".")).filter(Boolean),
  };
};
