import { readFile, writeFile } from "node:fs/promises";

// Agent Kit's converter 1.0.1 imports ZodSchema at runtime. Zod 4
// exposes that API through its v3 compatibility entry point.
const entry = import.meta.resolve("@dmitryrechkin/json-schema-to-zod");
const file = new URL("./JSONSchemaToZod.js", entry);
const source = await readFile(file, "utf8");
const updated = source.replace(
  "import { z, ZodSchema } from 'zod';",
  "import { z, ZodSchema } from 'zod/v3';"
);
if (updated !== source) await writeFile(file, updated);

// Catch incompatible upstream changes during installation.
const { JSONSchemaToZod } = await import(entry);
JSONSchemaToZod.convert({ type: "string" }).parse("test");
