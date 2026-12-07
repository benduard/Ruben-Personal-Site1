import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/acceptance",
  testMatch: /.*\.spec\.ts/,
  timeout: 90_000,
  workers: 2,
  retries: 0,
  reporter: "line",
  /* Inside a dot folder so the autobuild scorer does not read test output as a code change */
  outputDir: ".cache/playwright",
  use: {
    baseURL: "http://127.0.0.1:4333",
    ...devices["Desktop Chrome"],
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npx astro preview --port 4333 --host 127.0.0.1",
    url: "http://127.0.0.1:4333",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
