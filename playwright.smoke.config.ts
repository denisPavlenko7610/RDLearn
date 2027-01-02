import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// These scenarios never execute student code. Skip the two WASM publishes.
export default defineConfig({
  ...base,
  webServer: [base.webServer!].flat().filter(server => server.command !== "npm run dev:runner"),
  testMatch: /(?:delta-companion|site-navigation|playground-languages|shell-navigation)\.spec\.ts$/,
  outputDir: "obj/playwright-smoke",
  retries: 0,
  workers: 2,
});
