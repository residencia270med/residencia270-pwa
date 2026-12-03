import { defineConfig, devices } from "@playwright/test";

// E2E sempre contra o banco *_test e porta dedicada.
const TEST_DB = process.env.TEST_DATABASE_URL || "postgresql://medcore:medcore_dev@localhost:5432/medcore_test?schema=public";
const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  globalSetup: "./tests/e2e/global-setup.ts",
  use: { baseURL: `http://localhost:${PORT}`, trace: "off", locale: "pt-BR", timezoneId: "America/Recife" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 850 } }, grepInvert: /@mobile/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, grep: /@mobile/ },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    env: { DATABASE_URL: TEST_DB, STORAGE_DIR: "./storage-test", STORAGE_KEY: Buffer.alloc(32, 7).toString("base64"), APP_ORIGIN: `http://localhost:${PORT}`, APP_TZ: "America/Recife" },
  },
});
