// Builds the portfolio projects from their lessons and runs their tests: node verify-projects.mjs [course directory] [--each [--from lesson]] [--into folder]
import {spawnSync} from "node:child_process";
import {existsSync, mkdtempSync, readdirSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join, resolve} from "node:path";
import {applyProjectBlock, readCourseLessons, readProjectBlocks, writeProject} from "./project-files.mjs";

const root = resolve(import.meta.dirname, "../..");
const args = process.argv.slice(2);
const each = args.includes("--each");
const from = args.includes("--from") ? args.splice(args.indexOf("--from"), 2)[1] : "";
const into = args.includes("--into") ? args.splice(args.indexOf("--into"), 2)[1] : undefined;
const directory = args.find((argument) => !argument.startsWith("--")) ?? "backend-dotnet";

const folder = into ?? mkdtempSync(join(tmpdir(), "rdlearn-project-"));
const files = new Map();
/** The learner starts both commands after every lesson, and the formatter must have nothing to say about the lessons. */
const pythonChecks = "uv run --quiet ruff check && uv run --quiet ruff format --check --diff && uv run --quiet pytest -q";

function run(command) {
    const started = Date.now();
    const {status, stdout, stderr} = spawnSync(command, {cwd: folder, shell: true, encoding: "utf8", env: {...process.env, DOTNET_NOLOGO: "1", DOTNET_CLI_TELEMETRY_OPTOUT: "1"}});
    if (status !== 0) throw new Error(`${command}\n${(stdout + stderr).slice(-200000)}`);
    return `${command}: ${((Date.now() - started) / 1000).toFixed(0)} s ${/total: \d+|\d+ passed/.exec(stdout)?.[0] ?? ""}`;
}

try {
    for (const {id, markdown} of readCourseLessons(join(root, "content/courses/projects", directory))) {
        for (const block of readProjectBlocks(markdown)) {
            const error = applyProjectBlock(files, block);
            if (error) throw new Error(`${id}: ${error}`);
        }
        writeProject(files, folder);
        if (files.has("pyproject.toml") && each && id >= from) console.log(id, run(pythonChecks));
        if (!files.has("Beacon.slnx")) continue;
        // The learner creates migrations with a command, and so does this check.
        const migrations = [...markdown.matchAll(/^dotnet ef migrations add (\w+).*$/gm)];
        if (migrations.length > 0) run("dotnet tool restore && dotnet restore");
        for (const [command, name] of migrations) {
            const folderOfMigrations = join(folder, "src/Beacon/Data/Migrations");
            const known = existsSync(folderOfMigrations) && readdirSync(folderOfMigrations).some((file) => file.endsWith(`_${name}.cs`));
            if (!known) run(command);
        }
        if (each) console.log(id, run("dotnet test"));
    }
    if (!each) console.log(run(files.has("pyproject.toml") ? pythonChecks : "dotnet test"));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    if (!into) rmSync(folder, {recursive: true, force: true});
}
