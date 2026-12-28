import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { measurePagesUsage } from "./hosting-usage.mjs";

test("measures each Pages project's files and payload without release manifests", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "rdlearn-pages-usage-"));
  t.after(() => rm(root, { recursive: true, force: true }));

  const web = path.join(root, "web");
  const runner = path.join(root, "runner");
  await mkdir(path.join(web, "assets"), { recursive: true });
  await mkdir(runner, { recursive: true });
  await writeFile(path.join(web, "index.html"), "web");
  await writeFile(path.join(web, "assets", "app.js"), "app bundle");
  await writeFile(path.join(web, "release.json"), "previous web manifest");
  await writeFile(path.join(runner, "index.html"), "runner");
  await writeFile(path.join(runner, "release.json"), "previous runner manifest");

  assert.deepEqual(
    await measurePagesUsage([
      { component: "web", directory: web },
      { component: "runner", directory: runner },
    ]),
    {
      fileLimit: 20_000,
      projects: {
        web: { files: 3, bytes: 13 },
        runner: { files: 2, bytes: 6 },
      },
    },
  );
});