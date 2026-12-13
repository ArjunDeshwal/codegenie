import type { Sandbox } from "@e2b/code-interpreter";
import { CURRENT_SANDBOX_TEMPLATE, LEGACY_SANDBOX_TEMPLATE } from "@/constants";
import type { FileCollection } from "@/types";

export function artifactTemplate(version: string) {
  if (version === "codegenie-nextjs-v2") return CURRENT_SANDBOX_TEMPLATE;
  if (version === "codegenie-nextjs" || version === "legacy-1") return LEGACY_SANDBOX_TEMPLATE;
  throw new Error("Unsupported sandbox template.");
}

export async function restoreFiles(sandbox: Sandbox, files: FileCollection) {
  const entries = Object.entries(files).map(([path, data]) => {
    if (!/^(app|components|lib|public)\//.test(path) || path.split("/").includes("..")
      || path.includes("\\") || typeof data !== "string") throw new Error("Invalid saved file.");
    return { path, data };
  });
  for (let i = 0; i < entries.length; i += 20) {
    await sandbox.files.write(entries.slice(i, i + 20));
  }
}
