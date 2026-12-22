// Writes the course JSON that the API reads from its web root when no web build exists.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { generateAssets } from "./preview-manifest.ts";

const webRoot = new URL(
  "../../src/RDLearn.Api/obj/dev-webroot/",
  import.meta.url,
);

rmSync(webRoot, { recursive: true, force: true });
for (const [path, source] of generateAssets()) {
  const file = new URL(path, webRoot);
  mkdirSync(new URL("./", file), { recursive: true });
  writeFileSync(file, source);
}
