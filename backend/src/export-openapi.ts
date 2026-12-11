/**
 * Writes the API's OpenAPI document, the source of the frontend's typed API client.
 *
 * Run from backend/: `npm run openapi -- ../frontend/src/api/openapi.json`, which builds
 * the app first: the document is read from the compiler's decorator metadata. The
 * frontend's `npm run gen:api` runs it, then generates src/api/schema.ts from the file.
 * Building the app opens no database connection.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { createApp } from "./app";
import { openApiDocument } from "./openapi";

async function main(): Promise<void> {
  const output = process.argv[2];
  if (!output) {
    console.error("Usage: npm run openapi -- <output.json>");
    process.exit(2);
  }
  const app = await createApp({ logger: false });
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(openApiDocument(app), null, 2) + "\n");
  await app.close();
  console.log(`Wrote ${output}`);
}

void main();
