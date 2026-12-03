import { defineConfig } from "vitest/config";
import path from "node:path";

const TEST_DB = process.env.TEST_DATABASE_URL || "postgresql://medcore:medcore_dev@localhost:5432/medcore_test?schema=public";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    include: ["tests/integration/**/*.test.ts", "tests/unit/**/*.test.ts"],
    env: { DATABASE_URL: TEST_DB, STORAGE_DIR: "./storage-test", STORAGE_KEY: Buffer.alloc(32, 7).toString("base64"), APP_TZ: "America/Recife" },
    fileParallelism: false,
    testTimeout: 60000,
    hookTimeout: 120000,
  },
});
