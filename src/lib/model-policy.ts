export const modelDefaults = {
  primary: "deepseek/deepseek-v4-flash-0731",
  fallback: "minimax/minimax-m3.1-flash",
  debug: "qwen/qwen3-coder-next",
};

export const PRIMARY_MODEL = process.env.OPENROUTER_PRIMARY_MODEL || modelDefaults.primary;
export const FALLBACK_MODEL = process.env.OPENROUTER_FALLBACK_MODEL || modelDefaults.fallback;
const DEBUG_MODEL = process.env.OPENROUTER_DEBUG_MODEL || modelDefaults.debug;

export function repairModel(hasPageChanges: boolean, previewOk: boolean, fallback: string) {
  return hasPageChanges && !previewOk ? DEBUG_MODEL : fallback;
}
