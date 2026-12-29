import assert from "node:assert/strict";
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from "node:fs";
import os from "node:os";
import path from "node:path";
import {test} from "node:test";
import {gzipSync} from "node:zlib";
import {measureLanguages} from "./runner-budget.mjs";

test("counts the worker, the assets it names and the runtime directory of a language", async (t) => {
    const site = mkdtempSync(path.join(os.tmpdir(), "rdlearn-budget-"));
    t.after(() => rmSync(site, {recursive: true}));
    const files = {
        "assets/sql.worker-1.js": 'import("./chunk-2.js")',
        "assets/chunk-2.js": 'fetch("/assets/sql-3.wasm")',
        "assets/sql-3.wasm": "wasm",
        "assets/other-4.js": "unrelated",
        "assets/runtime.worker-5.js": "boot",
        "dotnet/v1/System.wasm": "system",
    };
    for (const [name, content] of Object.entries(files)) {
        mkdirSync(path.dirname(path.join(site, name)), {recursive: true});
        writeFileSync(path.join(site, name), content);
    }
    const sizeOf = (...names) => names.reduce((total, name) => total + gzipSync(files[name]).length, 0);
    const [sql, csharp] = await measureLanguages(site, ["sql", "csharp"]);
    assert.equal(sql.size, sizeOf("assets/sql.worker-1.js", "assets/chunk-2.js", "assets/sql-3.wasm"));
    assert.equal(csharp.size, sizeOf("assets/runtime.worker-5.js", "dotnet/v1/System.wasm"));
    await assert.rejects(measureLanguages(site, ["lua"]), /no worker for lua/);
});
