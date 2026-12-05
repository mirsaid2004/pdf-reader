import { defineConfig, devices } from "@playwright/test";

import {
  appServerEnv,
  BASE_URL,
  E2E_PORT,
  loadTestEnv,
} from "./e2e/support/env";

// Test env first, so the workers inherit it.
loadTestEnv();

const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 2 : undefined,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    viewport: { width: 1280, height: 800 },
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
  webServer: {
    // A real production build, in its own folder so it never touches `.next`.
    command: `npm run build && npx next start -p ${E2E_PORT}`,
    url: BASE_URL,
    env: appServerEnv(),
    reuseExistingServer: !CI,
    timeout: 300_000,
    stdout: "pipe",
  },
});
