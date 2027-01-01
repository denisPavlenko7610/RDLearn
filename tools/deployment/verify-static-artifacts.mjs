import {readdir, readFile, stat} from "node:fs/promises";
import path from "node:path";
import {gzipSync} from "node:zlib";
import {measureLanguages} from "./runner-budget.mjs";

const sites = process.argv.length > 2 ? process.argv.slice(2) : ["apps/web/dist", "apps/runner/dist"];
const maxFiles = 20_000;
/** Early notice: Cloudflare Pages rejects a site above maxFiles, and new courses add files steadily. */
const manyFiles = 15_000;
const largeFileWarningBytes = 22 * 1024 * 1024;
const maxFileBytes = 25 * 1024 * 1024;
/** Every page waits for this script, so its growth must be a decision (CF-2270). */
const maxEntryGzipBytes = 150 * 1024;

/** The compressed size of the script that index.html starts with. */
async function measureEntry(site) {
    const html = await readFile(path.join(site, "index.html"), "utf8");
    const entry = /<script type="module"[^>]*\ssrc="\/([^"]+)"/.exec(html)?.[1];
    if (!entry) throw new Error(`${site}/index.html has no entry script.`);
    return {entry, size: gzipSync(await readFile(path.join(site, entry))).length};
}

async function collectFiles(directory, relativeDirectory = "") {
    const entries = await readdir(directory, {withFileTypes: true});
    const files = [];

    for (const entry of entries) {
        const relativePath = path.join(relativeDirectory, entry.name);
        const filePath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            files.push(...(await collectFiles(filePath, relativePath)));
        } else if (entry.isFile()) {
            const {size} = await stat(filePath);
            files.push({path: relativePath, size});
        } else {
            throw new Error(`Unsupported static artifact: ${filePath}`);
        }
    }

    return files;
}

let hasError = false;

for (const site of sites) {
    const files = await collectFiles(site);
    const largestFile = files.reduce(
        (largest, file) => (file.size > largest.size ? file : largest),
        {path: "", size: 0},
    );
    const totalBytes = files.reduce((total, file) => total + file.size, 0);

    console.log(
        `${site}: ${files.length} files, ${totalBytes} bytes; largest ${largestFile.path} (${largestFile.size} bytes).`,
    );

    if (files.length === 0) {
        console.error(`${site} contains no files.`);
        hasError = true;
    }

    if (files.length > maxFiles) {
        console.error(`${site} exceeds the ${maxFiles}-file deployment limit.`);
        hasError = true;
    }

    if (files.length > manyFiles && files.length <= maxFiles) {
        const warning = `${site} has ${files.length} of ${maxFiles} files; plan how to publish fewer.`;
        console.warn(process.env.GITHUB_ACTIONS ? `::warning::${warning}` : warning);
    }

    for (const file of files) {
        if (file.size > maxFileBytes) {
            console.error(`${site}/${file.path} exceeds the 25 MiB file limit.`);
            hasError = true;
        } else if (file.size >= largeFileWarningBytes) {
            const warning = `${site}/${file.path} reaches the 22 MiB large-file warning threshold.`;
            console.warn(process.env.GITHUB_ACTIONS ? `::warning::${warning}` : warning);
        }
    }

    const {entry, size} = await measureEntry(site);
    console.log(`${site}: entry ${entry} is ${size} bytes gzipped.`);
    if (size > maxEntryGzipBytes) {
        console.error(`${site}/${entry} exceeds the ${maxEntryGzipBytes}-byte entry limit; load the new code lazily.`);
        hasError = true;
    }

    // Only the runner has workers with languages.
    if (!files.some((file) => /runtime\.worker-[^/\\]*\.js$/.test(file.path))) continue;
    for (const {language, size: languageSize, limit} of await measureLanguages(site)) {
        console.log(`${site}: ${language} downloads ${languageSize} of ${limit} bytes gzipped.`);
        if (languageSize > limit) {
            console.error(`${language} exceeds its download limit; see Docs/93_RUNNER_ARCHITECTURE.md.`);
            hasError = true;
        }
    }
}

if (hasError) process.exitCode = 1;