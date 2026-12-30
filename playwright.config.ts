import { defineConfig } from "@playwright/test";

const primaryBrowserProject =
  process.platform === "win32"
    ? {
        name: "edge",
        use: { browserName: "chromium" as const, channel: "msedge" },
      }
    : { name: "chromium", use: { browserName: "chromium" as const } };

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  reporter: "list",
  timeout: 240_000,
  expect: { timeout: 120_000 },
  // A browser of the build server sometimes hangs in one click; a test that passes again is listed as flaky.
  retries: process.env.CI ? 1 : 0,
  projects: [
    primaryBrowserProject,
    { name: "firefox", use: { browserName: "firefox" } },
    // WebKit on the build server runs .NET several times slower: one compilation can take minutes there.
    { name: "webkit", use: { browserName: "webkit" }, timeout: 600_000 },
  ],
  use: {
    baseURL: "http://127.0.0.1:5173",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "npm run dev:api",
      url: "http://127.0.0.1:5180/api/v1/health",
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      command: "npm run dev:web",
      url: "http://127.0.0.1:5173",
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: "npm run dev:runner",
      url: "http://127.0.0.1:5174",
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
