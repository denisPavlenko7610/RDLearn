import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {test} from 'node:test';
import {addedAssemblies, fullRuntime, fullRuntimeFiles, fullRuntimePath} from '../full-runtime.ts';

const wasmSharp = dirname(createRequire(import.meta.url).resolve('@wasmsharp/core'));
const shipped = readFileSync(join(wasmSharp, 'System.Private.CoreLib.dll'));
const full = readFileSync(fullRuntimePath('System.Private.CoreLib.dll'));

/** The informational version, for example 10.0.0-preview.6.25358.103+<commit>. */
const runtimeBuild = (assembly) => assembly.toString('latin1').match(/\d+\.\d+\.\d+-[a-z]+\.[\d.]+\+[0-9a-f]{40}/)?.[0];

test('the full runtime comes from the same build as WasmSharp', () => {
    assert.ok(runtimeBuild(shipped));
    assert.equal(runtimeBuild(full), runtimeBuild(shipped));
});

test('the full CoreLib has the members that async methods need', () => {
    for (const name of ['AwaitOnCompleted', 'AsyncVoidMethodBuilder']) assert.ok(full.includes(`${name}\0`), name);
});

test('adds the facades the full assemblies refer to', () => {
    const id = join(wasmSharp, 'dotnet.js').replaceAll('\\', '/');
    const {code} = fullRuntime().transform(readFileSync(id, 'utf8'), id);
    addedAssemblies.forEach((name, index) => {
        assert.ok(code.includes(`"name": "${name}", "resolvedUrl": __rdlearnFacade${index}}`), name);
        assert.ok(code.includes(`import __rdlearnFacade${index} from `), name);
        assert.ok(readFileSync(fullRuntimePath(name)).length > 0);
    });
});

test('replaces the trimmed runtime files of WasmSharp and nothing else', () => {
    const {resolveId} = fullRuntime();
    const importer = join(wasmSharp, 'dotnet.js').replaceAll('\\', '/');
    const imports = readFileSync(importer, 'utf8');
    for (const name of fullRuntimeFiles) {
        // dotnet.js has to keep importing the file by this name, or the replacement silently stops.
        assert.ok(imports.includes(`"./${name}"`), name);
        assert.equal(resolveId(`./${name}`, importer), fullRuntimePath(name));
    }
    assert.equal(resolveId('./System.Console.dll', importer), undefined);
    assert.equal(resolveId('./dotnet.native.js', '/elsewhere/dotnet.js'), undefined);
});
