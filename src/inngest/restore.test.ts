import assert from "node:assert/strict";
import test from "node:test";
import type { Sandbox } from "@e2b/code-interpreter";
import { CURRENT_SANDBOX_TEMPLATE, LEGACY_SANDBOX_TEMPLATE } from "@/constants";
import { artifactTemplate, restoreFiles } from "./restore";

test("restore uses the saved template and rejects unknown versions", () => {
  assert.equal(artifactTemplate("codegenie-nextjs-v2"), CURRENT_SANDBOX_TEMPLATE);
  assert.equal(artifactTemplate("codegenie-nextjs"), LEGACY_SANDBOX_TEMPLATE);
  assert.throws(() => artifactTemplate("unrecognized"));
});

test("restore batches saved source and checks all paths before writing", async () => {
  const batches: { path: string; data: string }[][] = [];
  const sandbox = { files: { write: (batch: typeof batches[number]) => batches.push(batch) } } as unknown as Sandbox;
  const files = Object.fromEntries(Array.from({ length: 41 }, (_, i) => [`app/p${i}.tsx`, String(i)]));
  await assert.rejects(restoreFiles(sandbox, { ...files, "app/../invalid": "" }));
  assert.equal(batches.length, 0);
  await restoreFiles(sandbox, files);
  assert.deepEqual(batches.map((batch) => batch.length), [20, 20, 1]);
  assert.deepEqual(Object.fromEntries(batches.flat().map(({ path, data }) => [path, data])), files);
});
