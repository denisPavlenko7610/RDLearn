import {readdir, readFile} from "node:fs/promises";
import path from "node:path";
import {gzipSync} from "node:zlib";
import {runnerLanguages} from "../../packages/runner-protocol/languages.ts";

const kib = 1024;
/**
 * Gzipped limits of what a learner may download for one language. New languages get 3 MiB; more needs an ADR (CF-3661).
 * PostgreSQL is the real server (ADR-030).
 * C++ is the whole compiler; its ready headers, 17 MiB of the limit, come in the background after the first run (ADR-032).
 * C++ counts the model of Unreal too, though only its lessons download these 3 MiB (ADR-033).
 * FastAPI counts SQLAlchemy and pytest too, though only programs that name them download these 5 MiB (ADR-034).
 * ASP.NET Core counts Entity Framework Core too, though only programs with a database download its 2 MiB (ADR-029).
 * pandas counts Matplotlib too, though only programs with charts wait for its 5 MiB (ADR-035).
 */
const limits = {csharp: 9_700 * kib, aspnet: 16_600 * kib, python: 6_600 * kib, fastapi: 16_000 * kib, pandas: 21_000 * kib, lua: 180 * kib, luau: 800 * kib, postgres: 5_800 * kib, cpp: 45_000 * kib, c: 42_000 * kib};
const newLanguageLimit = 3 * 1024 * kib;
/** Two languages take their packages from one folder. */
const archives = {fastapi: /(web|database|testing)\.zip$/, pandas: /(data|charts)\.zip$/};
const directories = {csharp: ["dotnet"], aspnet: ["dotnet-web"], python: ["pyodide"], fastapi: ["pyodide", "python-kit"], pandas: ["pyodide", "python-kit"], cpp: ["cpp", "unreal"], c: ["cpp"]};

async function readTree(directory) {
    const entries = await readdir(directory, {withFileTypes: true, recursive: true});
    return entries.filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));
}

/** The worker of the language with every asset it names, directly or through another asset. */
async function collectAssets(assets, language) {
    const prefix = `${language === "csharp" ? "runtime" : language}.worker-`;
    const pending = [...assets.keys()].filter((name) => name.startsWith(prefix));
    if (!pending.length) throw new Error(`The runner build has no worker for ${language}.`);
    const found = new Set();
    while (pending.length) {
        const name = pending.pop();
        if (found.has(name)) continue;
        found.add(name);
        if (name.endsWith(".js")) pending.push(...[...assets.keys()].filter((other) => assets.get(name).includes(other)));
    }
    return [...found];
}

/** Returns the gzipped download size of every language in the built runner. */
export async function measureLanguages(site, languages = Object.keys(runnerLanguages)) {
    const assets = new Map();
    for (const file of await readTree(path.join(site, "assets"))) assets.set(path.basename(file), await readFile(file));
    const result = [];
    for (const language of languages) {
        const contents = (await collectAssets(assets, language)).map((name) => assets.get(name));
        for (const directory of directories[language] ?? []) {
            for (const file of await readTree(path.join(site, directory))) {
                if (directory !== "python-kit" || archives[language].test(file)) contents.push(await readFile(file));
            }
        }
        const size = contents.reduce((total, content) => total + gzipSync(content).length, 0);
        result.push({language, size, limit: limits[language] ?? newLanguageLimit});
    }
    return result;
}
