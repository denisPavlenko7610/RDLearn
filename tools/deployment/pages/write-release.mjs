import {createHash} from "node:crypto";
import {readFile, readdir, writeFile, appendFile} from "node:fs/promises";
import path from "node:path";
import {runnerChannel} from "../../../packages/runner-protocol/protocol.ts";
import {measurePagesUsage} from "./hosting-usage.mjs";
import {manifestName, sites, validateReleasePair} from "./release.mjs";

const web = sites.find(({component}) => component === "web");
const contentDirectory = path.join(web.directory, "content");
const files = (await readdir(contentDirectory, {recursive: true, withFileTypes: true}))
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => path.relative(contentDirectory, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .sort();
if (!files.length) throw new Error("No published content found in the Pages build.");

const hash = createHash("sha256");
for (const file of files) {
    const bytes = await readFile(path.join(contentDirectory, file));
    hash.update(file).update("\0").update(createHash("sha256").update(bytes).digest());
}
const contentVersion = hash.digest("hex");
const commit = process.env.GITHUB_SHA ?? process.argv[2];
await Promise.all(sites.map(async ({directory}) => {
    const headers = path.join(directory, "_headers");
    const rule = `/${manifestName}\n  Cache-Control: no-store\n`;
    if (!(await readFile(headers, "utf8")).includes(rule)) await appendFile(headers, `\n${rule}`);
}));
const pagesUsage = await measurePagesUsage(sites);
const manifests = sites.map(({component}) => ({component, commit, protocol: runnerChannel, contentVersion, pagesUsage}));
validateReleasePair(manifests, commit);

await Promise.all(sites.map(async ({directory}, index) => {
    await writeFile(path.join(directory, manifestName), JSON.stringify(manifests[index]) + "\n");
}));