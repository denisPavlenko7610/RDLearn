import { appendFile, readFile } from "node:fs/promises";
import path from "node:path";
import { manifestName, sites } from "./release.mjs";
import { renderPagesResourceSummary } from "./resource-summary.mjs";

const web = sites.find(({ component }) => component === "web");
const manifest = JSON.parse(
  await readFile(path.join(web.directory, manifestName), "utf8"),
);
if (manifest.component !== "web" || !manifest.pagesUsage) {
  throw new Error(
    "The web release manifest has no Pages resource measurements.",
  );
}

const summary = renderPagesResourceSummary(manifest.pagesUsage, sites);
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
}
