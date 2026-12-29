import { defineConfig } from "@playwright/test";
import baseConfig from "./playwright.config";

// The same scenarios against production builds served without ASP.NET (ADR-012).
process.env.VITE_RUNNER_ORIGIN = "http://127.0.0.1:5174";
process.env.VITE_APP_ORIGIN = "http://127.0.0.1:5173";
process.env.VITE_E2E = "true";

export default defineConfig({
  ...baseConfig,
  // This lesson is a draft, and production builds leave drafts out.
  grepInvert: /opens a Lua lesson/,
  webServer: [
    {
      command: "npm run build:static && npm run preview:static -- --port 5173",
      url: "http://127.0.0.1:5173",
      reuseExistingServer: false,
      timeout: 240_000,
    },
    {
      command:
        "npm run build --workspace apps/runner && npm run preview:runner -- --port 5174",
      url: "http://127.0.0.1:5174",
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
});
