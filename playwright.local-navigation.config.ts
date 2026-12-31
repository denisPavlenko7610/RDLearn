import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  projects: [
    {
      name: "edge",
      use: { browserName: "chromium", channel: "msedge" },
    },
  ],
  use: { baseURL: "http://127.0.0.1:5176" },
});