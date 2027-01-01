import assert from "node:assert/strict";
import { test } from "node:test";
import { renderPagesResourceSummary } from "./resource-summary.mjs";

test("resource summary reports current and forecast reserves without exposing secrets", () => {
  const pagesUsage = {
    fileLimit: 20_000,
    projects: {
      web: { files: 19_900, courseFiles: 200, bytes: 15 * 1024 * 1024 },
      runner: { files: 35, courseFiles: 0, bytes: 1024 * 1024 },
    },
  };
  const summary = renderPagesResourceSummary(pagesUsage, [
    { component: "web", project: "rdlearn" },
    { component: "runner", project: "rdlearn-runner" },
  ]);
  const compact = summary.replaceAll(/[\u00a0\u202f]/g, " ");

  assert.match(
    compact,
    /rdlearn \| 19 900 \/ 20 000 \| 100 \| 15 MiB \(15 728 640 B\) \| 20 100 \/ 20 000 \| превышение 100/,
  );
  assert.match(
    compact,
    /rdlearn-runner \| 35 \/ 20 000 \| 19 965 \| 1 MiB \(1 048 576 B\) \| 35 \/ 20 000 \| 19 965/,
  );
  assert.match(summary, /от 22 MiB; больше 25 MiB блокирует проверку/);
  assert.doesNotMatch(
    summary,
    /CLOUDFLARE_API_TOKEN|FIREBASE_USAGE_KEY|AIza|https?:\/\//,
  );
});
