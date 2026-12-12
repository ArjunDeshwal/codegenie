import assert from "node:assert/strict";
import test from "node:test";

import { inspectServerEnv } from "../lib/env";
import { modelDefaults, repairModel } from "../lib/model-policy";
import { openRouterModel } from "./openrouter";

test("reserve the debugging model for changed pages that fail preview validation", () => {
  const fallback = "custom/fallback";
  assert.equal(repairModel(false, false, fallback), fallback);
  assert.equal(repairModel(true, true, fallback), fallback);
  assert.equal(repairModel(true, false, fallback), process.env.OPENROUTER_DEBUG_MODEL || modelDefaults.debug);
});

test("use only the OpenRouter credential and chat endpoint for all three models", () => {
  const original = process.env;
  try {
    process.env = { NODE_ENV: "test", OPENAI_API_KEY: "unrelated" };
    assert.throws(() => openRouterModel(modelDefaults.primary), /OPENROUTER_API_KEY/);
    process.env.TOKENROUTER_API_KEY = "legacy-name";
    process.env.TOKENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
    assert.equal(inspectServerEnv().missing.some(key => key.startsWith("OPENROUTER_")), false);
    for (const model of Object.values(modelDefaults)) {
      const adapter = openRouterModel(model);
      assert.equal(adapter.url, "https://openrouter.ai/api/v1/chat/completions");
      assert.equal(adapter.authKey, "legacy-name");
      assert.equal(adapter.options.model, model);
    }
    process.env.TOKENROUTER_BASE_URL = "https://api.tokenrouter.com/v1/";
    assert.throws(() => openRouterModel(modelDefaults.primary), /OPENROUTER_BASE_URL/);
    assert.ok(inspectServerEnv().missing.includes("OPENROUTER_BASE_URL"));
    process.env.OPENROUTER_API_KEY = "preferred";
    process.env.OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1/";
    assert.equal(openRouterModel(modelDefaults.primary).authKey, "preferred");
  } finally {
    process.env = original;
  }
});
