import { openai } from "@inngest/agent-kit";

import { openRouterConfig, openRouterSchema } from "../lib/env";

export function openRouterModel(model: string) {
  const config = openRouterSchema.safeParse(openRouterConfig());
  if (!config.success) {
    throw new Error("Check OPENROUTER_API_KEY and OPENROUTER_BASE_URL (or TOKENROUTER equivalents)");
  }
  return openai({
    model,
    apiKey: config.data.OPENROUTER_API_KEY,
    baseUrl: config.data.OPENROUTER_BASE_URL,
    defaultParameters: { temperature: 0.1 },
  });
}
