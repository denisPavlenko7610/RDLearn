import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, truncate, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const verifier = fileURLToPath(
  new URL("./verify-static-artifacts.mjs", import.meta.url),
);
const warningBytes = 22 * 1024 * 1024;
const limitBytes = 25 * 1024 * 1024;

test("warns at 22 MiB and rejects only files larger than 25 MiB", async (context) => {
  const site = await mkdtemp(path.join(os.tmpdir(), "rdlearn-large-file-"));
  context.after(() => rm(site, { recursive: true, force: true }));
  await mkdir(path.join(site, "assets"), { recursive: true });
  await writeFile(
    path.join(site, "index.html"),
    '<script type="module" src="/assets/app.js"></script>',
  );
  await writeFile(path.join(site, "assets", "app.js"), "export {};\n");
  const largeFile = path.join(site, "large.bin");
  await writeFile(largeFile, "");

  for (const { size, warning, error, githubWarning } of [
    {
      size: warningBytes - 1,
      warning: false,
      error: false,
      githubWarning: false,
    },
    { size: warningBytes, warning: true, error: false, githubWarning: true },
    { size: limitBytes, warning: true, error: false, githubWarning: false },
    { size: limitBytes + 1, warning: false, error: true, githubWarning: false },
  ]) {
    await truncate(largeFile, size);
    const result = spawnSync(process.execPath, [verifier, site], {
      cwd: process.cwd(),
      encoding: "utf8",
      env: { ...process.env, GITHUB_ACTIONS: githubWarning ? "true" : "" },
    });
    const output = `${result.stdout}${result.stderr}`;

    assert.equal(result.status, error ? 1 : 0, output);
    assert.equal(output.includes("22 MiB"), warning, output);
    assert.equal(output.includes("::warning::"), githubWarning, output);
    assert.equal(
      output.includes("exceeds the 25 MiB file limit"),
      error,
      output,
    );
  }
});
