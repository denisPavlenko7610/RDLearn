// Writes the course JSON that the API reads from its web root when no web build exists.
// With --watch it refreshes the files whenever authored content changes.
import { mkdirSync, readdirSync, rmSync, watch, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { generateAssets } from "./preview-manifest.ts";

const webRoot = fileURLToPath(
  new URL("../../src/RDLearn.Api/obj/dev-webroot/", import.meta.url),
);
const contentRoot = fileURLToPath(new URL("../../content/", import.meta.url));

function writeContent() {
  // Generate first: invalid content must leave the previous files in place.
  const assets = generateAssets({ includeDrafts: true });
  const written = new Set();
  for (const [name, source] of assets) {
    const file = path.join(webRoot, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, source);
    written.add(file);
  }
  for (const entry of readdirSync(webRoot, {
    recursive: true,
    withFileTypes: true,
  })) {
    const file = path.join(entry.parentPath, entry.name);
    if (entry.isFile() && !written.has(file)) rmSync(file);
  }
}

if (process.argv.includes("--watch")) {
  let timer;
  watch(contentRoot, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        writeContent();
        console.log("Content updated; reload the page.");
      } catch (error) {
        console.error(`Content not updated: ${error.message}`);
      }
    }, 200);
  });
  console.log("Watching content/ for changes.");
} else {
  writeContent();
}
