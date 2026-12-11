import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Nest injects by the types in a constructor, which only SWC (not esbuild, Vitest's
  // default) records when it compiles a test.
  plugins: [swc.vite({ module: { type: "es6" } })],
  test: {
    environment: "node",
    // Every test runs on an empty in-memory PostgreSQL of its own (tests/setup.ts), never
    // on a database a DATABASE_URL names, which every test file would share.
    env: { DATABASE_URL: "" },
    setupFiles: ["tests/setup.ts"],
    include: ["tests/**/*.test.ts", "src/**/*.test.ts"],
    coverage: { include: ["src/**/*.ts"], exclude: ["src/main.ts"] },
  },
});
