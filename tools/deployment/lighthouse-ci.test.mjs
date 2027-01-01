import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const { ci } = createRequire(import.meta.url)("../../.lighthouserc.cjs");

test("Lighthouse CI measures the local static build and stores reports privately", () => {
  assert.equal(ci.collect.staticDistDir, "dist/static-site");
  assert.deepEqual(ci.collect.url, ["http://localhost/"]);
  assert.equal(ci.collect.numberOfRuns, 3);
  assert.equal(ci.collect.settings.preset, "desktop");
  assert.equal(ci.collect.settings.throttlingMethod, "simulate");
  assert.equal(ci.collect.settings.chromeFlags, "--no-sandbox");
  assert.equal(ci.upload.target, "filesystem");
  assert.equal(ci.upload.outputDir, ".lighthouseci");
});